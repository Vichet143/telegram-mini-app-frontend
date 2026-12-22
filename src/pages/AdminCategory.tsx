import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AdminHeader, AdminOnly, Field } from "../components/AdminBits";
import { ErrorBox, Loading } from "../components/Feedback";
import { useToast } from "../context/ToastContext";
import { adminApi, api } from "../lib/api";
import { prepareImage } from "../lib/image";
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
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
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
    }
  }, [existing]);

  if (list.loading) return <Loading />;
  if (list.error) return <ErrorBox message={list.error} onRetry={list.reload} />;
  if (!isNew && !existing) return <ErrorBox message="Category not found" />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const body = { name: name.trim(), description: description.trim(), image_url: imageUrl.trim() };
    if (!body.name || !body.description) return toast("Name and description are required.", "error");
    if (!photo && !body.image_url) return toast("Choose a photo.", "error");

    setSaving(true);
    try {
      if (photo) {
        body.image_url = await adminApi.uploadImage(await prepareImage(photo));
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
        <label className="btn btn-secondary">
          {preview || imageUrl ? "Change photo" : "+ Choose photo"}
          <input
            className="file-input"
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) setPhoto(file);
              e.target.value = "";
            }}
          />
        </label>
        {(preview || imageUrl) && <img className="preview" src={preview || imageUrl} alt="" referrerPolicy="no-referrer" />}
        <button className="btn btn-primary" disabled={saving}>
          {saving ? "Saving…" : isNew ? "Add category" : "Save changes"}
        </button>
      </form>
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
