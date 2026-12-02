/** Display gate only: the existing server download function remains authoritative. */
export function showsPhotoDownload(post:{audience:string;allow_download:boolean;media_visibility:string;status:string}){
 return post.audience==="public"&&post.allow_download&&post.media_visibility==="public"&&post.status==="published";
}