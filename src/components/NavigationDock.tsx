import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Beer, BookmarkCheck, Plus } from 'lucide-react';
import { Button } from './ui';

export type NavTab = 'lounge' | 'my-events';

export interface NavigationDockProps {
  activeTab: NavTab;
  // Tạo kèo cần kiểm tra danh tính trước khi sang /new nên là nút, không phải link
  onCreateEventClick?: () => void;
}

export function NavigationDock({ activeTab, onCreateEventClick }: NavigationDockProps) {
  const { t } = useTranslation();
  const itemBase =
    'inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[0.825rem] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-text max-[640px]:px-3.5 max-[640px]:text-[0.78rem] max-[400px]:px-2.5 max-[400px]:text-[0.74rem]';
  const itemClass = (tab: NavTab) =>
    `${itemBase} ${
      activeTab === tab
        ? 'bg-gold text-white shadow-gold'
        : 'text-text-secondary hover:bg-bg-card-hover hover:text-text-primary'
    }`;

  return (
    <nav
      className="fixed bottom-4 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-glass bg-bg-card/90 px-3 py-1.5 shadow-glass backdrop-blur-lg max-[640px]:bottom-[max(0.75rem,env(safe-area-inset-bottom))] max-[640px]:gap-1.5 max-[640px]:px-2.5 max-[400px]:gap-0.5 max-[400px]:px-1.5"
      aria-label={t('nav.aria')}
    >
      <Link
        to="/"
        className={itemClass('lounge')}
        aria-current={activeTab === 'lounge' ? 'page' : undefined}
      >
        <Beer aria-hidden="true" className="w-4 h-4 shrink-0" />
        <span>{t('nav.lounge', 'Lounge')}</span>
      </Link>

      <Link
        to="/mine"
        className={itemClass('my-events')}
        aria-current={activeTab === 'my-events' ? 'page' : undefined}
      >
        <BookmarkCheck aria-hidden="true" className="w-4 h-4 shrink-0" />
        <span>{t('nav.my_events', 'Kèo Của Tôi')}</span>
      </Link>

      {onCreateEventClick && (
        <Button
          variant="ghost"
          size="sm"
          className="min-h-11 whitespace-nowrap px-4 text-[0.825rem] font-semibold text-text-secondary max-[640px]:px-3.5 max-[400px]:px-2.5 max-[400px]:text-[0.74rem]"
          onClick={onCreateEventClick}
          leftIcon={<Plus aria-hidden="true" className="w-4 h-4 shrink-0" />}
        >
          {t('nav.new_party', 'Tạo Kèo')}
        </Button>
      )}
    </nav>
  );
}

export default NavigationDock;
