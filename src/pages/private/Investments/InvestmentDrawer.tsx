import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { IconButton } from '@components/ui/buttons';
import './InvestmentDrawer.scss';

interface Props {
  title: string;
  moduleLabel: string;
  description?: string;
  busy: boolean;
  onClose: () => void;
  children: ReactNode;
}

export default function InvestmentDrawer({ title, moduleLabel, description, busy, onClose, children }: Props) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="transaction-drawer__panel transaction-form__panel investment-form-drawer"
      aria-labelledby={titleId}
      aria-busy={busy}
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
          <span className="eyebrow">{moduleLabel}</span>
          <h2 id={titleId}>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        <IconButton disabled={busy} icon={<X size="var(--icon-size-18)" />} label="Fechar painel" onClick={onClose} />
      </header>
      {children}
    </dialog>
  );
}
