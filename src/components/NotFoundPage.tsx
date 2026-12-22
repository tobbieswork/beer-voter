import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Compass } from 'lucide-react';
import { EmptyState } from './ui';

// Trang cho mọi đường dẫn không có thật
export default function NotFoundPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <section className="mx-auto w-full max-w-[520px] py-10">
      <EmptyState
        headingLevel={2}
        icon={<Compass />}
        title={t('not_found.title')}
        description={t('not_found.message')}
        actionLabel={t('not_found.action')}
        onAction={() => navigate('/')}
      />
    </section>
  );
}
