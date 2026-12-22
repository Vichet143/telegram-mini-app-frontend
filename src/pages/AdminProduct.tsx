import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AdminHeader, AdminOnly, DeleteButton, Field } from "../components/AdminBits";
import { ErrorBox, Loading } from "../components/Feedback";
import { useToast } from "../context/ToastContext";
import { adminApi, api, ApiError } from "../lib/api";
import { prepareImage } from "../lib/image";
import { confirmAction } from "../lib/telegram";
import type { Category, Product, Variant } from "../lib/types";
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

function VariantRow({ variant, onChanged }: { variant: Variant; onChanged: () => void }) {
  const toast = useToast();
  const [size, setSize] = useState(variant.size ?? "");
  const [color, setColor] = useState(variant.color ?? "");
  const [stock, setStock] = useState(String(variant.stock_quantity));
  const [busy, setBusy] = useState(false);
  const dirty =
    size.trim() !== (variant.size ?? "") || color.trim() !== (variant.color ?? "") || stock !== String(variant.stock_quantity);

  async function save(e: FormEvent) {
    e.preventDefault();
    const n = Number(stock);
    if (!stock || !Number.isInteger(n) || n < 0) return toast("Stock must be a whole number, 0 or more.", "error");
    setBusy(true);
    try {
      await adminApi.updateVariant(variant.id, { size: size.trim() || null, color: color.trim() || null, stock_quantity: n });
      toast("Saved", "success");
      onChanged();
    } catch (err) {
      const taken = err instanceof ApiError && err.status === 409;
      toast(taken ? "This size and color is already in the list." : errorText(err), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li>
      <form className="variant" onSubmit={save}>
        <label className="stock-edit">
          <span className="muted small">Size</span>
          <input value={size} maxLength={50} placeholder="—" onChange={(e) => setSize(e.target.value)} />
        </label>
        <label className="stock-edit">
          <span className="muted small">Color</span>
          <input value={color} maxLength={50} placeholder="—" onChange={(e) => setColor(e.target.value)} />
        </label>
        <label className="stock-edit">
          <span className="muted small">Stock</span>
          <input inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value.replace(/\D/g, ""))} />
        </label>
        {dirty && (
          <button className="btn btn-primary btn-sm variant-save" disabled={busy}>
            {busy ? "Saving…" : "Save changes"}
          </button>
        )}
      </form>
    </li>
  );
}

function Variants({ product, onChanged }: { product: Product; onChanged: () => void }) {
  const toast = useToast();
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [stock, setStock] = useState("1");
  const [busy, setBusy] = useState(false);

  async function add(e: FormEvent) {
    e.preventDefault();
    const n = Number(stock);
    if (!Number.isInteger(n) || n < 0) return toast("Stock must be a whole number, 0 or more.", "error");
    // The API requires a unique SKU; admins don't need one, so make it here.
    const code = `P${product.id}-${Date.now().toString(36).toUpperCase()}`;

    setBusy(true);
    try {
      await adminApi.createVariant(product.id, { size: size.trim() || null, color: color.trim() || null, sku: code, stock_quantity: n });
      toast("Variant added", "success");
      setSize("");
      setColor("");
      setStock("1");
      onChanged();
    } catch (err) {
      toast(errorText(err, "Could not add"), "error");
    } finally {
      setBusy(false);
    }
  }

  const variants = product.product_variants ?? [];
  return (
    <section className="admin-section">
      <h3>Sizes, colors &amp; stock</h3>
      {variants.length === 0 ? (
        <p className="muted small">No variants yet. Customers can only buy a product that has at least one.</p>
      ) : (
        <ul className="variants">
          {variants.map((v) => (
            <VariantRow key={`${v.id}:${v.size}:${v.color}:${v.stock_quantity}`} variant={v} onChanged={onChanged} />
          ))}
        </ul>
      )}
      <form className="form add-form" onSubmit={add}>
        <div className="two">
          <Field label="Size">
            <input value={size} maxLength={50} onChange={(e) => setSize(e.target.value)} placeholder="M" />
          </Field>
          <Field label="Color">
            <input value={color} maxLength={50} onChange={(e) => setColor(e.target.value)} placeholder="Blue" />
          </Field>
        </div>
        <Field label="Stock">
          <input inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value.replace(/\D/g, ""))} />
        </Field>
        <button className="btn btn-secondary" disabled={busy}>
          {busy ? "Adding…" : "+ Add variant"}
        </button>
      </form>
    </section>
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

  async function upload(files: File[]) {
    if (files.length === 0) return;
    setBusy(true);
    let added = 0;
    try {
      for (const file of files) {
        const url = await adminApi.uploadImage(await prepareImage(file));
        await adminApi.addImage(product.id, url, images.length === 0 && added === 0);
        added++;
      }
      toast(added === 1 ? "Photo added" : `${added} photos added`, "success");
    } catch (e) {
      toast(errorText(e, "Could not upload"), "error");
    } finally {
      setBusy(false);
      if (added > 0) onChanged();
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
              const files = [...(e.target.files ?? [])];
              e.target.value = ""; // lets the same photo be picked again
              void upload(files);
            }}
          />
        </label>
        <span className="field-hint">From your phone or computer. The first photo becomes the main one.</span>
      </div>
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

  if (categories.loading || product.loading) return <Loading rows={3} />;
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
