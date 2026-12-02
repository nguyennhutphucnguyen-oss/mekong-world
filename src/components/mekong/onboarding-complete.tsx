import {Link} from "@tanstack/react-router";
import {ArrowRight,Check,ContactRound,BadgeCheck,Compass,Utensils,Globe2,Blocks,Clapperboard} from "lucide-react";
import {Button} from "@/components/ui/button";

export function OnboardingComplete({name,en}:{name:string;en:boolean}) {
  const stages=en?["Pi Network account","Country & Language","Complete"]:["Kết nối tài khoản Pi Network","Quốc gia & Ngôn ngữ","Hoàn tất"];
  return <section className="onboarding-form-panel profile-setup-panel profile-complete-panel">
    <ol className="profile-complete-steps" aria-label={en?"Step 3 of 3 — completed":"Bước 3 / 3 — đã hoàn tất"}>{stages.map(label=><li key={label}><span><Check aria-hidden="true"/></span><small>{label}</small></li>)}</ol>
    <div className="profile-complete-symbol" aria-hidden="true"><ContactRound/><BadgeCheck className="profile-complete-check"/><div className="profile-complete-confetti">{Array.from({length:10},(_,i)=><i key={i}/>)}</div></div>
    <div className="profile-complete-heading"><h1>{en?"Congratulations on creating your profile!":"Chúc mừng bạn đã tạo hồ sơ thành công!"}</h1><p className="profile-complete-name">{en?`Welcome, ${name}!`:`Chào mừng, ${name}!`}</p><p>{en?"Welcome to Mekong World — Travel, food and world discovery in the Web3 era":"Chào mừng bạn đến với Mekong World – Nền tảng du lịch – ẩm thực – khám phá thế giới trong kỷ nguyên Web3"}</p></div>
    <div className="profile-complete-features">
      <Button asChild variant="ghost"><Link to="/explore"><Compass/><span>{en?"Explore destinations":"Khám phá điểm đến"}</span></Link></Button>
      <Button asChild variant="ghost"><Link to="/explore" search={{category:"food"}}><Utensils/><span>{en?"Food experiences":"Trải nghiệm ẩm thực"}</span></Link></Button>
      <Button asChild variant="ghost"><Link to="/world"><Globe2/><span>{en?"Global community":"Kết nối cộng đồng toàn cầu"}</span></Link></Button>
      <Button asChild variant="ghost"><Link to="/integration" search={{section:"pi"}}><Blocks/><span>{en?"Web3 experience":"Trải nghiệm Web3"}</span></Link></Button>
      <Button asChild variant="ghost"><Link to="/flow"><Clapperboard/><span>{en?"Entertainment":"Giải trí"}</span><small className="profile-complete-new">{en?"NEW":"MỚI"}</small></Link></Button>
    </div>
    <Button asChild size="lg" className="profile-setup-submit profile-complete-submit"><Link to="/" replace>{en?"Start exploring":"Bắt đầu khám phá"}<ArrowRight aria-hidden="true"/></Link></Button>
    <p className="profile-complete-footnote">{en?"Step 3 / 3":"Bước 3 / 3"}</p>
  </section>;
}