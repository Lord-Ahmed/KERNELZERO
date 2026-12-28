import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  wide?: boolean;
  dismissable?: boolean;
  children: ReactNode;
  accentClass?: string;
}

/**
 * Accessible native `<dialog>` modal following Modern Web Guidance:
 * - Uses `showModal()` for top-layer rendering, focus containment, and Esc close.
 * - Does not duplicate `role="dialog"` or `aria-modal`.
 * - Includes pointer-outside light-dismiss fallback for browsers without `closedBy`.
 */
export function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  wide = false,
  dismissable = true,
  children,
  accentClass = 'text-accent-emerald',
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    const handleCancel = (e: Event) => {
      if (!dismissable) {
        e.preventDefault();
      }
    };

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!dismissable) return;
      pressedOutsideRef.current = isOutside(e);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!dismissable) return;
      if (pressedOutsideRef.current && isOutside(e)) {
        dialog.close();
      }
      pressedOutsideRef.current = false;
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('cancel', handleCancel);

    // Fallback light dismiss when native closedBy is unavailable (e.g., Safari)
    const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;
    if (!supportsClosedBy) {
      dialog.addEventListener('pointerdown', handlePointerDown);
      dialog.addEventListener('pointerup', handlePointerUp);
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('cancel', handleCancel);
      if (!supportsClosedBy) {
        dialog.removeEventListener('pointerdown', handlePointerDown);
        dialog.removeEventListener('pointerup', handlePointerUp);
      }
    };
  }, [dismissable, onClose]);

  const titleId = `dlg-title-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className={wide ? 'modal-wide' : undefined}
      {...({ closedby: dismissable ? 'any' : 'none' } as Record<string, string>)}
    >
      <div className="flex flex-col max-h-[88dvh] w-full bg-bg-card text-text-primary">
        <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border-hairline bg-bg-elevated/90 shrink-0">
          <div className="min-w-0">
            <h2
              id={titleId}
              className={`font-mono text-sm font-bold tracking-wider uppercase truncate ${accentClass}`}
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-text-muted truncate mt-0.5">{subtitle}</p>
            )}
          </div>
          {dismissable && (
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close modal"
              className="flex items-center justify-center min-w-[44px] min-h-[44px] w-11 h-11 rounded-sm border border-border-active bg-bg-card text-text-muted hover:text-text-primary hover:border-slate-400 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </header>
        <div className="scroller overflow-y-auto p-4 flex-1">{children}</div>
      </div>
    </dialog>
  );
}
