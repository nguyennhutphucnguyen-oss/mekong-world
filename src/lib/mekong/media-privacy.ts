// Remove ancillary metadata without altering pixels, audio, video samples or MP4 offsets.
export function stripJpegMetadata(bytes: Uint8Array) {
  if (bytes[0] !== 255 || bytes[1] !== 216) throw new Error("Invalid JPEG");
  const chunks: Uint8Array[] = [bytes.slice(0, 2)]; let offset = 2;
  while (offset < bytes.length) {
    if (bytes[offset] !== 255) throw new Error("Invalid JPEG marker");
    const marker = bytes[offset + 1];
    if (marker === 218 || marker === 217) { chunks.push(bytes.slice(offset)); return join(chunks); }
    if (marker === undefined) throw new Error("Incomplete JPEG");
    const length = ((bytes[offset + 2] ?? 0) << 8) + (bytes[offset + 3] ?? 0);
    if (length < 2 || offset + 2 + length > bytes.length) throw new Error("Invalid JPEG segment");
    if (![225, 237, 254].includes(marker)) chunks.push(bytes.slice(offset, offset + 2 + length));
    offset += 2 + length;
  }
  throw new Error("Missing JPEG image data");
}
function join(chunks: Uint8Array[]) { const result = new Uint8Array(chunks.reduce((n, b) => n + b.length, 0)); let offset = 0; for (const b of chunks) { result.set(b, offset); offset += b.length; } return result; }
export function stripPngMetadata(bytes: Uint8Array) {
  const signature = [137, 80, 78, 71, 13, 10, 26, 10]; if (!signature.every((v, i) => bytes[i] === v)) throw new Error("Invalid PNG");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), chunks = [bytes.slice(0, 8)]; let offset = 8;
  while (offset + 12 <= bytes.length) { const length = view.getUint32(offset), end = offset + length + 12; if (end > bytes.length) throw new Error("Invalid PNG chunk"); const type = new TextDecoder().decode(bytes.slice(offset + 4, offset + 8)); if (!["eXIf", "tEXt", "zTXt", "iTXt"].includes(type)) chunks.push(bytes.slice(offset, end)); offset = end; if (type === "IEND") return join(chunks); }
  throw new Error("Incomplete PNG");
}
export function stripMp4LocationMetadata(bytes: Uint8Array) {
  const out = bytes.slice(), view = new DataView(out.buffer); let boxes = 0;
  function walk(start: number, end: number, depth: number) {
    if (depth > 8) throw new Error("MP4 metadata nesting exceeds limit"); let offset = start;
    while (offset < end) {
      if (++boxes > 10000 || offset + 8 > end) throw new Error("Invalid MP4 metadata");
      let size = view.getUint32(offset), header = 8;
      if (size === 1) { if (offset + 16 > end) throw new Error("Incomplete MP4 box"); const large = view.getBigUint64(offset + 8); if (large > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("Oversized MP4 box"); size = Number(large); header = 16; }
      if (size === 0) size = end - offset;
      if (size < header || offset + size > end) throw new Error("Invalid MP4 box size");
      const type = new TextDecoder("latin1").decode(out.slice(offset + 4, offset + 8));
      if (["udta", "meta", "uuid", "©xyz", "loci"].includes(type)) { out.set(new TextEncoder().encode("free"), offset + 4); out.fill(0, offset + header, offset + size); }
      else if (["moov", "trak", "mdia", "minf", "stbl"].includes(type)) walk(offset + header, offset + size, depth + 1);
      offset += size;
    }
  }
  walk(0, out.length, 0); return out;
}
export function stripWebpMetadata(bytes: Uint8Array) {
  if (new TextDecoder().decode(bytes.slice(0,4)) !== "RIFF" || new TextDecoder().decode(bytes.slice(8,12)) !== "WEBP") throw new Error("Invalid WebP");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), chunks = [bytes.slice(0,12)];
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const type = new TextDecoder().decode(bytes.slice(offset,offset+4)), size = view.getUint32(offset+4,true), end = offset+8+size+(size%2);
    if (end > bytes.length) throw new Error("Incomplete WebP");
    if (!["EXIF","XMP "].includes(type)) { const chunk = bytes.slice(offset,end); if (type === "VP8X" && chunk[8] !== undefined) chunk[8] &= ~12; chunks.push(chunk); }
    offset = end;
  }
  if (offset !== bytes.length) throw new Error("Incomplete WebP");
  const out = join(chunks); new DataView(out.buffer).setUint32(4,out.length-8,true); return out;
}
export function sanitizeMedia(bytes: Uint8Array, mime: string, licensedAudio = false) {
  if (mime === "image/jpeg") return stripJpegMetadata(bytes);
  if (mime === "image/png") return stripPngMetadata(bytes);
  if (mime === "image/webp") return stripWebpMetadata(bytes);
  if (mime === "video/mp4") return stripMp4LocationMetadata(bytes);
  if (licensedAudio && ["audio/mpeg","audio/wav","audio/ogg","audio/mp4"].includes(mime)) return bytes;
  throw new Error("This media format cannot be safely processed yet. Use JPEG, PNG, WebP or MP4.");
}
