import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Beer, LogIn, LogOut, QrCode, Globe, Menu } from 'lucide-react';
import { DeviceLinkModal } from './DeviceLinkModal';
import { User } from '../types';
import { Button, IconButton } from './ui';

interface HeaderProps {
  currentUser: User | null;
  onGoHome: () => void;
  onSignOut?: () => void;
  onSignIn?: () => void;
}

export default function Header({ currentUser, onGoHome, onSignOut, onSignIn }: HeaderProps) {
  const [showQrModal, setShowQrModal] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { t, i18n } = useTranslation();

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const toggleLanguage = () => {
    const nextLang = i18n.language.startsWith('vi') ? 'en' : 'vi';
    i18n.changeLanguage(nextLang);
  };

  return (
    <header className="relative sticky top-0 z-50 flex items-center justify-between border-b border-glass bg-bg-primary/80 backdrop-blur-md px-4 py-3 sm:px-8 sm:py-4 max-[360px]:px-2 max-[360px]:py-2">
      <Button
        variant="ghost"
        onClick={onGoHome}
        className="-ml-2 !px-1 !py-1 gap-2"
        aria-label={t('header.home')}
      >
        <div className="w-8 h-8 rounded-full bg-primary-container text-primary flex items-center justify-center shrink-0 shadow-sm">
          <Beer className="w-5 h-5 text-primary" />
        </div>
        <span className="font-extrabold text-gold-text text-xl sm:text-2xl max-[360px]:hidden tracking-tight">
          BeerVote
        </span>
      </Button>

      {/* Desktop Navigation */}
      <div className="hidden md:flex items-center gap-2">
        {/* Nút chuyển đổi ngôn ngữ */}
        <Button
          variant="secondary"
          size="sm"
          onClick={toggleLanguage}
          title={t('header.switch_lang')}
          aria-label={t('header.switch_lang')}
          leftIcon={<Globe aria-hidden="true" className="w-3.5 h-3.5 text-primary" />}
        >
          {t('header.lang_code')}
        </Button>

        {!currentUser && onSignIn && (
          <Button
            variant="primary"
            size="sm"
            onClick={onSignIn}
            leftIcon={<LogIn className="w-4 h-4 mr-0.5" />}
          >
            {t('header.login')}
          </Button>
        )}

        {currentUser && (
          <div className="flex items-center gap-2 rounded-full border border-glass bg-bg-card px-2 py-1 sm:px-4 sm:py-2 max-[360px]:px-1 max-[360px]:py-0.5 max-[640px]:min-w-0 max-[640px]:flex-1">
            {currentUser.avatar ? (
              <img
                src={currentUser.avatar}
                alt=""
                className="h-5 w-5 sm:h-6 sm:w-6 rounded-full border border-glass object-cover max-[360px]:h-4 max-[360px]:w-4"
              />
            ) : (
              <div className="h-6 w-6 rounded-full bg-primary-container flex items-center justify-center text-primary">
                <Beer className="w-3.5 h-3.5 text-primary" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <span className="text-xs sm:text-sm">
                <strong className="block truncate text-text-primary sm:inline max-[360px]:max-w-none">
                  {currentUser.nickname}
                </strong>
                {currentUser.realName && (
                  <span className="ml-1 hidden text-text-secondary md:inline">
                    ({currentUser.realName})
                  </span>
                )}
              </span>
            </div>

            <IconButton
              label={t('header.qr_title')}
              icon={<QrCode />}
              onClick={() => setShowQrModal(true)}
            />

            {onSignOut && (
              <IconButton label={t('header.logout')} icon={<LogOut />} onClick={onSignOut} />
            )}
          </div>
        )}
      </div>

      {/* Mobile Hamburger Toggle */}
      <div className="flex items-center gap-1.5 md:hidden">
        <Button
          variant="secondary"
          size="sm"
          onClick={toggleLanguage}
          title={t('header.switch_lang')}
          aria-label={t('header.switch_lang')}
          leftIcon={<Globe aria-hidden="true" className="w-3 h-3 text-primary" />}
        >
          {t('header.lang_code')}
        </Button>

        <IconButton
          label={isMenuOpen ? t('header.close_menu') : t('header.open_menu')}
          icon={<Menu />}
          aria-expanded={isMenuOpen}
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        />
      </div>

      {/* Mobile Menu Dropdown */}
      {isMenuOpen && (
        <div
          className="fixed inset-x-0 top-[57px] sm:top-[65px] border-b border-glass bg-bg-primary/95 backdrop-blur-md p-4 shadow-glass md:hidden z-40 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsMenuOpen(false);
          }}
        >
          <div className="flex flex-col gap-3">
            {currentUser ? (
              <>
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-bg-card border border-glass">
                  {currentUser.avatar ? (
                    <img
                      src={currentUser.avatar}
                      alt=""
                      className="h-10 w-10 rounded-full border border-glass object-cover shrink-0"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-primary-container flex items-center justify-center text-primary shrink-0">
                      <Beer className="w-5 h-5 text-primary" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-text-primary truncate">
                      {currentUser.nickname}
                    </div>
                    {currentUser.realName && (
                      <div className="text-xs text-text-secondary truncate">
                        {currentUser.realName}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="justify-center !rounded-xl text-xs"
                    onClick={() => {
                      setShowQrModal(true);
                      setIsMenuOpen(false);
                    }}
                    leftIcon={<QrCode aria-hidden="true" className="w-4 h-4 text-gold-text" />}
                  >
                    {t('header.qr_title')}
                  </Button>

                  {onSignOut && (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="justify-center !rounded-xl text-xs !text-red"
                      onClick={() => {
                        onSignOut();
                        setIsMenuOpen(false);
                      }}
                      leftIcon={<LogOut aria-hidden="true" className="w-4 h-4" />}
                    >
                      {t('header.logout')}
                    </Button>
                  )}
                </div>
              </>
            ) : (
              onSignIn && (
                <Button
                  variant="primary"
                  className="w-full justify-center min-h-[44px]"
                  onClick={() => {
                    onSignIn();
                    setIsMenuOpen(false);
                  }}
                  leftIcon={<LogIn className="w-4 h-4" />}
                >
                  {t('header.login')}
                </Button>
              )
            )}
          </div>
        </div>
      )}

      {/* Đăng nhập thiết bị khác bằng QR (mã dùng một lần) */}
      <DeviceLinkModal
        isOpen={showQrModal && Boolean(currentUser)}
        onClose={() => setShowQrModal(false)}
        authToken={currentUser?.token}
      />
    </header>
  );
}
