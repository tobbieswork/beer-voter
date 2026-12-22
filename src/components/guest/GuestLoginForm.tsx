import { useState, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LogIn, UserPlus } from 'lucide-react';
import { Banner, Button, TextField } from '../ui';
import { PasswordField } from './PasswordField';

interface GuestLoginFormProps {
  isSubmitting: boolean;
  error: string;
  onErrorChange: (err: string) => void;
  onSubmit: (data: { username: string; password: string }) => void;
  onSwitchToRegister: () => void;
  onCancel: () => void;
}

export function GuestLoginForm({
  isSubmitting,
  error,
  onErrorChange,
  onSubmit,
  onSwitchToRegister,
  onCancel,
}: GuestLoginFormProps) {
  const { t } = useTranslation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const clearError = () => {
    if (error) onErrorChange('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return onErrorChange(t('guest_modal.err_login_username'));
    if (!password) return onErrorChange(t('guest_modal.err_login_password'));
    onSubmit({ username: username.trim(), password });
  };

  return (
    <>
      <p className="mb-4 text-center text-sm text-text-secondary">{t('guest_modal.login_desc')}</p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && <Banner tone="error" message={error} />}

        <TextField
          id="login-username"
          label={t('guest_modal.login_username_label')}
          placeholder={t('guest_modal.username_ph')}
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            clearError();
          }}
          maxLength={50}
          autoFocus
          required
        />

        <PasswordField
          id="login-password"
          label={t('guest_modal.login_password_label')}
          placeholder={t('guest_modal.login_password_ph')}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            clearError();
          }}
          required
        />

        <div className="mt-2 flex flex-col gap-2">
          <Button
            variant="primary"
            type="submit"
            className="w-full justify-center"
            isLoading={isSubmitting}
            icon={<LogIn aria-hidden="true" className="h-4 w-4 shrink-0" />}
          >
            {isSubmitting ? t('guest_modal.logging_in') : t('guest_modal.login_submit')}
          </Button>
          <Button
            variant="secondary"
            type="button"
            className="w-full justify-center"
            icon={<UserPlus aria-hidden="true" className="h-4 w-4 shrink-0" />}
            onClick={onSwitchToRegister}
          >
            {t('guest_modal.create_guest')}
          </Button>
          <Button
            variant="secondary"
            type="button"
            className="w-full justify-center"
            onClick={onCancel}
          >
            {t('create_event.cancel')}
          </Button>
        </div>
      </form>
    </>
  );
}
