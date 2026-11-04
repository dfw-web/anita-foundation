"use client";

const MAX_WIDTH = 1600;

export type ResizedImage = {
  blob: Blob;
  width: number;
  height: number;
  extension: "webp" | "jpg";
};

/**
 * Shrinks a photo in the browser before upload: at most 1600 px wide, saved
 * as WebP. A phone photo of 4-8 MB usually becomes 150-400 KB.
 * Browsers that cannot write WebP fall back to JPEG.
 */
export async function resizeImage(file: File): Promise<ResizedImage> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot prepare photos.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const toBlob = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type, quality),
    );

  const webp = await toBlob("image/webp", 0.8);
  if (webp && webp.type === "image/webp") {
    return { blob: webp, width, height, extension: "webp" };
  }
  const jpeg = await toBlob("image/jpeg", 0.82);
  if (!jpeg) throw new Error("This photo could not be prepared.");
  return { blob: jpeg, width, height, extension: "jpg" };
}
