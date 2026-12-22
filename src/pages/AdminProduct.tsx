import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AdminHeader, AdminOnly, DeleteButton, Field } from "../components/AdminBits";
import { Variants } from "../components/AdminVariants";
import { ErrorBox, Loading } from "../components/Feedback";
import { ImageCropper } from "../components/ImageCropper";
import { useToast } from "../context/ToastContext";
import { adminApi, api } from "../lib/api";
import { confirmAction } from "../lib/telegram";
import type { Category, Product } from "../lib/types";
import { useAsync } from "../lib/useAsync";

const errorText = (e: unknown, fallback = "Something went wrong") => (e instanceof Error ? e.message : fallback);

/** Product details form (name, category, price, description, visible). */
function DetailsForm({ product, categories, onSaved }: { product?: Product; categories: Category[]; onSaved: (p: Product) => void }) {
  const toast = useToast();
  const [name, setName] = useState(product?.name ?? "");
  const [categoryId, setCategoryId] = useState<number | "">(product?.category_id ?? categories[0]?.id ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [active, setActive] = useState(product?.is_active ?? true);
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const amount = Number(price);
    if (!name.trim()) return toast("Enter a product name.", "error");
    if (categoryId === "") return toast("Choose a category (add one first if the list is empty).", "error");
    if (!price.trim() || !Number.isFinite(amount) || amount < 0) return toast("Enter a valid price.", "error");
    if (!Number.isInteger(Math.round(amount * 100 * 1e6) / 1e6)) return toast("Price can have at most 2 decimals.", "error");

    const body = { category_id: categoryId, name: name.trim(), description: description.trim(), price: amount, is_active: active };
    setSaving(true);
    try {
      const saved = product ? await adminApi.updateProduct(product.id, body) : await adminApi.createProduct(body);
      toast(product ? "Saved" : "Product created. Now add sizes and photos.", "success");
      onSaved(saved);
    } catch (err) {
      toast(errorText(err, "Could not save"), "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <Field label="Name">
        <input value={name} maxLength={200} onChange={(e) => setName(e.target.value)} placeholder="e.g. Vintage Denim Jacket" />
      </Field>
      <div className="two">
        <Field label="Category">
          <select value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))}>
            {categories.length === 0 && <option value="">No categories yet</option>}
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Price">
          <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value.replace(",", "."))} placeholder="24.50" />
        </Field>
      </div>
      <Field label="Description">
        <textarea value={description} maxLength={5000} rows={4} onChange={(e) => setDescription(e.target.value)} placeholder="Condition, fit, material…" />
      </Field>
      <label className="switch-row">
        <span>
          <b>Visible in shop</b>
          <span className="muted small">Turn off to hide it from customers.</span>
        </span>
        <input type="checkbox" className="switch" checked={active} onChange={(e) => setActive(e.target.checked)} />
      </label>
      <button className="btn btn-primary" disabled={saving}>
        {saving ? "Saving…" : product ? "Save changes" : "Create product"}
      </button>
    </form>
  );
}

function Images({ product, onChanged }: { product: Product; onChanged: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const images = [...product.product_images].sort((a, b) => Number(b.is_primary) - Number(a.is_primary));

  async function run(action: () => Promise<unknown>, ok: string) {
    setBusy(true);
    try {
      await action();
      toast(ok, "success");
      onChanged();
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  }

  // Picked photos are cropped one at a time.
  const [queue, setQueue] = useState<File[]>([]);
  const hasMain = useRef(false);

  async function upload(photo: Blob) {
    setQueue((q) => q.slice(1));
    setBusy(true);
    try {
      const url = await adminApi.uploadImage(photo);
      await adminApi.addImage(product.id, url, !hasMain.current);
      hasMain.current = true;
      toast("Photo added", "success");
      onChanged();
    } catch (e) {
      toast(errorText(e, "Could not upload"), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-section">
      <h3>Photos</h3>
      {images.length > 0 && (
        <ul className="photos">
          {images.map((img) => (
            <li key={img.id} className="photo">
              <img src={img.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" />
              {img.is_primary ? (
                <span className="photo-main">Main</span>
              ) : (
                <button type="button" className="photo-btn" disabled={busy} onClick={() => run(() => adminApi.setPrimaryImage(img.id), "Main photo changed")}>
                  Make main
                </button>
              )}
              <button
                type="button"
                className="photo-del"
                aria-label="Delete photo"
                disabled={busy}
                onClick={async () => {
                  if (await confirmAction("Delete this photo?")) await run(() => adminApi.deleteImage(img.id), "Photo deleted");
                }}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="form add-form">
        <label className="btn btn-secondary" aria-disabled={busy}>
          {busy ? "Uploading…" : "+ Add photos"}
          <input
            className="file-input"
            type="file"
            accept="image/*"
            multiple
            disabled={busy}
            onChange={(e) => {
              hasMain.current = images.length > 0;
              setQueue([...(e.target.files ?? [])]);
              e.target.value = ""; // lets the same photo be picked again
            }}
          />
        </label>
        <span className="field-hint">From your phone or computer. The first photo becomes the main one.</span>
      </div>
      {queue[0] && !busy && (
        <ImageCropper
          key={`${queue.length}:${queue[0].name}`}
          file={queue[0]}
          shape="product"
          title={queue.length > 1 ? `Adjust photo (${queue.length} left)` : "Adjust photo"}
          onDone={upload}
          onCancel={() => setQueue((q) => q.slice(1))}
        />
      )}
    </section>
  );
}

function ProductEditor() {
  const { id = "new" } = useParams();
  const isNew = id === "new";
  const navigate = useNavigate();

  const categories = useAsync<Category[]>(() => api.categories(), []);
  const product = useAsync<Product | null>(() => (isNew ? Promise.resolve(null) : api.product(id, true)), [id]);
  const [formKey, setFormKey] = useState(0);
  useEffect(() => setFormKey((k) => k + 1), [product.data?.id]);

  if (categories.loading || (product.loading && !product.data)) return <Loading rows={3} />;
  if (categories.error || !categories.data) return <ErrorBox message={categories.error ?? "Could not load"} onRetry={categories.reload} />;
  if (product.error) return <ErrorBox message={product.error} onRetry={product.reload} />;

  return (
    <>
      <AdminHeader title={isNew ? "New product" : "Edit product"} />
      <DetailsForm
        key={formKey}
        product={product.data ?? undefined}
        categories={categories.data}
        onSaved={(p) => (isNew ? navigate(`/admin/product/${p.id}`, { replace: true }) : product.reload())}
      />
      {product.data && (
        <>
          <Variants product={product.data} onChanged={product.reload} />
          <Images product={product.data} onChanged={product.reload} />
          <DeleteButton kind="product" name={product.data.name} onDelete={() => adminApi.deleteProduct(product.data!.id)} />
        </>
      )}
    </>
  );
}

export function AdminProductPage() {
  return (
    <AdminOnly>
      <ProductEditor />
    </AdminOnly>
  );
}
