import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ToastContext, type ToastAction } from './toastContext.ts';

const SHOW_FOR = 6000;

interface Toast {
  id: number;
  message: string;
  action?: ToastAction;
}

/** Short messages at the bottom of the screen, often with an Undo button. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const show = useCallback((message: string, action?: ToastAction) => {
    setToast({ id: Date.now(), message, action });
  }, []);

  // Sit above any bar of buttons fixed to the bottom. Elsewhere the page gets room to scroll clear.
  useLayoutEffect(() => {
    if (!toast) return;
    const bar = document.querySelector('[data-bottom-bar]');
    const above = bar ? `${Math.max(0, innerHeight - bar.getBoundingClientRect().top) + 12}px` : '';
    area.current!.style.bottom = above;
    const page = document.documentElement;
    const atEnd = page.scrollHeight - innerHeight - scrollY < 120;
    if (!bar && atEnd) window.scrollTo(0, page.scrollHeight);
  }, [toast]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), SHOW_FOR);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      <div ref={area} className="toast-area" role="status">
        {toast && (
          <div className="toast" key={toast.id}>
            <span>{toast.message}</span>
            {toast.action && (
              <button
                onClick={() => {
                  setToast(null);
                  toast.action!.run(); // after clearing, as it may show a message of its own
                }}
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext>
  );
}
