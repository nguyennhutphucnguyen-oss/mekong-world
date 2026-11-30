export const PHRASE_LANGUAGES=["en","vi","fr","es","ar","ja","zh"] as const;
export type PhraseLanguage=typeof PHRASE_LANGUAGES[number];
export const TRAVEL_PHRASES: {id:string;category:"food"|"directions"|"accommodation"|"shopping"|"emergencies";text:Record<PhraseLanguage,string>}[]=[
 {id:"vegetarian",category:"food",text:{en:"Do you have vegetarian food?",vi:"Bạn có món chay không?",fr:"Avez-vous des plats végétariens ?",es:"¿Tiene comida vegetariana?",ar:"هل لديكم طعام نباتي؟",ja:"ベジタリアン料理はありますか？",zh:"有素食吗？"}},
 {id:"allergy",category:"food",text:{en:"I have a food allergy.",vi:"Tôi bị dị ứng thực phẩm.",fr:"J’ai une allergie alimentaire.",es:"Tengo una alergia alimentaria.",ar:"لدي حساسية تجاه بعض الأطعمة.",ja:"食物アレルギーがあります。",zh:"我有食物过敏。"}},
 {id:"where",category:"directions",text:{en:"Where is the bus stop?",vi:"Trạm xe buýt ở đâu?",fr:"Où est l’arrêt de bus ?",es:"¿Dónde está la parada de autobús?",ar:"أين موقف الحافلات؟",ja:"バス停はどこですか？",zh:"公交车站在哪里？"}},
 {id:"map",category:"directions",text:{en:"Could you show me on the map?",vi:"Bạn có thể chỉ trên bản đồ giúp tôi không?",fr:"Pouvez-vous me montrer sur la carte ?",es:"¿Puede mostrarme en el mapa?",ar:"هل يمكنك أن تريني على الخريطة؟",ja:"地図で教えていただけますか？",zh:"可以在地图上指给我看吗？"}},
 {id:"room",category:"accommodation",text:{en:"Do you have a room available?",vi:"Bạn còn phòng trống không?",fr:"Avez-vous une chambre disponible ?",es:"¿Tiene una habitación disponible?",ar:"هل لديكم غرفة متاحة؟",ja:"空いている部屋はありますか？",zh:"有空房间吗？"}},
 {id:"checkout",category:"accommodation",text:{en:"What time is check-out?",vi:"Mấy giờ trả phòng?",fr:"À quelle heure faut-il libérer la chambre ?",es:"¿A qué hora hay que dejar la habitación?",ar:"ما وقت تسجيل المغادرة؟",ja:"チェックアウトは何時ですか？",zh:"几点退房？"}},
 {id:"price",category:"shopping",text:{en:"How much does this cost?",vi:"Cái này giá bao nhiêu?",fr:"Combien cela coûte-t-il ?",es:"¿Cuánto cuesta esto?",ar:"كم سعر هذا؟",ja:"これはいくらですか？",zh:"这个多少钱？"}},
 {id:"receipt",category:"shopping",text:{en:"May I have a receipt, please?",vi:"Cho tôi xin hóa đơn được không?",fr:"Puis-je avoir un reçu, s’il vous plaît ?",es:"¿Puede darme un recibo, por favor?",ar:"هل يمكنني الحصول على إيصال من فضلك؟",ja:"レシートをいただけますか？",zh:"请给我收据，好吗？"}},
 {id:"help",category:"emergencies",text:{en:"Please help me.",vi:"Xin hãy giúp tôi.",fr:"Aidez-moi, s’il vous plaît.",es:"Por favor, ayúdeme.",ar:"ساعدني من فضلك.",ja:"助けてください。",zh:"请帮帮我。"}},
 {id:"hospital",category:"emergencies",text:{en:"Where is the nearest hospital?",vi:"Bệnh viện gần nhất ở đâu?",fr:"Où est l’hôpital le plus proche ?",es:"¿Dónde está el hospital más cercano?",ar:"أين أقرب مستشفى؟",ja:"一番近い病院はどこですか？",zh:"最近的医院在哪里？"}},
];
