const MAX_SIDE = 1600;

/** Shrinks a photo from the phone or computer to a JPEG small enough to upload. */
export async function prepareImage(file: File): Promise<Blob> {
  const unreadable = new Error("Could not read this photo. Try a JPG or PNG.");
  const bitmap = await createImageBitmap(file).catch(() => {
    throw unreadable;
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw unreadable;
  ctx.fillStyle = "#fff"; // JPEG has no transparency
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(unreadable)), "image/jpeg", 0.85),
  );
}
