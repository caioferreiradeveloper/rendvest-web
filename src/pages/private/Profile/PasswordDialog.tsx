import { useEffect, useRef, useState, type FormEvent } from 'react';
import InputPassword from '@components/forms/fields/InputPassword';
import { Button } from '@components/ui/buttons';
import { useToast } from '@contexts/ToastContext';
import { toApiAlert } from '@services/api/apiFeedback';
import { authService } from '@services/auth/authService';

const passwordFields = [
  { name: 'current_password', label: 'Senha atual', autoComplete: 'current-password' },
  { name: 'new_password', label: 'Nova senha', autoComplete: 'new-password' },
  { name: 'confirm_password', label: 'Confirme a nova senha', autoComplete: 'new-password' },
] as const;

export default function PasswordDialog({ onDismiss }: { onDismiss: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const passwords = {
      current_password: String(form.get('current_password') ?? ''),
      new_password: String(form.get('new_password') ?? ''),
      confirm_password: String(form.get('confirm_password') ?? ''),
    };
    if (passwords.new_password !== passwords.confirm_password) {
      setError('As senhas não coincidem.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await authService.changePassword(passwords);
      dialogRef.current?.close();
      onDismiss();
      showToast({ kind: 'success', title: 'Senha alterada', message: 'Use a nova senha no próximo acesso.' });
    } catch (error) {
      setError(toApiAlert(error, 'Não foi possível alterar sua senha.').message);
      setSaving(false);
    }
  }

  return (
    <dialog ref={dialogRef} className="profile-dialog" aria-labelledby="password-dialog-title"
      onCancel={(event) => { event.preventDefault(); if (!saving) onDismiss(); }}>
      <h2 id="password-dialog-title">Alterar senha</h2>
      <form className="profile-form" onSubmit={changePassword} aria-busy={saving}>
        {passwordFields.map(({ name, label, autoComplete }) => (
          <InputPassword
            key={name}
            id={`profile-${name}`}
            name={name}
            label={label}
            autoComplete={autoComplete}
            required
            disabled={saving}
          />
        ))}
        {error && <p className="profile-form__error" role="alert">{error}</p>}
        <div className="profile-actions">
          <Button variant="secondary" disabled={saving} onClick={onDismiss}>Cancelar</Button>
          <Button type="submit" disabled={saving}>{saving ? 'Alterando…' : 'Alterar senha'}</Button>
        </div>
      </form>
    </dialog>
  );
}
