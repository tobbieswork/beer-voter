import { useTranslation } from 'react-i18next';
import { Beer, BookmarkCheck, Plus } from 'lucide-react';

export type NavTab = 'lounge' | 'my-events';

export interface NavigationDockProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onCreateEventClick?: () => void;
}

export function NavigationDock({
  activeTab,
  onTabChange,
  onCreateEventClick,
}: NavigationDockProps) {
  const { t } = useTranslation();

  return (
    <nav className="bottom-nav-dock" aria-label={t('nav.aria')}>
      <button
        type="button"
        className={`bottom-nav-item whitespace-nowrap ${activeTab === 'lounge' ? 'active' : ''}`}
        onClick={() => onTabChange('lounge')}
        aria-current={activeTab === 'lounge' ? 'page' : undefined}
      >
        <Beer aria-hidden="true" className="w-4 h-4 shrink-0" />
        <span>{t('nav.lounge', 'Lounge')}</span>
      </button>

      <button
        type="button"
        className={`bottom-nav-item whitespace-nowrap ${activeTab === 'my-events' ? 'active' : ''}`}
        onClick={() => onTabChange('my-events')}
        aria-current={activeTab === 'my-events' ? 'page' : undefined}
      >
        <BookmarkCheck aria-hidden="true" className="w-4 h-4 shrink-0" />
        <span>{t('nav.my_events', 'Kèo Của Tôi')}</span>
      </button>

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
