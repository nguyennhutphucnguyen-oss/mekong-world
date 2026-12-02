export function lightboxGesture(deltaX: number, deltaY: number, scale: number) {
  if (scale > 1.05) return "none";
  if (deltaY > 90 && deltaY > Math.abs(deltaX)*1.3) return "close";
  if (Math.abs(deltaX)>50 && Math.abs(deltaX)>Math.abs(deltaY)*1.3) return deltaX<0?"next":"previous";
  return "none";
}
export function nextPhotoIndex(index:number,delta:number,count:number){return count?((index+delta)%count+count)%count:0;}