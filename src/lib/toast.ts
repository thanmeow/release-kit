// Minimal global toast store: call toast("Saved", "success") from anywhere;
// <Toaster /> renders them. Each toast disappears after a few seconds.

export type Toast = { id: number; message: string; kind: "success" | "error" };

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function toast(message: string, kind: Toast["kind"] = "success", durationMs = 5000) {
  const id = nextId++;
  toasts = [...toasts, { id, message, kind }];
  emit();
  setTimeout(() => dismissToast(id), durationMs);
}

export function dismissToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

const EMPTY: Toast[] = [];
export const getToasts = () => toasts;
export const getServerToasts = () => EMPTY;
export function subscribeToasts(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}
