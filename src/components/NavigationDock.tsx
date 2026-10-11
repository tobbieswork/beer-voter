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
    <nav className="bottom-nav-dock" aria-label="Quick Navigation">
      <button
        type="button"
        className={`bottom-nav-item ${activeTab === 'lounge' ? 'active' : ''}`}
        onClick={() => onTabChange('lounge')}
        aria-current={activeTab === 'lounge' ? 'page' : undefined}
      >
        <Beer className="w-4 h-4" />
        <span>{t('nav.lounge', 'Lounge')}</span>
      </button>

      <button
        type="button"
        className={`bottom-nav-item ${activeTab === 'my-events' ? 'active' : ''}`}
        onClick={() => onTabChange('my-events')}
        aria-current={activeTab === 'my-events' ? 'page' : undefined}
      >
        <BookmarkCheck className="w-4 h-4" />
        <span>{t('nav.my_events', 'Kèo Của Tôi')}</span>
      </button>

      {onCreateEventClick && (
        <button type="button" className="bottom-nav-item" onClick={onCreateEventClick}>
          <Plus className="w-4 h-4" />
          <span>{t('nav.new_party', 'Tạo Kèo')}</span>
        </button>
      )}
    </nav>
  );
}

export default NavigationDock;
