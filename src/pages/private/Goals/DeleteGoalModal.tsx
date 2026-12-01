import { useEffect, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import MessageAlert from '@components/ui/MessageAlert';
import { Button } from '@components/ui/buttons';

interface DeleteGoalModalProps {
  name: string;
  error: string;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function DeleteGoalModal({
  name, error, isDeleting, onCancel, onConfirm,
}: DeleteGoalModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-goal-title"
      aria-describedby="delete-goal-description"
      className="transaction-confirmation__dialog goal-delete-dialog"
      role="alertdialog"
      onCancel={(event) => {
        event.preventDefault();
        if (!isDeleting) onCancel();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isDeleting) {
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX > bounds.right ||
              event.clientY < bounds.top || event.clientY > bounds.bottom) onCancel();
        }
      }}
    >
      <span className="transaction-confirmation__icon">
        <AlertTriangle size="var(--icon-size-22)" aria-hidden="true" />
      </span>
      <h2 id="delete-goal-title">Excluir meta?</h2>
      <p id="delete-goal-description">A meta <strong>{name}</strong> será removida da sua lista.</p>
      {error && <MessageAlert kind="error" message={error} />}
      <footer className="transaction-confirmation__actions">
        <Button disabled={isDeleting} onClick={onCancel} variant="secondary">Cancelar</Button>
        <Button className="button--danger" disabled={isDeleting} onClick={onConfirm}>
          {isDeleting ? 'Excluindo…' : 'Sim, excluir'}
        </Button>
      </footer>
    </dialog>
  );
}
