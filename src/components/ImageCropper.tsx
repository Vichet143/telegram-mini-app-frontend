import { useEffect, useState } from "react";
import Cropper, { type Area, type Size } from "react-easy-crop";
import { useToast } from "../context/ToastContext";
import { cropImage, loadImage } from "../lib/image";
import { tg } from "../lib/telegram";

/** The shapes photos are shown in around the shop. */
export const SHAPES = {
  product: { aspect: 4 / 5, maxWidth: 1200 },
  banner: { aspect: 16 / 10, maxWidth: 1600 },
  category: { aspect: 1, maxWidth: 800 },
};

const MAX_ZOOM = 4; // how far past "Fill frame" the photo can be enlarged

/** Full-screen step between picking a photo and uploading it: move, zoom and cut. */
export function ImageCropper({ file, shape, title, onDone, onCancel }: {
  file: File;
  shape: keyof typeof SHAPES;
  title: string;
  onDone: (photo: Blob) => void;
  onCancel: () => void;
}) {
  const toast = useToast();
  const { aspect, maxWidth } = SHAPES[shape];
  const [url, setUrl] = useState("");
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [media, setMedia] = useState<Size | null>(null); // photo on screen at zoom 1
  const [frame, setFrame] = useState<Size | null>(null);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const next = URL.createObjectURL(file);
    let live = true;
    loadImage(next).then(
      () => live && setUrl(next),
      (e: Error) => {
        if (!live) return;
        toast(e.message, "error");
        onCancel();
      },
    );
    return () => {
      live = false;
      URL.revokeObjectURL(next);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  // Otherwise dragging the photo downwards closes the Telegram mini app.
  useEffect(() => {
    tg()?.disableVerticalSwipes?.();
    return () => tg()?.enableVerticalSwipes?.();
  }, []);

  // "fit" shows the whole photo inside the frame; "fill" leaves no gap in the frame.
  const ratios = media && frame ? [frame.width / media.width, frame.height / media.height] : [1, 1];
  const fit = Math.min(...ratios);
  const fill = Math.max(...ratios);
  const maxZoom = fill * MAX_ZOOM;
  const clamp = (z: number) => Math.min(maxZoom, Math.max(fit, z));
  const reset = (z: number) => {
    setZoom(z);
    setCrop({ x: 0, y: 0 });
  };

  // Start with the frame filled, once both sizes are known.
  const measured = !!media && !!frame;
  useEffect(() => {
    if (measured) reset(fill);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measured]);

  async function use() {
    if (!area) return;
    setBusy(true);
    try {
      onDone(await cropImage(url, area, aspect, maxWidth));
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not prepare the photo", "error");
      setBusy(false);
    }
  }

  return (
    <div className="cropper" role="dialog" aria-modal="true" aria-label={title}>
      <h2>{title}</h2>
      <div className="cropper-stage">
        {url && (
          <Cropper
            image={url}
            crop={crop}
            zoom={zoom}
            aspect={aspect}
            objectFit="cover"
            minZoom={fit}
            maxZoom={maxZoom}
            restrictPosition={zoom >= fill - 0.001}
            onCropChange={setCrop}
            onZoomChange={(z) => setZoom(clamp(z))}
            onCropComplete={(_, pixels) => setArea(pixels)}
            setMediaSize={setMedia}
            setCropSize={setFrame}
          />
        )}
      </div>
      <p className="cropper-hint">Drag to move. Pinch or use the slider to zoom.</p>
      <div className="cropper-zoom">
        <button type="button" aria-label="Zoom out" onClick={() => setZoom(clamp(zoom / 1.2))}>
          −
        </button>
        <input type="range" aria-label="Zoom" min={fit} max={maxZoom} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
        <button type="button" aria-label="Zoom in" onClick={() => setZoom(clamp(zoom * 1.2))}>
          +
        </button>
      </div>
      <div className="cropper-actions">
        <button type="button" onClick={() => reset(fit)}>
          Show whole photo
        </button>
        <button type="button" onClick={() => reset(fill)}>
          Fill frame
        </button>
      </div>
      <div className="cropper-actions main">
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn btn-primary" disabled={busy || !area} onClick={use}>
          {busy ? "Please wait…" : "Use photo"}
        </button>
      </div>
    </div>
  );
}
