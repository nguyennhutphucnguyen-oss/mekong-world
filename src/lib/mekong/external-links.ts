export const EXTERNAL_LINK_MESSAGE="Mekong World không cho phép gắn link bên ngoài để bảo vệ cộng đồng.";
export const PI_CHAT_NOTICE="Không bao giờ chia sẻ 24 từ khoá ví Pi của bạn.";
export function containsExternalLink(value:string){
 const text=value.normalize("NFKC").replace(/[\u200b-\u200f\u2060\ufeff]/g,"").replace(/\[\.\]|\(\.\)/g,".");
 return /(?:https?\s*:\s*\/|www\s*\.|\b(?:t\.me|bit\.ly)\b|(?:[\p{L}\p{N}-]+\.)+(?:[\p{L}]{2,24})(?=$|[^\p{L}\p{N}_]))/iu.test(text);
}
export const noExternalLinks=(value:string)=>!containsExternalLink(value);