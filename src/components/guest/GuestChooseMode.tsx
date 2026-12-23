import { useTranslation } from 'react-i18next';
import { GoogleLogin, CredentialResponse } from '@react-oauth/google';
import { UserPlus, LogIn } from 'lucide-react';
import { Banner, Button } from '../ui';

interface GuestChooseModeProps {
  isVerifying: boolean;
  googleError: string;
  onGoogleSuccess: (response: CredentialResponse) => void;
  onGoogleError: (err: string) => void;
  onSelectGuestRegister: () => void;
  onSelectGuestLogin: () => void;
}

// Id kèo đang mở: ưu tiên đường dẫn /events/:id, rồi mới tới ?eventId= của link cũ
function getCurrentEventId(): string {
  const match = window.location.pathname.match(/^\/events\/([^/]+)/);
  if (match) return decodeURIComponent(match[1]);
  return new URLSearchParams(window.location.search).get('eventId') || '';
}

// Đường kẻ có chữ ở giữa
function Divider({ text }: { text: string }) {
  return (
    <div className="mb-3 mt-4 flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-text-muted before:h-px before:flex-1 before:bg-glass after:h-px after:flex-1 after:bg-glass">
      <span>{text}</span>
    </div>
  );
}

export function GuestChooseMode({
  isVerifying,
  googleError,
  onGoogleSuccess,
  onGoogleError,
  onSelectGuestRegister,
  onSelectGuestLogin,
}: GuestChooseModeProps) {
  const { t } = useTranslation();

  return (
    <>
      <p className="mb-6 text-center text-sm text-text-secondary">{t('guest_modal.choose_desc')}</p>

      <Divider text={t('guest_modal.quick_signin')} />

      <div className="mb-4 flex flex-col items-center gap-3">
        {isVerifying ? (
          <p role="status" className="p-4 text-[0.9rem] text-text-secondary">
            {t('guest_modal.verifying')}
          </p>
        ) : (
          <>
            <GoogleLogin
              onSuccess={onGoogleSuccess}
              onError={() => onGoogleError(t('guest_modal.google_failed'))}
              ux_mode="redirect"
              login_uri={`${window.location.origin}/api/auth/google/callback`}
              text="continue_with"
              shape="rectangular"
              theme="outline"
              size="large"
              width="280"
            />

            {import.meta.env.VITE_GITHUB_CLIENT_ID && (
              <a
                href={`/api/auth/github/login?eventId=${encodeURIComponent(getCurrentEventId())}`}
                className="flex min-h-11 w-[280px] items-center justify-center gap-3 rounded-xl bg-text-primary px-6 py-3 text-[0.95rem] font-semibold text-white transition-colors hover:bg-text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-text"
              >
                <svg
                  height="20"
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  version="1.1"
                  width="20"
                  fill="currentColor"
                >
                  <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.35 3.1 1.07.01.66.01 1.29.01 1.47 0 .21-.15.46-.55.38A8.013 8.013 0 0 1 0 8c0-4.42 3.58-8 8-8z"></path>
                </svg>
                <span>{t('guest_modal.github')}</span>
              </a>
            )}
          </>
        )}
      </div>

      {googleError && <Banner tone="error" message={googleError} className="mb-4" />}

      <Divider text={t('guest_modal.or_guest')} />

      <div className="flex flex-col gap-2">
        <Button
          variant="primary"
          className="min-h-[44px] w-full justify-center"
          icon={<UserPlus aria-hidden="true" className="h-4 w-4 shrink-0" />}
          onClick={onSelectGuestRegister}
        >
          {t('guest_modal.create_guest')}
        </Button>
        <Button
          variant="secondary"
          className="min-h-[44px] w-full justify-center"
          icon={<LogIn aria-hidden="true" className="h-4 w-4 shrink-0" />}
          onClick={onSelectGuestLogin}
        >
          {t('guest_modal.login_guest')}
        </Button>
      </div>
    </>
  );
}
