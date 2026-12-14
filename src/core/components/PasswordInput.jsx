import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

const DEFAULT_INPUT =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

// Password field with a clickable Eye / EyeOff button inside the input.
// Forwards every prop to the <input>. Pass `inputClassName` to fully replace the
// default input styling (the right padding for the icon is always added).
//
//   <PasswordInput id="password" value={password} onChange={...} autoComplete="current-password" required />
export default function PasswordInput({ inputClassName = DEFAULT_INPUT, className = "", ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={`relative ${className}`}>
      <input {...props} type={visible ? "text" : "password"} className={`${inputClassName} pr-11`} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 focus:outline-none focus-visible:text-emerald-600"
      >
        {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
      </button>
    </div>
  );
}
