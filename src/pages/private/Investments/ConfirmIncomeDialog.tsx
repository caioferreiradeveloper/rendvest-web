import { useEffect, useId, useRef } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Button } from '@components/ui/buttons';
import './ConfirmIncomeDialog.scss';

interface Props {
  title: string;
  details: string;
  warning: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmIncomeDialog({ title, details, warning, busy, onCancel, onConfirm }: Props) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog ref={dialogRef} className="transaction-confirmation__dialog investment-income-confirmation"
      aria-labelledby={titleId} aria-describedby={descriptionId} aria-busy={busy}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}>
      <span className="transaction-confirmation__icon"><TriangleAlert size={21} aria-hidden="true" /></span>
      <h2 id={titleId}>{title}</h2>
      <div id={descriptionId}>
        <p><strong>{details}</strong></p>
        <p>{warning}</p>
      </div>
      <footer className="transaction-confirmation__actions">
        <Button variant="secondary" disabled={busy} onClick={onCancel}>Voltar</Button>
        <Button disabled={busy} onClick={onConfirm}>{busy ? 'Registrando…' : 'Confirmar'}</Button>
      </footer>
    </dialog>
  );
}
