import { PAYMENT_METHODS } from "../lib/config";

export function PaymentMethods({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="methods">
      {PAYMENT_METHODS.map((m) => (
        <label key={m.value} className={`method ${value === m.value ? "active" : ""}`}>
          <input type="radio" name="method" value={m.value} checked={value === m.value} onChange={() => onChange(m.value)} />
          <span>
            <strong>{m.label}</strong>
            <span className="muted small">{m.hint}</span>
          </span>
        </label>
      ))}
    </div>
  );
}
