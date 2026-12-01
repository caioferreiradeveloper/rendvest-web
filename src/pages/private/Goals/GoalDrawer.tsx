import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { IconButton } from '@components/ui/buttons';

export default function GoalDrawer({ title, label, busy = false, onClose, children }: {
  title: string;
  label?: string;
  busy?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="transaction-drawer__panel transaction-form__panel goals-drawer"
      aria-labelledby="goal-drawer-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <header className="transaction-drawer__header">
        <div>
          {label && <span className="eyebrow">{label}</span>}
          <h2 id="goal-drawer-title">{title}</h2>
        </div>
        <IconButton disabled={busy} icon={<X size="var(--icon-size-18)" />} label="Fechar painel" onClick={onClose} />
      </header>
      {children}
    </dialog>
  );
}
