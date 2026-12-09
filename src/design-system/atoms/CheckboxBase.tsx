import { Icon } from "./Icon";

export interface CheckboxBaseProps {
  checked: boolean;
  /** some but not all children checked — Style=Tristate (wins over `checked`=false) */
  partial?: boolean;
  /** State=disabled: the box at 35% opacity */
  disabled?: boolean;
}

/** Sophi's Pet 3 ".Checkbox Base" (the box inside "Checkbox", "Dropdown Item", tree and row selection) — visual only, the row / button is the control.
    16 × 16 · radius 1x (2px).
    Check=false: form-control background + 1px form-control-border-color.
    Check=true: brand/fill/normal + the check (12px frame) in brand/on/normal.
    Style=Tristate: brand/fill/normal + an 8 × 2 bar in brand/on/normal.
    State=disabled: opacity 35%. Hover = the host's `sp-interactive` overlay.
    Not the `checkbox…` icons — those are drawn on the 24px icon grid with padding and a different radius / colour. */
export function CheckboxBase({ checked, partial = false, disabled = false }: CheckboxBaseProps) {
  const filled = checked || partial;
  return (
    <span
      aria-hidden
      className={`inline-flex items-center justify-center shrink-0 size-4 rounded-[var(--sp-radius-1x)] border border-solid ${
        filled ? "bg-sp-brand-fill-normal border-sp-brand-fill-normal" : "bg-sp-form-control-background-color border-sp-form-control-border-color"
      } ${disabled ? "opacity-35" : ""}`}
    >
      {checked ? (
        <Icon name="check" size={12} color="var(--sp-brand-on-normal)" />
      ) : partial ? (
        <span className="block w-2 h-0.5 bg-sp-brand-on-normal" />
      ) : null}
    </span>
  );
}
