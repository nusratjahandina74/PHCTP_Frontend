import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";
import { cn } from "../../lib/utils";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);

  const push = useCallback((message, type = "info") => {
    if (!message) return;
    const id = Math.random().toString(36).slice(2);
    setItems((list) => [...list, { id, message: String(message), type }]);
    setTimeout(() => setItems((list) => list.filter((i) => i.id !== id)), 4000);
  }, []);

  const value = {
    notify: (m) => push(m, "info"),
    success: (m) => push(m, "success"),
    error: (m) => push(m, "error"),
  };

  const styles = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300",
    error: "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-300",
    info: "border-border bg-card text-foreground",
  };
  const icons = { success: CheckCircle2, error: AlertCircle, info: Info };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] space-y-2 w-[min(22rem,calc(100vw-2rem))]">
        {items.map((i) => {
          const Icon = icons[i.type] || Info;
          return (
            <div key={i.id} className={cn("flex items-start gap-2 rounded-lg border shadow-lg px-3 py-2 text-sm", styles[i.type])}>
              <Icon className="h-4 w-4 mt-0.5 shrink-0" />
              <span className="break-words">{i.message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () =>
  useContext(ToastContext) || { notify: () => {}, success: () => {}, error: () => {} };
