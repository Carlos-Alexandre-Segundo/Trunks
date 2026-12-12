'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
export default function Modal({
  title,
  open,
  onClose,
  children,
  wide = false,
  className = '',
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [lastView, setLastView] = useState({ title, children });
  // O pai pode limpar o formulário ao fechar; retenha o conteúdo durante o fade.
  useEffect(() => {
    if (open) setLastView({ title, children });
  }, [open, title, children]);
  const visibleTitle = open ? title : lastView.title;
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
      className={`panel-dialog ${wide ? 'admin-dialog' : ''} ${className}`}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      aria-label={visibleTitle}
    >
      <div className="dialog-top">
        <div>
          <p className="eyebrow blue">JOÃO FELIPE TRUNKS</p>
          <h2>{visibleTitle}</h2>
        </div>
        <button
          type="button"
          className="close-dialog"
          onClick={onClose}
          aria-label={`Fechar ${visibleTitle}`}
        >
          ✕
        </button>
      </div>
      {open ? children : lastView.children}
    </dialog>
  );
}
