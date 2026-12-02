import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// Shared browser lifecycle: only one listener set regardless of mounted media count.
const listeners = new Set<() => void>();
function snapshot() {
  return typeof document !== "undefined" && !document.hidden && navigator.onLine;
}
function notify() { listeners.forEach(listener => listener()); }
function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    document.addEventListener("visibilitychange", notify);
    window.addEventListener("online", notify);
    window.addEventListener("offline", notify);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      document.removeEventListener("visibilitychange", notify);
      window.removeEventListener("online", notify);
      window.removeEventListener("offline", notify);
    }
  };
}
export function useForegroundActivity() {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
export function useScreenActivity<T extends Element>() {
  const ref = useRef<T>(null);
  const foreground = useForegroundActivity();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") { setVisible(true); return; }
    const observer = new IntersectionObserver(entries => {
      setVisible(entries.some(entry => entry.isIntersecting));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, active: foreground && visible };
}