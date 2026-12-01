import { Delete } from "lucide-react";
/** Numeric keypad with dots; never stores the PIN beyond the caller's state. */
export function PinKeypad({ length, value, onChange, disabled }: { length: 4 | 6; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const press = (d: string) => { if (!disabled && value.length < length) onChange(value + d); };
  return <div className="pin-pad">
    <div className="pin-dots" aria-label={`${value.length}/${length}`} role="status">{Array.from({ length }, (_, i) => <span key={i} className={i < value.length ? "on" : ""} />)}</div>
    <div className="pin-keys">{["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((k, i) => k === "" ? <span key={i} /> :
      <button key={i} type="button" disabled={disabled} aria-label={k === "del" ? "Delete" : k} onClick={() => k === "del" ? onChange(value.slice(0, -1)) : press(k)}>{k === "del" ? <Delete size={20} /> : k}</button>)}</div>
  </div>;
}
