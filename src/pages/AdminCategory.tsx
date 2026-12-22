import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AdminHeader, AdminOnly, DeleteButton, Field } from "../components/AdminBits";
import { CategoryIcon } from "../components/CategoryImage";
import { ErrorBox, Loading } from "../components/Feedback";
import { ImageCropper } from "../components/ImageCropper";
import { useToast } from "../context/ToastContext";
import { adminApi, api } from "../lib/api";
import { ICON_GROUPS, iconFrom, iconUrl } from "../lib/icons";
import { useAsync } from "../lib/useAsync";

function CategoryForm() {
  const { id = "new" } = useParams();
  const isNew = id === "new";
  const navigate = useNavigate();
  const toast = useToast();

  // The API has no "get one" cache problem for this: reuse the cached list.
  const list = useAsync(() => api.categories(), []);
  const existing = isNew ? undefined : list.data?.find((c) => String(c.id) === id);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [picked, setPicked] = useState<File | null>(null); // waiting to be cropped
  const [preview, setPreview] = useState("");
  const [mode, setMode] = useState<"icon" | "photo">("icon");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!photo) return setPreview("");
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  useEffect(() => {
    if (existing) {
      setName(existing.name);
      setDescription(existing.description);
      setImageUrl(existing.image_url);
      setMode(iconFrom(existing.image_url) ? "icon" : "photo");
    }
  }, [existing]);

  if (list.loading) return <Loading />;
  if (list.error) return <ErrorBox message={list.error} onRetry={list.reload} />;
  if (!isNew && !existing) return <ErrorBox message="Category not found" />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const body = { name: name.trim(), description: description.trim(), image_url: imageUrl.trim() };
    if (!body.name || !body.description) return toast("Name and description are required.", "error");
    if (!photo && !body.image_url) return toast("Choose an icon or a photo.", "error");

    setSaving(true);
    try {
      if (photo) {
        body.image_url = await adminApi.uploadImage(photo);
        setImageUrl(body.image_url); // a retry after a failed save won't upload twice
        setPhoto(null);
      }
      if (isNew) await adminApi.createCategory(body);
      else await adminApi.updateCategory(Number(id), body);
      toast(isNew ? "Category added" : "Saved", "success");
      navigate("/admin", { replace: true });
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not save", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <AdminHeader title={isNew ? "New category" : "Edit category"} />
      <form className="form" onSubmit={submit}>
        <Field label="Name">
          <input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jackets" />
        </Field>
        <Field label="Description">
          <textarea value={description} maxLength={1000} rows={3} onChange={(e) => setDescription(e.target.value)} placeholder="Short description" />
        </Field>
        <div className="seg" role="tablist" aria-label="Category picture">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "icon"}
            className={mode === "icon" ? "active" : ""}
            onClick={() => {
              setMode("icon");
              setPhoto(null);
            }}
          >
            Icon
          </button>
          <button type="button" role="tab" aria-selected={mode === "photo"} className={mode === "photo" ? "active" : ""} onClick={() => setMode("photo")}>
            Photo
          </button>
        </div>
        {mode === "icon" ? (
          ICON_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="field-hint">{group.title}</div>
              <div className="icon-grid">
                {Object.entries(group.icons).map(([key, path]) => (
                  <button
                    key={key}
                    type="button"
                    className={`icon-opt ${iconFrom(imageUrl) === key ? "active" : ""}`}
                    aria-label={key}
                    aria-pressed={iconFrom(imageUrl) === key}
                    onClick={() => setImageUrl(iconUrl(key))}
                  >
                    <CategoryIcon path={path} />
                  </button>
                ))}
              </div>
            </div>
          ))
        ) : (
          <>
            <label className="btn btn-secondary">
              {preview || (imageUrl && !iconFrom(imageUrl)) ? "Change photo" : "+ Choose photo"}
              <input
                className="file-input"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setPicked(file);
                  e.target.value = "";
                }}
              />
            </label>
            {preview ? (
              <img className="preview" src={preview} alt="" />
            ) : (
              imageUrl && !iconFrom(imageUrl) && <img className="preview" src={imageUrl} alt="" referrerPolicy="no-referrer" />
            )}
          </>
        )}
        <button className="btn btn-primary" disabled={saving}>
          {saving ? "Saving…" : isNew ? "Add category" : "Save changes"}
        </button>
      </form>
      {picked && (
        <ImageCropper
          file={picked}
          shape="category"
          title="Adjust photo"
          onCancel={() => setPicked(null)}
          onDone={(blob) => {
            setPhoto(blob);
            setPicked(null);
          }}
        />
      )}
      {existing && <DeleteButton kind="category" name={existing.name} onDelete={() => adminApi.deleteCategory(existing.id)} />}
    </>
  );
}

export function AdminCategoryPage() {
  return (
    <AdminOnly>
      <CategoryForm />
    </AdminOnly>
  );
}
