import { useEffect, useRef } from 'react';
import { RotateCcw, Trash2, X } from 'lucide-react';

interface RestartDialogProps {
  onCancel: () => void;
  onConfirm: () => void;
}

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function RestartDialog({ onCancel, onConfirm }: RestartDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancelRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancelRef.current();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, []);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="restart-title"
        aria-describedby="restart-desc"
        ref={dialogRef}
      >
        <button type="button" className="modal-close" onClick={onCancel} aria-label="Đóng hộp thoại">
          <X size={19} aria-hidden="true" />
        </button>

        <span className="modal-icon" aria-hidden="true">
          <RotateCcw size={24} strokeWidth={2.2} />
        </span>
        <p className="eyebrow modal-eyebrow">Làm lại bài mới</p>
        <h2 id="restart-title">Xóa bài làm đã lưu và bắt đầu lại?</h2>
        <p id="restart-desc" className="modal-desc">
          Toàn bộ câu trả lời, kết quả đã chấm, điều chỉnh nhanh và cookie lưu trên trình duyệt này sẽ bị
          xóa sạch. Thao tác này không thể hoàn tác.
        </p>
        <p className="modal-hint">
          Chỉ muốn xem lại kết quả cũ? Chọn <strong>“Giữ bài cũ”</strong> — mọi thứ vẫn còn nguyên.
        </p>

        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onCancel} ref={cancelRef}>
            Giữ bài cũ
          </button>
          <button type="button" className="btn btn-restart modal-confirm" onClick={onConfirm}>
            <Trash2 size={16} strokeWidth={2.2} aria-hidden="true" />
            Xóa &amp; làm lại
          </button>
        </div>
      </div>
    </div>
  );
}
