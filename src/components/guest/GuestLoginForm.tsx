import { useState, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LogIn, UserPlus, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { Button } from '../ui';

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
  const { t, i18n } = useTranslation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      onErrorChange(
        i18n.language === 'en'
          ? 'Please enter your username or email!'
          : 'Vui lòng nhập Tên đăng nhập hoặc Email của bạn!'
      );
      return;
    }
    if (!password) {
      onErrorChange(
        i18n.language === 'en' ? 'Please enter your password!' : 'Vui lòng nhập mật khẩu!'
      );
      return;
    }

    onSubmit({
      username: username.trim(),
      password,
    });
  };

  return (
    <>
      <p className="modal-desc">
        {i18n.language === 'en'
          ? 'Enter your old Guest username and password to restore all vote/chat history.'
          : 'Nhập tên đăng nhập và mật khẩu Khách cũ của bạn để đồng bộ toàn bộ lịch sử vote/chat.'}
      </p>
      <form onSubmit={handleSubmit}>
        {error && (
          <div className="modal-error-box animate-fade-in flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="login-username">
            {i18n.language === 'en' ? 'Username / Old Email' : 'Tên đăng nhập / Email cũ'}
          </label>
          <input
            type="text"
            id="login-username"
            placeholder={
              i18n.language === 'en'
                ? 'e.g. tom99 or tom.smith@gmail.com...'
                : 'Ví dụ: hung99 hoặc hung.nguyen@gmail.com...'
            }
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (error) onErrorChange('');
            }}
            maxLength={50}
            autoFocus
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="login-password">
            {i18n.language === 'en' ? 'Password' : 'Mật khẩu tài khoản'}
          </label>
          <div className="relative flex items-center">
            <input
              type={showPassword ? 'text' : 'password'}
              id="login-password"
              placeholder={i18n.language === 'en' ? 'Enter password...' : 'Nhập mật khẩu...'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) onErrorChange('');
              }}
              className="w-full pr-10"
              required
            />
            <button
              type="button"
              className="absolute right-3 bg-transparent border-none text-base cursor-pointer outline-none select-none p-0 flex items-center justify-center opacity-70 hover:opacity-100 transition-opacity"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
              title={showPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
            >
              {showPassword ? (
                <EyeOff className="w-5 h-5 text-text-secondary" />
              ) : (
                <Eye className="w-5 h-5 text-text-secondary" />
              )}
            </button>
          </div>
        </div>

        <div className="form-actions-vertical gap-2 mt-4">
          <Button
            variant="primary"
            type="submit"
            className="w-full justify-center"
            disabled={isSubmitting}
            icon={<LogIn className="w-4 h-4 shrink-0" />}
          >
            {isSubmitting
              ? i18n.language === 'en'
                ? 'LOGGING IN...'
                : 'ĐANG ĐĂNG NHẬP...'
              : i18n.language === 'en'
                ? 'GUEST SIGN IN'
                : 'ĐĂNG NHẬP KHÁCH CŨ'}
          </Button>
          <Button
            variant="secondary"
            type="button"
            className="w-full justify-center"
            icon={<UserPlus className="w-4 h-4 shrink-0" />}
            onClick={onSwitchToRegister}
          >
            {i18n.language === 'en' ? 'Create New Guest Account' : 'Tạo Tài Khoản Khách Mới'}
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
