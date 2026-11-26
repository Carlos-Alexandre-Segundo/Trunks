'use client';
import { useEffect, useRef, type ReactNode } from 'react';
export default function Modal({
  title,
  open,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!open) return;
    const dialog = ref.current!;
    dialog.showModal();
    document.body.classList.add('dialog-open');
    return () => {
      dialog.close();
      document.body.classList.remove('dialog-open');
    };
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={`panel-dialog ${wide ? 'admin-dialog' : ''}`}
      onClose={onClose}
      aria-label={title}
    >
      <div className="dialog-top">
        <div>
          <p className="eyebrow blue">JOÃO FELIPE TRUNKS</p>
          <h2>{title}</h2>
        </div>
        <button
          type="button"
          className="close-dialog"
          onClick={onClose}
          aria-label={`Fechar ${title}`}
        >
          ✕
        </button>
      </div>
      {children}
    </dialog>
  );
}
