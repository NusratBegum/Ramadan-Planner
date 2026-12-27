import { useState, type ComponentProps } from "react";

/**
 * A `<button>` that does not lose keyboard focus when it becomes disabled (a save in flight, a limit reached): while it
 * has focus it is `aria-disabled` and ignores clicks, and turns natively disabled once focus leaves. The `disabled:`
 * styles cover both (globals.css).
 */
export function FocusSafeButton({ disabled = false, onFocus, onBlur, onClick, ...props }: ComponentProps<"button">) {
  const [focused, setFocused] = useState(false);
  const held = disabled && focused;
  return (
    <button
      {...props}
      disabled={disabled && !focused}
      aria-disabled={held ? true : props["aria-disabled"]}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      onClick={(e) => {
        // preventDefault also stops Enter from submitting the form through a held submit button.
        if (held) e.preventDefault();
        else onClick?.(e);
      }}
    />
  );
}
