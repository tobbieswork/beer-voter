import { useState, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Beer, LogIn, Eye, EyeOff, AlertCircle, Lightbulb } from 'lucide-react';
import { Button } from '../ui';
import { VI_FUNNY_NAMES, EN_FUNNY_NAMES } from './funnyNames';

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
  const { t, i18n } = useTranslation();
  const [nickname, setNickname] = useState('');
  const [realName, setRealName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const funnyNames = i18n.language === 'en' ? EN_FUNNY_NAMES : VI_FUNNY_NAMES;
  const sortedNames = [...funnyNames].sort((a, b) => {
    const aUsed = usedNicknames.some((un) => un.trim().toLowerCase() === a.trim().toLowerCase());
    const bUsed = usedNicknames.some((un) => un.trim().toLowerCase() === b.trim().toLowerCase());
    if (aUsed && !bUsed) return 1;
    if (!aUsed && bUsed) return -1;
    return 0;
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) {
      onErrorChange(
        i18n.language === 'en'
          ? 'Please enter your display nickname!'
          : 'Vui lòng nhập Biệt danh hiển thị!'
      );
      return;
    }
    if (!realName.trim()) {
      onErrorChange(
        i18n.language === 'en'
          ? 'Please provide your real name to distinguish from others!'
          : 'Vui lòng cung cấp tên thật để phân biệt biệt danh!'
      );
      return;
    }
    if (!username.trim()) {
      onErrorChange(
        i18n.language === 'en'
          ? 'Please enter a username or email!'
          : 'Vui lòng nhập Tên đăng nhập hoặc Email để phân biệt với người trùng tên!'
      );
      return;
    }
    if (!password || password.length < 4) {
      onErrorChange(
        i18n.language === 'en'
          ? 'Please enter a password with at least 4 characters!'
          : 'Vui lòng nhập mật khẩu tối thiểu 4 ký tự để bảo vệ tài khoản!'
      );
      return;
    }

    onSubmit({
      username: username.trim(),
      password,
      realName: realName.trim(),
      nickname: nickname.trim(),
    });
  };

  return (
    <>
      <p className="modal-desc">
        {i18n.language === 'en'
          ? 'Provide details and set a password to restore account on any device.'
          : 'Cung cấp thông tin của bạn và tạo mật khẩu để có thể khôi phục tài khoản trên mọi thiết bị khác.'}
      </p>
      <form onSubmit={handleSubmit}>
        {error && (
          <div className="modal-error-box animate-fade-in flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="guest-username">
            {i18n.language === 'en' ? 'Username / Email' : 'Tên đăng nhập / Email'}
          </label>
          <input
            type="text"
            id="guest-username"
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
          <label htmlFor="guest-password">
            {i18n.language === 'en' ? 'Security Password' : 'Mật khẩu bảo mật'}
          </label>
          <div className="relative flex items-center">
            <input
              type={showPassword ? 'text' : 'password'}
              id="guest-password"
              placeholder={
                i18n.language === 'en' ? 'Minimum 4 characters...' : 'Mật khẩu tối thiểu 4 ký tự...'
              }
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) onErrorChange('');
              }}
              minLength={4}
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

        <div className="form-group">
          <label htmlFor="guest-realname">{t('guest_modal.realname_label')}</label>
          <input
            type="text"
            id="guest-realname"
            placeholder={i18n.language === 'en' ? 'e.g. Tom Smith...' : 'Ví dụ: Nguyễn Văn Hùng...'}
            value={realName}
            onChange={(e) => {
              setRealName(e.target.value);
              if (error) onErrorChange('');
            }}
            maxLength={30}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="guest-nickname">{t('guest_modal.nickname_label')}</label>
          <input
            type="text"
            id="guest-nickname"
            placeholder={
              i18n.language === 'en'
                ? 'e.g. Snack Destroyer, Beer Master...'
                : 'Ví dụ: Chiến Thần Diệt Mồi, Hùng Beer Thủ...'
            }
            value={nickname}
            onChange={(e) => {
              setNickname(e.target.value);
              if (error) onErrorChange('');
            }}
            maxLength={25}
            required
          />
        </div>

        <div className="mb-6">
          <span className="funny-name-label flex items-center gap-1.5">
            <Lightbulb className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>
              {i18n.language === 'en'
                ? 'Suggested unused nicknames (✨ is available):'
                : 'Gợi ý biệt danh chưa sử dụng (✨ là còn trống):'}
            </span>
          </span>
          <div className="funny-name-scroll">
            {sortedNames.map((fn, idx) => {
              const isUsed = usedNicknames.some(
                (un) => un.trim().toLowerCase() === fn.trim().toLowerCase()
              );
              return (
                <button
                  key={idx}
                  type="button"
                  className={isUsed ? 'badge-funny-used' : 'badge-funny-unused'}
                  onClick={() => {
                    if (!isUsed) {
                      setNickname(fn);
                      if (error) onErrorChange('');
                    }
                  }}
                  disabled={isUsed}
                  title={
                    isUsed
                      ? i18n.language === 'en'
                        ? 'This nickname is already taken in this party!'
                        : 'Biệt danh này đã có người chọn trong kèo nhậu này!'
                      : i18n.language === 'en'
                        ? 'Click to select this nickname'
                        : 'Bấm để chọn biệt danh này'
                  }
                >
                  {isUsed
                    ? i18n.language === 'en'
                      ? `${fn} 🛑 (Used)`
                      : `${fn} 🛑 (Đã dùng)`
                    : `✨ ${fn}`}
                </button>
              );
            })}
          </div>
        </div>

        <div className="form-actions-vertical gap-2">
          <Button
            variant="primary"
            type="submit"
            className="w-full justify-center"
            disabled={isSubmitting}
            icon={<Beer className="w-4 h-4 shrink-0" />}
          >
            {isSubmitting
              ? i18n.language === 'en'
                ? 'REGISTERING...'
                : 'ĐANG ĐĂNG KÝ...'
              : i18n.language === 'en'
                ? 'CONFIRM REGISTER'
                : 'XÁC NHẬN ĐĂNG KÝ'}
          </Button>
          <Button
            variant="secondary"
            type="button"
            className="w-full justify-center"
            icon={<LogIn className="w-4 h-4 shrink-0" />}
            onClick={onSwitchToLogin}
          >
            {i18n.language === 'en'
              ? 'Already have guest account? Sign In'
              : 'Bạn đã có tài khoản cũ? Đăng Nhập'}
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
