import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import QRCode from 'qrcode';
import { QrCode, Copy, RefreshCw, ShieldCheck } from 'lucide-react';
import { Modal, Button, Skeleton, Banner } from './ui';
import { useToast } from './ui/toastContext';

interface DeviceLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  authToken?: string;
}

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; url: string; qr: string; expiresAt: number };

// Đăng nhập thiết bị khác: QR chỉ chứa mã dùng một lần (3 phút), không chứa tài khoản hay token
export function DeviceLinkModal({ isOpen, onClose, authToken }: DeviceLinkModalProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [now, setNow] = useState(() => Date.now());
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const load = async () => {
      if (!authToken) {
        if (!cancelled) setState({ kind: 'error', message: t('device_link.need_login') });
        return;
      }
      if (!cancelled) setState({ kind: 'loading' });
      try {
        const res = await fetch('/api/auth/device-link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        });
        const data = (await res.json()) as { code?: string; expiresAt?: number; message?: string };
        if (!res.ok || !data.code || !data.expiresAt) {
          throw new Error(data.message || t('device_link.error_generic'));
        }
        const url = `${window.location.origin}/?link=${encodeURIComponent(data.code)}`;
        const qr = await QRCode.toDataURL(url, {
          width: 240,
          margin: 1,
          errorCorrectionLevel: 'M',
        });
        if (!cancelled) setState({ kind: 'ready', url, qr, expiresAt: data.expiresAt });
      } catch (err) {
        if (!cancelled) {
          setState({
            kind: 'error',
            message: err instanceof Error ? err.message : t('device_link.error_generic'),
          });
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [isOpen, authToken, attempt, t]);

  // Đồng hồ đếm ngược thời hạn mã
  useEffect(() => {
    if (!isOpen || state.kind !== 'ready') return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isOpen, state.kind]);

  const regenerate = useCallback(() => setAttempt((n) => n + 1), []);

  const remainingMs = state.kind === 'ready' ? Math.max(0, state.expiresAt - now) : 0;
  const expired = state.kind === 'ready' && remainingMs === 0;
  const mm = Math.floor(remainingMs / 60000);
  const ss = String(Math.floor((remainingMs % 60000) / 1000)).padStart(2, '0');

  const copyLink = async () => {
    if (state.kind !== 'ready') return;
    try {
      await navigator.clipboard.writeText(state.url);
      toast.show(t('device_link.copied'), { type: 'success' });
    } catch {
      toast.show(t('device_link.copy_failed'), { type: 'error' });
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="sm"
      ariaLabel={t('header.qr_title')}
      title={
        <div className="flex flex-col items-center">
          <div
            aria-hidden="true"
            className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary-container text-primary shadow-sm"
          >
            <QrCode className="h-6 w-6" />
          </div>
          <span>{t('header.qr_title')}</span>
        </div>
      }
      description={t('device_link.description')}
    >
      <div className="flex flex-col items-center gap-4 text-center">
        {state.kind === 'loading' && (
          <Skeleton label={t('device_link.loading')} lines={4} className="h-[264px] w-[264px]" />
        )}

        {state.kind === 'error' && (
          <Banner
            tone="error"
            message={state.message}
            actionLabel={t('ui.retry')}
            onAction={regenerate}
            className="w-full text-left"
          />
        )}

        {state.kind === 'ready' && (
          <>
            <div className="relative rounded-2xl border border-glass bg-white p-3 shadow-glass">
              <img
                src={state.qr}
                alt={t('device_link.qr_alt')}
                width={240}
                height={240}
                className={`h-[240px] w-[240px] ${expired ? 'opacity-20' : ''}`}
              />
              {expired && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Button
                    onClick={regenerate}
                    leftIcon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
                  >
                    {t('device_link.regenerate')}
                  </Button>
                </div>
              )}
            </div>
            <p role="status" className="text-sm font-semibold text-text-secondary">
              {expired
                ? t('device_link.expired')
                : t('device_link.expires_in', { time: `${mm}:${ss}` })}
            </p>
            {!expired && (
              <Button
                variant="secondary"
                size="sm"
                onClick={copyLink}
                leftIcon={<Copy aria-hidden="true" className="h-4 w-4" />}
              >
                {t('device_link.copy_link')}
              </Button>
            )}
          </>
        )}

        <div className="flex w-full items-start gap-2 rounded-xl border border-glass bg-bg-secondary p-3 text-left text-xs text-text-secondary">
          <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gold-text" />
          <span>{t('device_link.safety')}</span>
        </div>

        <Button className="w-full justify-center" onClick={onClose}>
          {t('header.qr_close')}
        </Button>
      </div>
    </Modal>
  );
}
