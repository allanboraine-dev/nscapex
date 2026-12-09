export interface CompressedImageResult {
  blob: Blob;
  base64DataUrl: string;
  width: number;
  height: number;
  originalBytes: number;
  compressedBytes: number;
  savingsPercent: number;
}

/**
 * Compresses handwritten camera captures on-device before uploading to Supabase Storage
 * or sending to Gemini Multimodal. Resizes to max 1024px width at 0.75 JPEG quality,
 * slashing SA mobile data usage and Gemini vision token costs by ~80%.
 */
export async function compressHandwrittenScan(
  file: File,
  maxWidth = 1024,
  quality = 0.75
): Promise<CompressedImageResult> {
  const imageBitmap = await createImageBitmap(file);
  const scale =
    imageBitmap.width > maxWidth ? maxWidth / imageBitmap.width : 1;
  const targetWidth = Math.round(imageBitmap.width * scale);
  const targetHeight = Math.round(imageBitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    imageBitmap.close();
    throw new Error("Canvas 2D context unavailable for image compression.");
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);
  imageBitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (!result) {
          reject(new Error("Failed to encode compressed JPEG."));
          return;
        }
        resolve(result);
      },
      "image/jpeg",
      quality
    );
  });

  const base64DataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read compressed blob."));
    reader.readAsDataURL(blob);
  });

  const originalBytes = file.size;
  const compressedBytes = blob.size;
  const savingsPercent =
    originalBytes > 0
      ? Math.max(0, Math.round(((originalBytes - compressedBytes) / originalBytes) * 100))
      : 0;

  return {
    blob,
    base64DataUrl,
    width: targetWidth,
    height: targetHeight,
    originalBytes,
    compressedBytes,
    savingsPercent,
  };
}
