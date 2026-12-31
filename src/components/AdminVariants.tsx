import { useState, type FormEvent } from "react";
import { useToast } from "../context/ToastContext";
import { adminApi, ApiError } from "../lib/api";
import { confirmAction } from "../lib/telegram";
import type { Product, Variant } from "../lib/types";
import { Field } from "./AdminBits";

/** Runs one change, shows the result and reloads the list. True when it worked. */
type Run = (action: () => Promise<unknown>, ok: string) => Promise<boolean>;

const same = (a: string | null, b: string | null) => (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();
const digits = (v: string) => v.replace(/\D/g, "");

/** One color of a size. */
function ColorRow({ variant, busy, run }: { variant: Variant; busy: boolean; run: Run }) {
  const toast = useToast();
  const [color, setColor] = useState(variant.color ?? "");
  const [stock, setStock] = useState(String(variant.stock_quantity));
  const dirty = color.trim() !== (variant.color ?? "") || stock !== String(variant.stock_quantity);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!stock) return toast("Enter the stock (0 or more).", "error");
    await run(() => adminApi.updateVariant(variant.id, { color: color.trim() || null, stock_quantity: Number(stock) }), "Saved");
  }

  async function remove() {
    const name = [variant.size, variant.color].filter(Boolean).join(" · ") || "Default";
    if (await confirmAction(`Delete "${name}"? This can't be undone.`)) {
      await run(() => adminApi.deleteVariant(variant.id), "Deleted");
    }
  }

  return (
    <form className="color-row" onSubmit={save}>
      <label className="stock-edit">
        <span className="muted small">Color</span>
        <input value={color} maxLength={50} placeholder="—" onChange={(e) => setColor(e.target.value)} />
      </label>
      <label className="stock-edit">
        <span className="muted small">Stock</span>
        <input inputMode="numeric" value={stock} onChange={(e) => setStock(digits(e.target.value))} />
      </label>
      <button type="button" className="variant-del" aria-label="Delete this color" disabled={busy} onClick={remove}>
        ✕
      </button>
      {dirty && (
        <button className="btn btn-primary btn-sm row-wide" disabled={busy}>
          Save changes
        </button>
      )}
    </form>
  );
}

/** A size with all of its colors. */
function SizeGroup({ items, all, busy, run, addVariant }: {
  items: Variant[];
  all: Variant[];
  busy: boolean;
  run: Run;
  addVariant: (size: string | null, color: string, stock: string) => Promise<boolean>;
}) {
  const toast = useToast();
  const current = items[0]!.size;
  const [size, setSize] = useState(current ?? "");
  const [adding, setAdding] = useState(false);
  const [color, setColor] = useState("");
  const [stock, setStock] = useState("1");
  const dirty = size.trim() !== (current ?? "");

  // Renames the size on every color of this group.
  async function rename(e: FormEvent) {
    e.preventDefault();
    const next = size.trim() || null;
    const clash = all.some((v) => !items.includes(v) && same(v.size, next) && items.some((i) => same(i.color, v.color)));
    if (clash) return toast("That size already has one of these colors.", "error");
    await run(async () => {
      for (const v of items) await adminApi.updateVariant(v.id, { size: next });
    }, "Size saved");
  }

  async function add(e: FormEvent) {
    e.preventDefault();
    if (await addVariant(current, color, stock)) {
      setColor("");
      setStock("1");
      setAdding(false);
    }
  }

  return (
    <li className="size-group">
      <form className="size-head" onSubmit={rename}>
        <label className="stock-edit">
          <span className="muted small">Size</span>
          <input value={size} maxLength={50} placeholder="No size" onChange={(e) => setSize(e.target.value)} />
        </label>
        {dirty && (
          <button className="btn btn-primary btn-sm" disabled={busy}>
            Save size
          </button>
        )}
      </form>

      {items.map((v) => (
        <ColorRow key={`${v.id}:${v.color}:${v.stock_quantity}`} variant={v} busy={busy} run={run} />
      ))}

      {adding ? (
        <form className="color-row" onSubmit={add}>
          <label className="stock-edit">
            <span className="muted small">New color</span>
            <input value={color} maxLength={50} autoFocus placeholder="Blue" onChange={(e) => setColor(e.target.value)} />
          </label>
          <label className="stock-edit">
            <span className="muted small">Stock</span>
            <input inputMode="numeric" value={stock} onChange={(e) => setStock(digits(e.target.value))} />
          </label>
          <button type="button" className="variant-del" aria-label="Cancel" onClick={() => setAdding(false)}>
            ✕
          </button>
          <button className="btn btn-primary btn-sm row-wide" disabled={busy || !color.trim()}>
            Add color
          </button>
        </form>
      ) : (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAdding(true)}>
          + Add color{current ? ` to size ${current}` : ""}
        </button>
      )}
    </li>
  );
}

/** The usual second-hand piece: one size, one color, one stock number, saved together. */
function OneItem({ variant, busy, run, addVariant }: {
  variant?: Variant;
  busy: boolean;
  run: Run;
  addVariant: (size: string | null, color: string, stock: string) => Promise<boolean>;
}) {
  const toast = useToast();
  const [size, setSize] = useState(variant?.size ?? "");
  const [color, setColor] = useState(variant?.color ?? "");
  const [stock, setStock] = useState(String(variant?.stock_quantity ?? 1));
  const dirty = !variant || size.trim() !== (variant.size ?? "") || color.trim() !== (variant.color ?? "") || stock !== String(variant.stock_quantity);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!stock) return toast("Enter the stock (0 or more).", "error");
    if (!variant) return void (await addVariant(size, color, stock));
    await run(() => adminApi.updateVariant(variant.id, { size: size.trim() || null, color: color.trim() || null, stock_quantity: Number(stock) }), "Saved");
  }

  return (
    <form className="form add-form" onSubmit={save}>
      {!variant && <p className="muted small">Not for sale yet. Save the stock so customers can buy it.</p>}
      <div className="two">
        <Field label="Size">
          <input value={size} maxLength={50} onChange={(e) => setSize(e.target.value)} placeholder="M" />
        </Field>
        <Field label="Color">
          <input value={color} maxLength={50} onChange={(e) => setColor(e.target.value)} placeholder="Blue" />
        </Field>
      </div>
      <Field label="Stock" hint="Size and color can be left empty.">
        <input inputMode="numeric" value={stock} onChange={(e) => setStock(digits(e.target.value))} />
      </Field>
      {dirty && (
        <button className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : "Save stock"}
        </button>
      )}
    </form>
  );
}

export function Variants({ product, onChanged }: { product: Product; onChanged: () => void }) {
  const toast = useToast();
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [stock, setStock] = useState("1");
  const [busy, setBusy] = useState(false);

  // Oldest first, so rows stay put after an edit.
  const variants = [...(product.product_variants ?? [])].sort((a, b) => a.id - b.id);
  // Nothing extra is stored: a product with several sizes or colors always shows them all.
  const [showMany, setShowMany] = useState(false);
  const many = showMany || variants.length > 1;
  const groups = new Map<string, Variant[]>();
  for (const v of variants) {
    const key = (v.size ?? "").toLowerCase();
    groups.set(key, [...(groups.get(key) ?? []), v]);
  }

  const run: Run = async (action, ok) => {
    setBusy(true);
    try {
      await action();
      toast(ok, "success");
      return true;
    } catch (e) {
      // 409 is either "already exists" or "in past orders"; the second has its own message.
      const taken = e instanceof ApiError && e.message === "Already exists";
      toast(taken ? "This size and color is already in the list." : e instanceof Error ? e.message : "Something went wrong", "error");
      return false;
    } finally {
      setBusy(false);
      onChanged();
    }
  };

  async function addVariant(newSize: string | null, newColor: string, newStock: string) {
    if (!newStock) {
      toast("Enter the stock (0 or more).", "error");
      return false;
    }
    // Reuse the spelling of an existing size ("xl" goes into "XL").
    const existing = variants.find((v) => same(v.size, newSize));
    // The API requires a unique SKU; admins don't need one, so make it here.
    const sku = `P${product.id}-${Date.now().toString(36).toUpperCase()}`;
    return run(
      () =>
        adminApi.createVariant(product.id, {
          size: existing ? existing.size : newSize?.trim() || null,
          color: newColor.trim() || null,
          sku,
          stock_quantity: Number(newStock),
        }),
      "Added",
    );
  }

  async function addSize(e: FormEvent) {
    e.preventDefault();
    if (await addVariant(size, color, stock)) {
      setSize("");
      setColor("");
      setStock("1");
    }
  }

  return (
    <section className="admin-section">
      <h3>Size, color &amp; stock</h3>
      <label className="switch-row">
        <span>
          <b>Multiple sizes &amp; colors</b>
          <span className="muted small">{variants.length > 1 ? "Delete the extra ones to turn this off." : "Leave off for a one-of-a-kind piece."}</span>
        </span>
        <input type="checkbox" className="switch" checked={many} disabled={variants.length > 1} onChange={(e) => setShowMany(e.target.checked)} />
      </label>
      {!many ? (
        <OneItem
          key={variants.map((v) => `${v.id}:${v.size}:${v.color}:${v.stock_quantity}`).join()}
          variant={variants[0]}
          busy={busy}
          run={run}
          addVariant={addVariant}
        />
      ) : (
        <>
          {variants.length > 0 && (
            <ul className="variants">
              {[...groups].map(([key, items]) => (
                <SizeGroup key={`${key}:${items[0]!.size}`} items={items} all={variants} busy={busy} run={run} addVariant={addVariant} />
              ))}
            </ul>
          )}
          <form className="form add-form" onSubmit={addSize}>
            <div className="two">
              <Field label="Size">
                <input value={size} maxLength={50} onChange={(e) => setSize(e.target.value)} placeholder="M" />
              </Field>
              <Field label="Color">
                <input value={color} maxLength={50} onChange={(e) => setColor(e.target.value)} placeholder="Blue" />
              </Field>
            </div>
            <Field label="Stock">
              <input inputMode="numeric" value={stock} onChange={(e) => setStock(digits(e.target.value))} />
            </Field>
            <button className="btn btn-secondary" disabled={busy}>
              + Add size
            </button>
          </form>
        </>
      )}
    </section>
  );
}
