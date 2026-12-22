import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AdminHeader, AdminOnly, DeleteButton, Field } from "../components/AdminBits";
import { ErrorBox, Loading } from "../components/Feedback";
import { ImageCropper } from "../components/ImageCropper";
import { useToast } from "../context/ToastContext";
import { adminApi, api } from "../lib/api";
import { useAsync } from "../lib/useAsync";

function BannerForm() {
  const { id = "new" } = useParams();
  const isNew = id === "new";
  const navigate = useNavigate();
  const toast = useToast();
  const list = useAsync(() => api.banners(), []);
  const existing = isNew ? undefined : list.data?.find((b) => String(b.id) === id);

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [picked, setPicked] = useState<File | null>(null); // waiting to be cropped
  const [photo, setPhoto] = useState<Blob | null>(null); // cropped, not uploaded yet
  const [preview, setPreview] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (existing) {
      setTitle(existing.title);
      setSubtitle(existing.subtitle);
      setImageUrl(existing.image_url);
    }
  }, [existing]);

  useEffect(() => {
    if (!photo) return setPreview("");
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  if (list.loading) return <Loading />;
  if (list.error) return <ErrorBox message={list.error} onRetry={list.reload} />;
  if (!isNew && !existing) return <ErrorBox message="Banner not found" />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!photo && !imageUrl) return toast("Choose a photo.", "error");
    setSaving(true);
    try {
      let url = imageUrl;
      if (photo) {
        url = await adminApi.uploadImage(photo);
        setImageUrl(url); // a retry after a failed save won't upload twice
        setPhoto(null);
      }
      const body = { image_url: url, title: title.trim(), subtitle: subtitle.trim() };
      if (isNew) await adminApi.createBanner(body);
      else await adminApi.updateBanner(Number(id), body);
      toast(isNew ? "Banner added" : "Saved", "success");
      navigate("/admin", { replace: true });
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not save", "error");
    } finally {
      setSaving(false);
    }
  }

  const shown = preview || imageUrl;
  return (
    <>
      <AdminHeader title={isNew ? "New banner" : "Edit banner"} />
      <form className="form" onSubmit={submit}>
        {shown && <img className="banner-preview" src={shown} alt="" referrerPolicy="no-referrer" />}
        <label className="btn btn-secondary">
          {shown ? "Change photo" : "+ Choose photo"}
          <input
            className="file-input"
            type="file"
            accept="image/*"
            onChange={(e) => {
              setPicked(e.target.files?.[0] ?? null);
              e.target.value = "";
            }}
          />
        </label>
        <Field label="Title" hint="Leave title and text empty if the photo already has words on it.">
          <input value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder="New Collection" />
        </Field>
        <Field label="Text">
          <input value={subtitle} maxLength={120} onChange={(e) => setSubtitle(e.target.value)} placeholder="Second-hand finds, one of a kind." />
        </Field>
        <button className="btn btn-primary" disabled={saving}>
          {saving ? "Saving…" : isNew ? "Add banner" : "Save changes"}
        </button>
      </form>
      {existing && <DeleteButton kind="banner" name={existing.title || "this banner"} onDelete={() => adminApi.deleteBanner(existing.id)} />}
      {picked && (
        <ImageCropper
          file={picked}
          shape="banner"
          title="Adjust banner"
          onCancel={() => setPicked(null)}
          onDone={(blob) => {
            setPhoto(blob);
            setPicked(null);
          }}
        />
      )}
    </>
  );
}

export function AdminBannerPage() {
  return (
    <AdminOnly>
      <BannerForm />
    </AdminOnly>
  );
}
