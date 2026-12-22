import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Beer, LogIn, LogOut, QrCode, Globe, Menu, Lightbulb } from 'lucide-react';
import QRCode from 'qrcode';
import { User } from '../types';
import { Modal, Button } from './ui';

interface HeaderProps {
  currentUser: User | null;
  onGoHome: () => void;
  onSignOut?: () => void;
  onSignIn?: () => void;
}

export default function Header({ currentUser, onGoHome, onSignOut, onSignIn }: HeaderProps) {
  const [showQrModal, setShowQrModal] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const { t, i18n } = useTranslation();

  useEffect(() => {
    if (!showQrModal || !currentUser) {
      return;
    }

    let isMounted = true;
    const rawData = JSON.stringify(currentUser);
    const syncUrl = `${window.location.origin}${window.location.pathname}?authData=${btoa(
      unescape(encodeURIComponent(rawData))
    )}`;

    void QRCode.toDataURL(syncUrl, { width: 180, margin: 1 })
      .then((url) => {
        if (isMounted) {
          setQrDataUrl(url);
        }
      })
      .catch((err: unknown) => {
        console.error('Lỗi tạo mã QR:', err);
      });

    return () => {
      isMounted = false;
    };
  }, [showQrModal, currentUser]);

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
    const nextLang = i18n.language === 'vi' ? 'en' : 'vi';
    i18n.changeLanguage(nextLang);
  };

  return (
    <header className="relative sticky top-0 z-50 flex items-center justify-between border-b border-glass bg-bg-primary/80 backdrop-blur-md px-4 py-3 sm:px-8 sm:py-4 max-[360px]:px-2 max-[360px]:py-2">
      <button
        type="button"
        onClick={onGoHome}
        className="-ml-2 flex items-center gap-2 rounded-full p-1 transition-colors hover:bg-bg-card-hover focus-visible:ring-2 focus-visible:ring-gold"
        aria-label={t('header.home')}
      >
        <div className="w-8 h-8 rounded-full bg-primary-container text-primary flex items-center justify-center shrink-0 shadow-sm">
          <Beer className="w-5 h-5 text-primary" />
        </div>
        <span className="font-extrabold text-gold-text text-xl sm:text-2xl max-[360px]:hidden tracking-tight">
          BeerVote
        </span>
      </button>

      {/* Desktop Navigation */}
      <div className="hidden md:flex items-center gap-2">
        {/* Nút chuyển đổi ngôn ngữ */}
        <button
          type="button"
          onClick={toggleLanguage}
          className="flex h-8 items-center justify-center gap-1 rounded-full border border-glass bg-bg-card px-3 text-xs font-semibold text-text-primary transition-colors hover:bg-bg-card-hover focus-visible:ring-2 focus-visible:ring-gold"
          title={i18n.language === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}
        >
          <Globe className="w-3.5 h-3.5 text-primary" />
          <span>{i18n.language === 'vi' ? 'EN' : 'VI'}</span>
        </button>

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

            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="rounded-full p-1.5 text-text-secondary transition-colors hover:bg-bg-card-hover hover:text-text-primary focus-visible:ring-2 focus-visible:ring-gold"
              title={t('header.qr_title')}
              aria-label={t('header.qr_title')}
            >
              <QrCode className="h-4 w-4" />
            </button>

            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="rounded-full p-1.5 text-text-secondary transition-colors hover:bg-bg-card-hover hover:text-red focus-visible:ring-2 focus-visible:ring-red"
                title={t('header.logout')}
                aria-label={t('header.logout')}
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Mobile Hamburger Toggle */}
      <div className="flex items-center gap-1.5 md:hidden">
        <button
          type="button"
          onClick={toggleLanguage}
          className="flex h-8 items-center justify-center gap-1 rounded-full border border-glass bg-bg-card px-2.5 text-xs font-semibold text-text-primary transition-colors hover:bg-bg-card-hover"
          title={i18n.language === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}
        >
          <Globe className="w-3 h-3 text-primary" />
          <span>{i18n.language === 'vi' ? 'EN' : 'VI'}</span>
        </button>

        <button
          type="button"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          className="p-1.5 text-text-secondary hover:text-text-primary rounded-full hover:bg-bg-card transition-colors"
          aria-label={isMenuOpen ? t('header.close_menu') : t('header.open_menu')}
        >
          <Menu className="w-6 h-6" />
        </button>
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
                  <button
                    type="button"
                    onClick={() => {
                      setShowQrModal(true);
                      setIsMenuOpen(false);
                    }}
                    className="flex items-center justify-center gap-2 p-2.5 rounded-xl border border-glass bg-bg-card text-xs font-semibold text-text-primary hover:bg-bg-card-hover"
                  >
                    <QrCode className="w-4 h-4 text-gold-text" />
                    <span>{t('header.qr_title')}</span>
                  </button>

                  {onSignOut && (
                    <button
                      type="button"
                      onClick={() => {
                        onSignOut();
                        setIsMenuOpen(false);
                      }}
                      className="flex items-center justify-center gap-2 p-2.5 rounded-xl border border-glass bg-bg-card text-xs font-semibold text-red hover:bg-bg-card-hover"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{t('header.logout')}</span>
                    </button>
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

      {/* QR Sync Modal */}
      {showQrModal && currentUser && (
        <Modal
          isOpen={true}
          onClose={() => setShowQrModal(false)}
          maxWidth="sm"
          title={
            <div className="flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-primary-container text-primary flex items-center justify-center mb-2 shadow-sm">
                <QrCode className="w-6 h-6 text-primary" />
              </div>
              <span>{t('header.qr_title')}</span>
            </div>
          }
          description={t('header.qr_description_1')}
        >
          <div className="text-center">
            <div className="flex justify-center bg-white p-3 rounded-2xl mb-4 w-[200px] h-[200px] mx-auto shadow-glass items-center border border-glass">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="QR Code" className="w-[180px] h-[180px] object-contain" />
              ) : (
                <div className="text-text-secondary text-xs">Đang tạo mã QR...</div>
              )}
            </div>

            <div className="text-xs text-text-secondary bg-bg-secondary border border-glass rounded-xl p-3 mb-5 text-left flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-gold-text shrink-0 mt-0.5" />
              <span>{t('header.qr_description_2')}</span>
            </div>

            <Button
              variant="primary"
              className="w-full justify-center"
              onClick={() => setShowQrModal(false)}
            >
              {t('header.qr_close')}
            </Button>
          </div>
        </Modal>
      )}
    </header>
  );
}
