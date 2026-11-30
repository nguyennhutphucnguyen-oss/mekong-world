import { useServerFn } from "@tanstack/react-start";
import { secureMediaUpload } from "@/lib/mekong/secure-upload.functions";
import type { UploadBucket } from "@/lib/mekong/upload-budget";

export function useSecureUpload() {
  const upload = useServerFn(secureMediaUpload);
  return async (bucket: UploadBucket, path: string, file: Blob, _options?: { contentType: string }) => {
    const data = new FormData();
    data.set("bucket", bucket); data.set("path", path); data.set("file", file);
    try { return { data: await upload({ data }), error: null }; }
    catch (error) { return { data: null, error: { message: error instanceof Error ? error.message : "Upload unavailable" } }; }
  };
}