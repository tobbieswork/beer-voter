import { useState, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Beer, LogIn, Lightbulb } from 'lucide-react';
import { Banner, Button, Chip, TextField } from '../ui';
import { PasswordField } from './PasswordField';

interface GuestRegisterFormProps {
  usedNicknames: string[];
  isSubmitting: boolean;
  error: string;
  onErrorChange: (err: string) => void;
  onSubmit: (data: {
    username: string;
    password: string;
    realName: string;
    nickname: string;
  }) => void;
  onSwitchToLogin: () => void;
  onCancel: () => void;
}

export function GuestRegisterForm({
  usedNicknames,
  isSubmitting,
  error,
  onErrorChange,
  onSubmit,
  onSwitchToLogin,
  onCancel,
}: GuestRegisterFormProps) {
  const { t } = useTranslation();
  const [nickname, setNickname] = useState('');
  const [realName, setRealName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const isUsed = (name: string) =>
    usedNicknames.some((un) => un.trim().toLowerCase() === name.trim().toLowerCase());
  const funnyNames = t('guest_modal.funny_names', { returnObjects: true }) as string[];
  // Biệt danh còn trống xếp trước
  const sortedNames = [...funnyNames].sort((a, b) => Number(isUsed(a)) - Number(isUsed(b)));

  const clearError = () => {
    if (error) onErrorChange('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) return onErrorChange(t('guest_modal.err_nickname'));
    if (!realName.trim()) return onErrorChange(t('guest_modal.err_realname'));
    if (!username.trim()) return onErrorChange(t('guest_modal.err_username'));
    if (!password || password.length < 4) return onErrorChange(t('guest_modal.err_password'));

    onSubmit({
      username: username.trim(),
      password,
      realName: realName.trim(),
      nickname: nickname.trim(),
    });
  };

  return (
    <>
      <p className="mb-4 text-center text-sm text-text-secondary">
        {t('guest_modal.register_desc')}
      </p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && <Banner tone="error" message={error} />}

        <TextField
          id="guest-username"
          label={t('guest_modal.username_label')}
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
          id="guest-password"
          label={t('guest_modal.password_label')}
          placeholder={t('guest_modal.password_ph')}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            clearError();
          }}
          minLength={4}
          required
        />

        <TextField
          id="guest-realname"
          label={t('guest_modal.realname_label')}
          placeholder={t('guest_modal.realname_ph')}
          value={realName}
          onChange={(e) => {
            setRealName(e.target.value);
            clearError();
          }}
          maxLength={30}
        />

        <TextField
          id="guest-nickname"
          label={t('guest_modal.nickname_label')}
          placeholder={t('guest_modal.nickname_ph')}
          value={nickname}
          onChange={(e) => {
            setNickname(e.target.value);
            clearError();
          }}
          maxLength={25}
          required
        />

        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
            <Lightbulb aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span>{t('guest_modal.suggest_title')}</span>
          </p>
          <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
            {sortedNames.map((fn) => {
              const used = isUsed(fn);
              return (
                <Chip
                  key={fn}
                  disabled={used}
                  title={used ? t('guest_modal.name_taken') : t('guest_modal.name_pick')}
                  onClick={() => {
                    setNickname(fn);
                    clearError();
                  }}
                >
                  {used
                    ? t('guest_modal.name_used_tag', { name: fn })
                    : t('guest_modal.name_free_tag', { name: fn })}
                </Chip>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Button
            variant="primary"
            type="submit"
            className="w-full justify-center"
            isLoading={isSubmitting}
            icon={<Beer aria-hidden="true" className="h-4 w-4 shrink-0" />}
          >
            {isSubmitting ? t('guest_modal.registering') : t('guest_modal.register_submit')}
          </Button>
          <Button
            variant="secondary"
            type="button"
            className="w-full justify-center"
            icon={<LogIn aria-hidden="true" className="h-4 w-4 shrink-0" />}
            onClick={onSwitchToLogin}
          >
            {t('guest_modal.have_account')}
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
