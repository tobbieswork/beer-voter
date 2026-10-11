import { useTranslation } from 'react-i18next';
import { GoogleLogin, CredentialResponse } from '@react-oauth/google';
import { UserPlus, LogIn, AlertCircle } from 'lucide-react';
import { Button } from '../ui';

interface GuestChooseModeProps {
  isVerifying: boolean;
  googleError: string;
  onGoogleSuccess: (response: CredentialResponse) => void;
  onGoogleError: (err: string) => void;
  onSelectGuestRegister: () => void;
  onSelectGuestLogin: () => void;
}

export function GuestChooseMode({
  isVerifying,
  googleError,
  onGoogleSuccess,
  onGoogleError,
  onSelectGuestRegister,
  onSelectGuestLogin,
}: GuestChooseModeProps) {
  const { i18n } = useTranslation();

  return (
    <>
      <p className="modal-desc">
        {i18n.language === 'en'
          ? 'Select how to join to start voting and chatting with friends.'
          : 'Chọn cách tham gia để bắt đầu bình chọn và chém gió cùng anh em.'}
      </p>

      <div className="join-mode-divider">
        <span>{i18n.language === 'en' ? 'Quick Sign In' : 'Đăng nhập nhanh'}</span>
      </div>

      <div className="flex flex-col items-center gap-3 mb-4">
        {isVerifying ? (
          <div className="text-secondary text-[0.9rem] p-4">
            {i18n.language === 'en' ? 'Verifying...' : 'Đang xác thực...'}
          </div>
        ) : (
          <>
            <GoogleLogin
              onSuccess={onGoogleSuccess}
              onError={() =>
                onGoogleError(
                  i18n.language === 'en'
                    ? 'Google sign in failed. Try again or join as guest!'
                    : 'Đăng nhập Google thất bại. Vui lòng thử lại hoặc tham gia với tư cách khách!'
                )
              }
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
                href={`/api/auth/github/login?eventId=${new URLSearchParams(window.location.search).get('eventId') || ''}`}
                className="btn-github"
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
                <span>Continue with GitHub</span>
              </a>
            )}
          </>
        )}
      </div>

      {googleError && (
        <div className="modal-error-box animate-fade-in mb-4 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
          <span>{googleError}</span>
        </div>
      )}

      <div className="join-mode-divider">
        <span>
          {i18n.language === 'en' ? 'Or Guest Partner' : 'Hoặc dành cho Khách (Chiến Hữu)'}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <Button
          variant="primary"
          className="w-full justify-center min-h-[44px]"
          icon={<UserPlus className="w-4 h-4 shrink-0" />}
          onClick={onSelectGuestRegister}
        >
          {i18n.language === 'en' ? 'Create New Guest Account' : 'Tạo Tài Khoản Khách Mới'}
        </Button>
        <Button
          variant="secondary"
          className="w-full justify-center min-h-[44px]"
          icon={<LogIn className="w-4 h-4 shrink-0" />}
          onClick={onSelectGuestLogin}
        >
          {i18n.language === 'en' ? 'Login Old Guest Account' : 'Đăng Nhập Khách Cũ (Đa thiết bị)'}
        </Button>
      </div>
    </>
  );
}
