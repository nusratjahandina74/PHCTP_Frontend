import { Moon, Sun } from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";

// Shared light/dark switch. It reads and writes the global ThemeContext so the
// `<html class="dark">` class, React state and localStorage("theme") all stay in
// sync — every navbar (public site, school dashboards and the core portals)
// shows the same state and the choice survives a refresh.
export default function ThemeToggle({ className = "" }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Light mode" : "Dark mode"}
      className={
        "inline-flex h-9 w-9 items-center justify-center rounded-md border bg-background text-foreground transition-colors hover:bg-accent hover:text-accent-foreground " +
        className
      }
    >
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
