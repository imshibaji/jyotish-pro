import React from 'react';
import { TABS } from '../../utils/constants';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';

export default function SubTabs() {
  const { activeMode, activeTab, setTab } = useApp();
  const { tabLabel } = useI18n();

  const visibleTabs = TABS.filter(([, , group]) => group === activeMode);

  return (
    <nav
      id="tabs"
      className="no-print flex flex-wrap gap-1 rounded-2xl border border-stone-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900"
    >
      {visibleTabs.map(([id, fallback]) => (
        <button
          key={id}
          type="button"
          data-tab={id}
          onClick={() => setTab(id)}
          className={`tab ${activeTab === id ? 'tab-active' : ''}`}
        >
          {tabLabel(id, fallback)}
        </button>
      ))}
    </nav>
  );
}
