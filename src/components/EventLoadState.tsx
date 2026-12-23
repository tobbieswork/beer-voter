import { useTranslation } from 'react-i18next';
import { Compass, WifiOff } from 'lucide-react';
import { EmptyState } from './ui';

interface EventNotFoundProps {
  onBack: () => void;
}

// Kèo không tồn tại (404): trang riêng, có đường về Lounge
export function EventNotFound({ onBack }: EventNotFoundProps) {
  const { t } = useTranslation();
  return (
    <section className="mx-auto w-full max-w-[520px] py-10">
      <EmptyState
        headingLevel={2}
        icon={<Compass />}
        title={t('event_detail.not_found_title')}
        description={t('event_detail.not_found_message')}
        actionLabel={t('event_detail.not_found_action')}
        onAction={onBack}
      />
    </section>
  );
}

interface EventLoadErrorProps {
  onRetry: () => void;
}

// Tải kèo thất bại (mạng, lỗi server): báo tại chỗ và cho thử lại
export function EventLoadError({ onRetry }: EventLoadErrorProps) {
  const { t } = useTranslation();
  return (
    <section role="alert" className="mx-auto w-full max-w-[520px] py-10">
      <EmptyState
        headingLevel={2}
        icon={<WifiOff />}
        title={t('event_detail.load_error_title')}
        description={t('event_detail.load_error_message')}
        actionLabel={t('ui.retry')}
        onAction={onRetry}
      />
    </section>
  );
}
