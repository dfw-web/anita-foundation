"use client";

const MAX_WIDTH = 1600;

export type ResizedImage = {
  blob: Blob;
  width: number;
  height: number;
  extension: "webp" | "jpg";
};

/** Every kind of picture staff might pick, including iPhone (HEIC) and TIFF. */
export const ACCEPTED_PICTURES =
  "image/*,.jpg,.jpeg,.jfif,.pjpeg,.pjp,.png,.gif,.webp,.avif,.bmp,.heic,.heif,.tif,.tiff,.svg,.ico";

type Drawable = { source: CanvasImageSource; width: number; height: number; done?: () => void };

function extensionOf(file: File) {
  return file.name.toLowerCase().split(".").pop() ?? "";
}

function looksLikeHeic(file: File) {
  return /image\/hei[cf]/i.test(file.type) || ["heic", "heif"].includes(extensionOf(file));
}

function looksLikeTiff(file: File) {
  return /image\/tiff?/i.test(file.type) || ["tif", "tiff"].includes(extensionOf(file));
}

/** Most formats: the browser decodes them itself (keeps phone photos the right way up). */
async function decodeNative(file: File): Promise<Drawable> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  return { source: bitmap, width: bitmap.width, height: bitmap.height, done: () => bitmap.close() };
}

/** Fallback through an <img> element (e.g. SVG, ICO, or browsers without createImageBitmap support). */
async function decodeWithImg(file: File): Promise<Drawable> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  try {
    await img.decode();
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
  const width = img.naturalWidth || 1600;
  const height = img.naturalHeight || 1200;
  return { source: img, width, height, done: () => URL.revokeObjectURL(url) };
}

/** iPhone photos (HEIC/HEIF) in browsers that cannot read them. Loaded only when needed. */
async function decodeHeic(file: File): Promise<Drawable> {
  const { heicTo } = await import("heic-to/next");
  const bitmap = await heicTo({ blob: file, type: "bitmap" });
  return { source: bitmap, width: bitmap.width, height: bitmap.height, done: () => bitmap.close() };
}

/** TIFF pictures. Loaded only when needed. */
async function decodeTiff(file: File): Promise<Drawable> {
  const UTIF = (await import("utif2")).default;
  const buffer = await file.arrayBuffer();
  const ifds = UTIF.decode(buffer);
  if (!ifds.length) throw new Error("Empty TIFF");
  UTIF.decodeImage(buffer, ifds[0]);
  const rgba = UTIF.toRGBA8(ifds[0]);
  const width = ifds[0].width as number;
  const height = ifds[0].height as number;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
  return { source: canvas, width, height };
}

async function decode(file: File): Promise<Drawable> {
  const attempts: ((file: File) => Promise<Drawable>)[] =[decodeNative, decodeWithImg];
  if (looksLikeHeic(file)) attempts.push(decodeHeic);
  if (looksLikeTiff(file)) attempts.push(decodeTiff);
  let lastError: unknown;
  for (const attempt of attempts) {
    try {
      return await attempt(file);
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError ?? new Error("Unsupported picture");
}

/**
 * Prepares any picture for upload: at most 1600 px wide, saved as WebP
 * (JPEG on browsers that cannot write WebP). A phone photo of 4-8 MB
 * usually becomes 150-400 KB.
 */
export async function resizeImage(file: File): Promise<ResizedImage> {
  const picture = await decode(file);
  const scale = Math.min(1, MAX_WIDTH / picture.width);
  const width = Math.max(1, Math.round(picture.width * scale));
  const height = Math.max(1, Math.round(picture.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot prepare photos.");
  // White behind transparent pictures (PNG, GIF, SVG) so JPEG fallback has no black background.
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(picture.source, 0, 0, width, height);
  picture.done?.();

  const toBlob = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

  const webp = await toBlob("image/webp", 0.8);
  if (webp && webp.type === "image/webp") {
    return { blob: webp, width, height, extension: "webp" };
  }
  const jpeg = await toBlob("image/jpeg", 0.82);
  if (!jpeg) throw new Error("This photo could not be prepared.");
  return { blob: jpeg, width, height, extension: "jpg" };
}
