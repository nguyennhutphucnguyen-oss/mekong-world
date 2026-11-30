export const COVER_ROTATION_MS=30*60*1000;
export function nextCoverIndex(current:number,count:number){return count>1?(current+1)%count:0;}