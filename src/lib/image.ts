const unreadable = () => new Error("Could not read this photo. Try a JPG or PNG.");

export async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode().catch(() => {
    throw unreadable();
  });
  return img;
}

/**
 * Cuts `area` (in the photo's own pixels) out as a JPEG at most `maxWidth` wide.
 * The area may reach past the photo when zoomed out; that part is white.
 */
export async function cropImage(src: string, area: { x: number; y: number; width: number }, aspect: number, maxWidth: number): Promise<Blob> {
  const img = await loadImage(src);
  const width = Math.round(Math.min(maxWidth, Math.max(600, area.width)));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.round(width / aspect);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw unreadable();
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const scale = width / area.width;
  ctx.drawImage(img, -area.x * scale, -area.y * scale, img.naturalWidth * scale, img.naturalHeight * scale);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(unreadable())), "image/jpeg", 0.85),
  );
}
