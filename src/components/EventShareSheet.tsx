import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import QRCode from 'qrcode';
import { Copy, PartyPopper } from 'lucide-react';
import { Sheet, Button, Skeleton } from './ui';
import { useToast } from './ui/toastContext';

interface EventShareSheetProps {
  eventId: string;
  eventTitle?: string;
}

// Bảng chia sẻ hiện một lần sau khi tạo kèo (/events/:id?created=1): link + mã QR.
// Đóng bảng thì bỏ ?created=1 khỏi địa chỉ để tải lại trang không hiện lại.
export default function EventShareSheet({ eventId, eventTitle }: EventShareSheetProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const isOpen = params.get('created') === '1';
  const shareUrl = `${window.location.origin}/events/${eventId}`;
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    QRCode.toDataURL(shareUrl, { width: 240, margin: 1, errorCorrectionLevel: 'M' })
      .then((dataUrl) => {
        if (!cancelled) setQr(dataUrl);
      })
      .catch(() => {
        // Không tạo được QR: người dùng vẫn còn nút sao chép link
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, shareUrl]);

  const close = () => {
    const next = new URLSearchParams(params);
    next.delete('created');
    setParams(next, { replace: true });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.show(t('share.copied'), { type: 'success' });
    } catch {
      toast.show(t('share.copy_failed'), { type: 'error' });
    }
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={close}
      maxWidth="sm"
      ariaLabel={t('share.title')}
      title={
        <div className="flex flex-col items-center">
          <div
            aria-hidden="true"
            className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary-container text-primary shadow-sm"
          >
            <PartyPopper className="h-6 w-6" />
          </div>
          <span>{t('share.title')}</span>
        </div>
      }
      description={
        eventTitle ? t('share.description_named', { title: eventTitle }) : t('share.description')
      }
    >
      <div className="flex flex-col items-center gap-4 text-center">
        {qr ? (
          <div className="rounded-2xl border border-glass bg-white p-3 shadow-glass">
            <img
              src={qr}
              alt={t('share.qr_alt')}
              width={240}
              height={240}
              className="h-[240px] w-[240px]"
            />
          </div>
        ) : (
          <Skeleton label={t('share.qr_loading')} lines={4} className="h-[264px] w-[264px]" />
        )}
        <p className="w-full break-all rounded-xl border border-glass bg-bg-secondary p-3 text-sm text-text-secondary">
          {shareUrl}
        </p>
        <Button
          variant="secondary"
          className="w-full justify-center"
          onClick={copyLink}
          leftIcon={<Copy aria-hidden="true" className="h-4 w-4" />}
        >
          {t('share.copy_link')}
        </Button>
        <Button className="w-full justify-center" onClick={close}>
          {t('share.done')}
        </Button>
      </div>
    </Sheet>
  );
}
