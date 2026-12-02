import {validUploadPath} from "./upload-budget";
export const COVER_MAX_BYTES=5*1024*1024;
export const COVER_ASPECT=16/6;
export function coverFileError(file:{type:string;size:number}) {
 if(!["image/jpeg","image/png","image/webp"].includes(file.type))return "format";
 if(file.size>COVER_MAX_BYTES)return "size";
 if(file.size<1)return "format";
 return null;
}
export function coverPathAllowed(path:string,owner:string) {
 return validUploadPath(path,owner)&&/^cover-[a-zA-Z0-9-]+\.webp$/.test(path.split("/")[1]??"");
}
export function coverErrorMessage(error:unknown,en:boolean) {
 const text=error instanceof Error?error.message:String(error);
 if(text==="size")return en?"Choose an image up to 5 MB.":"Ảnh tối đa 5 MB. Vui lòng chọn ảnh nhỏ hơn.";
 if(text==="format")return en?"Use a JPG, PNG or WebP image.":"Chỉ nhận ảnh JPG, PNG hoặc WebP.";
 if(/network|fetch|offline|connection/i.test(text))return en?"Connection lost. Check your network and retry.":"Mất kết nối mạng. Kiểm tra mạng rồi thử lại.";
 if(text==="COVER_CHANGED")return en?"Your cover changed elsewhere. Reload and retry.":"Ảnh bìa đã thay đổi ở nơi khác. Tải lại trang rồi thử lại.";
 return en?"Could not save the cover. Please retry.":"Không lưu được ảnh bìa. Vui lòng thử lại.";
}