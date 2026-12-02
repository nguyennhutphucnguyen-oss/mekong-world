import { z } from "zod";
export const LANGUAGE_CODES = ["en","vi","zh-Hans","zh-Hant","ko","ja","th","id","ms","fil","km","lo","my","hi","bn","ur","ta","te","ar","tr","fa","he","fr","es","pt","de","it","ru","ha","sw"] as const;
export type TranslationLanguage = typeof LANGUAGE_CODES[number];
export const languageSchema = z.enum(LANGUAGE_CODES);
const nativeNames = ["English","Tiếng Việt","简体中文","繁體中文","한국어","日本語","ไทย","Bahasa Indonesia","Bahasa Melayu","Filipino","ភាសាខ្មែរ","ພາສາລາວ","မြန်မာဘာသာ","हिन्दी","বাংলা","اردو","தமிழ்","తెలుగు","العربية","Türkçe","فارسی","עברית","Français","Español","Português","Deutsch","Italiano","Русский","Hausa","Kiswahili"];
export const LANGUAGES = LANGUAGE_CODES.map((code, index) => ({ code, name: nativeNames[index] ?? code, dir: ["ar","he","fa","ur"].includes(code) ? "rtl" as const : "ltr" as const, piVerified: false }));
export function languageDirection(code: string) { return LANGUAGES.find(l=>l.code===code)?.dir ?? "ltr"; }
export function resolveLanguage(value: string | null | undefined): TranslationLanguage {
 const normalized=value?.replaceAll("_","-") ?? "";
 const exact=languageSchema.safeParse(normalized); if(exact.success)return exact.data;
 if(/^zh/i.test(normalized))return /hant|tw|hk|mo/i.test(normalized)?"zh-Hant":"zh-Hans";
 const parsed=languageSchema.safeParse(normalized.split("-")[0]?.toLowerCase());return parsed.success?parsed.data:"en";
}
// Core navigation is authored locally; untranslated legacy screens keep their original English/Vietnamese copy.
const navigation: Partial<Record<TranslationLanguage, string[]>> = {
 en:["Home","Explore","Post","Community","Profile","Sign in","Language","Translate","Show original","Translation"],
 vi:["Trang chủ","Khám phá","Đăng","Cộng đồng","Hồ sơ","Đăng nhập","Ngôn ngữ","Dịch","Xem bản gốc","Bản dịch"],
 "zh-Hans":["首页","探索","发帖","社区","个人资料","登录","语言","翻译","查看原文","译文"],
 ja:["ホーム","探索","投稿","コミュニティ","プロフィール","ログイン","言語","翻訳","原文を表示","翻訳文"],
 ko:["홈","탐색","게시물 작성","커뮤니티","프로필","로그인","언어","번역","원문 보기","번역문"],
 th:["หน้าแรก","สำรวจ","สร้างโพสต์","ชุมชน","โปรไฟล์","เข้าสู่ระบบ","ภาษา","แปลภาษา","ดูต้นฉบับ","คำแปล"],
 id:["Beranda","Jelajahi","Buat postingan","Komunitas","Profil","Masuk","Bahasa","Terjemahkan","Lihat asli","Terjemahan"],
 ms:["Utama","Terokai","Cipta siaran","Komuniti","Profil","Log masuk","Bahasa","Terjemah","Lihat asal","Terjemahan"],
 fr:["Accueil","Explorer","Publier","Communauté","Profil","Connexion","Langue","Traduire","Voir l’original","Traduction"],
 es:["Inicio","Explorar","Publicar","Comunidad","Perfil","Iniciar sesión","Idioma","Traducir","Ver original","Traducción"],
 de:["Start","Entdecken","Beitrag erstellen","Community","Profil","Anmelden","Sprache","Übersetzen","Original anzeigen","Übersetzung"],
 pt:["Início","Explorar","Publicar","Comunidade","Perfil","Entrar","Idioma","Traduzir","Ver original","Tradução"],
 ru:["Главная","Обзор","Создать пост","Сообщество","Профиль","Войти","Язык","Перевести","Показать оригинал","Перевод"],
 ar:["الرئيسية","استكشف","إنشاء منشور","المجتمع","الملف الشخصي","تسجيل الدخول","اللغة","ترجمة","عرض الأصل","الترجمة"],
 hi:["होम","खोजें","पोस्ट बनाएं","समुदाय","प्रोफ़ाइल","साइन इन","भाषा","अनुवाद","मूल देखें","अनुवाद"],
 he:["בית","גילוי","יצירת פוסט","קהילה","פרופיל","כניסה","שפה","תרגום","הצגת המקור","תרגום"],
};
export function navigationWords(language: TranslationLanguage) { const row=navigation[language] ?? navigation.en ?? []; return {home:row[0]??"Home",explore:row[1]??"Explore",create:row[2]??"Create post",community:row[3]??"Community",profile:row[4]??"Profile",signIn:row[5]??"Sign in",language:row[6]??"Language",translate:row[7]??"Translate",original:row[8]??"Show original",translation:row[9]??"Translation"}; }
export const PHONE_REMINDERS: Partial<Record<TranslationLanguage,string>> = {
 en:"Keep your phone in your hands. Simply turn the screen toward the person you are communicating with.",
 vi:"Giữ điện thoại trong tay bạn. Chỉ cần xoay màn hình về phía người bạn đang giao tiếp.",
 "zh-Hant":"請將手機握在自己手中。只需將螢幕轉向與您交流的人。",
 fil:"Panatilihin ang telepono sa iyong mga kamay. Iharap lamang ang screen sa taong kausap mo.",
 km:"កាន់ទូរស័ព្ទនៅក្នុងដៃរបស់អ្នក។ គ្រាន់តែបង្វែរអេក្រង់ទៅរកអ្នកដែលអ្នកកំពុងប្រាស្រ័យទាក់ទងជាមួយ។",
 lo:"ຖືໂທລະສັບໄວ້ໃນມືຂອງທ່ານ. ພຽງແຕ່ຫັນໜ້າຈໍໄປຫາຜູ້ທີ່ທ່ານກຳລັງສື່ສານດ້ວຍ.",
 my:"ဖုန်းကို သင့်လက်ထဲတွင် ကိုင်ထားပါ။ သင်ဆက်သွယ်ပြောဆိုနေသူဘက်သို့ မျက်နှာပြင်ကိုသာ လှည့်ပြပါ။",
 bn:"ফোনটি নিজের হাতে রাখুন। শুধু পর্দাটি যাঁর সঙ্গে কথা বলছেন তাঁর দিকে ঘুরিয়ে দিন।",
 ur:"اپنا فون اپنے ہاتھوں میں رکھیں۔ صرف اسکرین کو اس شخص کی طرف موڑیں جس سے آپ بات کر رہے ہیں۔",
 ta:"தொலைபேசியை உங்கள் கைகளில் வைத்திருங்கள். நீங்கள் உரையாடும் நபரை நோக்கித் திரையை மட்டும் திருப்புங்கள்.",
 te:"ఫోన్‌ను మీ చేతుల్లోనే ఉంచండి. మీరు మాట్లాడుతున్న వ్యక్తి వైపు స్క్రీన్‌ను మాత్రమే తిప్పండి.",
 tr:"Telefonunuzu kendi ellerinizde tutun. Ekranı yalnızca iletişim kurduğunuz kişiye doğru çevirin.",
 fa:"تلفن را در دست‌های خود نگه دارید. فقط صفحه را به سوی شخصی که با او صحبت می‌کنید بچرخانید.",
 it:"Tieni il telefono nelle tue mani. Gira soltanto lo schermo verso la persona con cui stai comunicando.",
 ha:"Riƙe wayarka a hannunka. Kawai juya allo zuwa ga mutumin da kake magana da shi.",
 sw:"Shikilia simu yako mikononi mwako. Geuza tu skrini kuelekea mtu unayewasiliana naye.",
 "zh-Hans":"请将手机握在自己手中。只需将屏幕转向与您交谈的人。",ja:"携帯電話は自分の手に持ったまま、話している相手に画面を向けてください。",ko:"휴대폰은 손에 들고 계세요. 대화하는 상대방에게 화면만 돌려 보여 주세요.",th:"ถือโทรศัพท์ไว้ในมือของคุณ เพียงหันหน้าจอไปทางคนที่คุณกำลังคุยด้วย",id:"Tetap pegang ponsel Anda. Cukup arahkan layar kepada orang yang sedang Anda ajak bicara.",ms:"Pegang telefon anda sendiri. Hanya halakan skrin kepada orang yang sedang anda bercakap dengannya.",fr:"Gardez votre téléphone dans vos mains. Tournez simplement l’écran vers la personne avec qui vous parlez.",es:"Mantén el teléfono en tus manos. Solo gira la pantalla hacia la persona con la que estás hablando.",de:"Behalten Sie Ihr Telefon in Ihren Händen. Drehen Sie einfach den Bildschirm zu der Person, mit der Sie sprechen.",pt:"Mantenha o telefone nas suas mãos. Basta virar a tela para a pessoa com quem está falando.",ru:"Держите телефон в своих руках. Просто поверните экран к человеку, с которым вы разговариваете.",ar:"احتفظ بهاتفك في يديك. ما عليك سوى توجيه الشاشة نحو الشخص الذي تتحدث معه.",hi:"अपना फ़ोन अपने हाथों में रखें। बस स्क्रीन को उस व्यक्ति की ओर घुमाएँ जिससे आप बात कर रहे हैं।",he:"השאירו את הטלפון בידיים שלכם. פשוט הפנו את המסך אל האדם שאתם מדברים איתו."
};
export const conversationSchema = z.object({text:z.string().trim().min(1).max(3000),source:z.union([languageSchema,z.literal("auto")]),target:languageSchema,consent:z.literal(true)});
export const contentTranslationSchema=z.object({kind:z.enum(["post","comment","place","guide","alert"]),id:z.uuid(),target:languageSchema});
export const TRANSLATION_VERSION="travel-v1";
export function protectLiterals(text:string) {
 const tokens:string[]=[];
 const protectedText=text.replace(/https?:\/\/[^\s]+|\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|\+?\d[\d.,:/ -]*\d|\b\d\b/gi,value=>{const marker=`⟦MW${tokens.length}⟧`;tokens.push(value);return marker;});
 return {text:protectedText,tokens};
}
export function restoreLiterals(text:string,tokens:string[]) {
 let restored=text;
 tokens.forEach((value,index)=>{const marker=`⟦MW${index}⟧`;if(restored.split(marker).length!==2)throw new Error("Translation could not preserve important details");restored=restored.replace(marker,value);});
 if(/⟦MW\d+⟧/.test(restored))throw new Error("Invalid translation details");return restored;
}

export function localizationCoverage(code: TranslationLanguage) { return { coreNavigation: Boolean(navigation[code]), fullInterfaceReviewed: false }; }
