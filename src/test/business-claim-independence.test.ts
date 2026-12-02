// @vitest-environment node
import {describe,it,expect} from "vitest";
import postgres from "postgres";
// The managed sandbox connection cannot SET ROLE authenticated. Run only with an
// explicitly supplied role-capable test connection; never widen its privileges.
describe.skipIf(process.env["MEKONG_DB_ROLE_TESTS"]!=="1")("business claim review independence",()=>{
  it("rejects founder self-approval and leaves the claim pending",async()=>{
    const url=process.env["SUPABASE_DB_URL"];
    if(!url)throw new Error("Local database test configuration required");
    const sql=postgres(url,{max:1});
    try {
      await expect(sql.begin(async tx=>{
        await tx.unsafe(`DO $$ DECLARE f uuid; p uuid; c uuid; rejected boolean:=false; BEGIN
          SELECT user_id INTO f FROM public.user_roles WHERE role='owner' LIMIT 1;
          SELECT id INTO p FROM public.places WHERE is_business AND NOT EXISTS(SELECT 1 FROM public.business_claims b WHERE b.place_id=places.id AND b.user_id=f AND b.status='pending') LIMIT 1;
          IF f IS NULL OR p IS NULL THEN RAISE EXCEPTION 'Missing rollback fixtures'; END IF;
          PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',f,'role','service_role')::text,true);
          INSERT INTO public.business_claims(place_id,user_id,evidence,contact) VALUES(p,f,'Rollback-only independence check','Rollback test contact') RETURNING id INTO c;
          PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',f,'role','authenticated')::text,true);
          PERFORM set_config('role','authenticated',true);
          BEGIN
            PERFORM public.review_business_claim(c,true,'Rollback-only independent review test','official_record');
          EXCEPTION WHEN insufficient_privilege THEN
            IF SQLERRM<>'Independent business claim review required' THEN RAISE; END IF;
            rejected:=true;
          END;
          IF NOT rejected OR (SELECT status FROM public.business_claims WHERE id=c)<>'pending' THEN RAISE EXCEPTION 'Self-approval was not safely rejected'; END IF;
        END $$`);
        throw new Error("EXPECTED_TEST_ROLLBACK");
      })).rejects.toThrow("EXPECTED_TEST_ROLLBACK");
    } finally {await sql.end();}
  },30000);
});