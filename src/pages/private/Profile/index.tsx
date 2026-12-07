import { KeyRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import InputText from '@components/forms/fields/InputText';
import { Button } from '@components/ui/buttons';
import { useToast } from '@contexts/ToastContext';
import { useAuth } from '@hooks/useAuth';
import { toApiAlert } from '@services/api/apiFeedback';
import type { ProfileDetails } from '@services/auth/authService';
import PasswordDialog from './PasswordDialog';
import './Profile.scss';

const fields = [
  { name: 'first_name', label: 'Nome', autoComplete: 'given-name' },
  { name: 'last_name', label: 'Sobrenome', autoComplete: 'family-name' },
  { name: 'email', label: 'E-mail', autoComplete: 'email' },
] as const;

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();
  const [changes, setChanges] = useState<Partial<ProfileDetails>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [passwordOpen, setPasswordOpen] = useState(false);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await updateProfile(changes);
      setChanges({});
      showToast({ kind: 'success', title: 'Perfil atualizado', message: 'Seus dados foram salvos.' });
    } catch (error) {
      setError(toApiAlert(error, 'Não foi possível salvar seus dados.').message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="profile-page">
      <h1>Perfil</h1>
      <section className="profile-card" aria-labelledby="profile-details-title">
        <h2 id="profile-details-title">Dados pessoais</h2>
        <form className="profile-form" onSubmit={saveProfile} aria-busy={saving}>
          <div className="profile-form__fields">
            {fields.map(({ name, label, autoComplete }) => (
              <InputText
                key={name}
                id={`profile-${name}`}
                label={label}
                autoComplete={autoComplete}
                type={name === 'email' ? 'email' : 'text'}
                maxLength={name === 'email' ? 254 : 150}
                required={name === 'email'}
                value={changes[name] ?? user?.[name] ?? ''}
                disabled={saving}
                onChange={(event) => setChanges({ ...changes, [name]: event.target.value })}
              />
            ))}
          </div>
          {error && <p className="profile-form__error" role="alert">{error}</p>}
          <div className="profile-actions">
            <Button type="submit" disabled={saving || Object.keys(changes).length === 0}>
              {saving ? 'Salvando…' : 'Salvar alterações'}
            </Button>
          </div>
        </form>
      </section>
      <section className="profile-card profile-card--security" aria-labelledby="profile-security-title">
        <h2 id="profile-security-title">Segurança</h2>
        <Button icon={<KeyRound size={17} />} variant="secondary" aria-haspopup="dialog"
          onClick={() => setPasswordOpen(true)}>
          Alterar senha
        </Button>
      </section>
      {passwordOpen && <PasswordDialog onDismiss={() => setPasswordOpen(false)} />}
    </main>
  );
}
