import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Beer, BookmarkCheck, Plus } from 'lucide-react';

export type NavTab = 'lounge' | 'my-events';

export interface NavigationDockProps {
  activeTab: NavTab;
  // Tạo kèo cần kiểm tra danh tính trước khi sang /new nên là nút, không phải link
  onCreateEventClick?: () => void;
}

export function NavigationDock({ activeTab, onCreateEventClick }: NavigationDockProps) {
  const { t } = useTranslation();
  const itemClass = (tab: NavTab) =>
    `bottom-nav-item whitespace-nowrap ${activeTab === tab ? 'active' : ''}`;

  return (
    <nav className="bottom-nav-dock" aria-label={t('nav.aria')}>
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
        <button
          type="button"
          className="bottom-nav-item whitespace-nowrap"
          onClick={onCreateEventClick}
        >
          <Plus aria-hidden="true" className="w-4 h-4 shrink-0" />
          <span>{t('nav.new_party', 'Tạo Kèo')}</span>
        </button>
      )}
    </nav>
  );
}

export default NavigationDock;
