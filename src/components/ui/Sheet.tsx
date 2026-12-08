import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useIsMobile } from '../../shared/useMediaQuery';
import { IconButton } from './IconButton';
import { cn } from './cn';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Extra header content next to the title (chips, date…). */
  headerExtra?: ReactNode;
  /** Element id of the dock button that opened it (focus returns there). */
  returnFocusId?: string;
  children: ReactNode;
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

/**
 * ≥768px: glass side panel sliding in from the right.
 * <768px: bottom sheet (max 85dvh) with drag handle; swipe down to close.
 * a11y: role=dialog, Esc closes, focus trap, focus returns to the opener.
 */
export function Sheet({ open, onClose, title, headerExtra, returnFocusId, children }: SheetProps) {
  const isMobile = useIsMobile();
  const ref = useRef<HTMLDivElement>(null);
  const [dragY, setDragY] = useState(0);
  const drag = useRef<{ startY: number; startT: number } | null>(null);
  const titleId = `sheet-title-${title.replace(/\W+/g, '-').toLowerCase()}`;

  useEffect(() => {
    if (!open) return;
    const el = ref.current;
    const first = el?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
      if (e.key === 'Tab' && el) {
        const items = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE));
        if (items.length === 0) return;
        const firstEl = items[0]!;
        const lastEl = items[items.length - 1]!;
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (returnFocusId) document.getElementById(returnFocusId)?.focus();
    };
  }, [open, onClose, returnFocusId]);

  const onPointerDown = (e: PointerEvent) => {
    drag.current = { startY: e.clientY, startT: performance.now() };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!drag.current) return;
    setDragY(Math.max(0, e.clientY - drag.current.startY));
  };
  const onPointerUp = (e: PointerEvent) => {
    if (!drag.current) return;
    const dy = Math.max(0, e.clientY - drag.current.startY);
    const v = dy / Math.max(1, performance.now() - drag.current.startT);
    const h = ref.current?.offsetHeight ?? 1;
    drag.current = null;
    setDragY(0);
    if (dy > h * 0.25 || v > 0.5) onClose();
  };

  return (
    <>
      {/* Scrim: click outside closes. Visible dim only on mobile. */}
      <div
        aria-hidden
        onClick={onClose}
        className={cn(
          'fixed inset-0 z-30 transition-opacity duration-300',
          isMobile ? 'bg-black/40' : 'bg-transparent',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-hidden={!open}
        inert={!open}
        style={isMobile && dragY ? { transform: `translateY(${dragY}px)`, transition: 'none' } : undefined}
        className={cn(
          'fixed z-40 flex flex-col transition-transform duration-400 ease-(--ease-spring)',
          isMobile
            ? 'glass-strong inset-x-0 bottom-0 max-h-[85dvh] rounded-t-sheet pb-[max(16px,env(safe-area-inset-bottom))]'
            : 'glass top-22 right-6 bottom-32 w-[360px] rounded-panel lg:w-[400px] short:!top-3 short:!right-22 short:!bottom-3',
          open
            ? 'translate-x-0 translate-y-0'
            : isMobile
              ? 'translate-y-[110%]'
              : 'translate-x-[calc(100%+160px)]',
        )}
      >
        {isMobile && (
          <div
            className="flex h-6 shrink-0 cursor-grab touch-none items-center justify-center"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <span className="h-1 w-9 rounded-full bg-border-strong" />
          </div>
        )}
        <header className={cn('flex shrink-0 items-center gap-3 px-5', isMobile ? 'pb-3' : 'pt-5 pb-4')}>
          <h2 id={titleId} className="text-xl font-bold md:text-2xl">
            {title}
          </h2>
          <div className="flex min-w-0 flex-1 items-center gap-2">{headerExtra}</div>
          <IconButton label={`Close ${title}`} onClick={onClose}>
            <X className="size-5" />
          </IconButton>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
      </div>
    </>
  );
}
