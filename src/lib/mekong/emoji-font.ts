/** Device capability probe, never a CDN or server call. */
let colourFont: Promise<boolean> | undefined;
export function hasColourEmojiFont(): Promise<boolean> {
  colourFont ??= (async () => {
    try {
      await document.fonts.load('32px "Noto Color Emoji"', "🇻🇳");
      const canvas = document.createElement("canvas"); canvas.width = 80; canvas.height = 64;
      const context = canvas.getContext("2d", { willReadFrequently: true }); if (!context) return false;
      context.font = '32px "Noto Color Emoji"'; context.textBaseline = "top"; context.fillText("🇻🇳", 0, 0);
      const pixels = context.getImageData(0, 0, 80, 64).data;
      let coloured = 0;
      for (let i = 0; i < pixels.length; i += 4) if ((pixels[i + 3] ?? 0) > 50 && Math.max(pixels[i] ?? 0, pixels[i + 1] ?? 0, pixels[i + 2] ?? 0) - Math.min(pixels[i] ?? 0, pixels[i + 1] ?? 0, pixels[i + 2] ?? 0) > 30) coloured++;
      return coloured > 10;
    } catch { return false; }
  })();
  return colourFont;
}