import {describe,it,expect} from "vitest";
import {lightboxGesture,nextPhotoIndex} from "@/lib/mekong/photo-lightbox";
describe("shared photo navigation",()=>{
 it("swipes horizontally between photos and downward to close",()=>{expect(lightboxGesture(-80,5,1)).toBe("next");expect(lightboxGesture(80,5,1)).toBe("previous");expect(lightboxGesture(5,120,1)).toBe("close");});
 it("never changes photos during zoomed panning or a short tap",()=>{expect(lightboxGesture(-180,5,2)).toBe("none");expect(lightboxGesture(10,5,1)).toBe("none");});
 it("wraps keyboard and arrow navigation within the current photo set",()=>{expect(nextPhotoIndex(2,1,3)).toBe(0);expect(nextPhotoIndex(0,-1,3)).toBe(2);expect(nextPhotoIndex(0,1,0)).toBe(0);});
});