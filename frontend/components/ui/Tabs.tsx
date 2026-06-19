'use client';

import { useState } from 'react';
import clsx from 'clsx';
import type { ReactNode } from 'react';

interface Tab {
  key: string;
  label: string;
  content: ReactNode;
}

interface TabsProps {
  tabs: Tab[];
  defaultTab?: string;
  className?: string;
}

export function Tabs({ tabs, defaultTab, className }: TabsProps): JSX.Element {
  const [activeKey, setActiveKey] = useState(defaultTab ?? tabs[0]?.key ?? '');
  const activeTab = tabs.find((t) => t.key === activeKey);

  return (
    <div className={className}>
      <div role="tablist" className="flex border-b border-neutral-200">
        {tabs.map((tab) => {
          const isActive = tab.key === activeKey;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              id={`tab-${tab.key}`}
              aria-selected={isActive}
              aria-controls={`tabpanel-${tab.key}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveKey(tab.key)}
              className={clsx(
                'px-4 py-2.5 text-sm font-medium transition-colors duration-150',
                'focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:ring-inset',
                isActive
                  ? 'border-b-2 border-primary-600 text-primary-600'
                  : 'text-neutral-500 hover:text-neutral-700 hover:border-b-2 hover:border-neutral-300'
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {activeTab && (
        <div
          role="tabpanel"
          id={`tabpanel-${activeTab.key}`}
          aria-labelledby={`tab-${activeTab.key}`}
          className="pt-4"
        >
          {activeTab.content}
        </div>
      )}
    </div>
  );
}
