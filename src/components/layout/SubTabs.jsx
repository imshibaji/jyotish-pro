import React from 'react';
import { TABS } from '../../utils/constants';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';

export default function SubTabs() {
  const { activeMode, activeTab, setTab } = useApp();
  const { tabLabel } = useI18n();

  const visibleTabs = TABS.filter(([, , group]) => group === activeMode);

  // Hide redundant single-item sub-tab bar for Primary mode
  if (activeMode === 'primary' || visibleTabs.length <= 1) {
    return null;
  }

  return (
    <nav
      id="tabs"
      className="no-print no-scrollbar flex flex-nowrap gap-1 overflow-x-auto rounded-2xl border border-[#fff8e6]/80 bg-[#fbf5e6]/68 p-1 shadow-sm ring-1 ring-[#caa350]/40 backdrop-blur-xl sm:flex-wrap dark:border-amber-400/20 dark:bg-[#231a07]/68 dark:ring-amber-500/15"
    >
      {visibleTabs.map(([id, fallback]) => (
        <button
          key={id}
          type="button"
          data-tab={id}
          onClick={() => setTab(id)}
          className={`tab shrink-0 ${activeTab === id ? 'tab-active' : ''}`}
        >
          {tabLabel(id, fallback)}
        </button>
      ))}
    </nav>
  );
}
