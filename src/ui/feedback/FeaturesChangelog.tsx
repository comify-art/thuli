import React, { useState } from 'react';
import { CheckCircle2, Clock } from 'lucide-react';

export interface ChangelogCompletedItem {
  date: string;
  category: string;
  what: string;
  adminOnly?: boolean;
}

export interface ChangelogPlannedItem {
  title: string;
  description: string;
  adminOnly?: boolean;
}

export interface ChangelogCategoryGroup {
  name: string;
  items: ChangelogPlannedItem[];
}

export interface FeaturesChangelogProps {
  title?: string;
  subtitle?: string;
  badgeText?: string;
  completedItems: ChangelogCompletedItem[];
  plannedGroups: ChangelogCategoryGroup[];
  isAdmin?: boolean;
  defaultTab?: 'completed' | 'future';
}

/**
 * Generic data-driven Features & Roadmap changelog component with Completed/Future tabs
 * and optional `adminOnly` item filtering.
 */
export const FeaturesChangelog: React.FC<FeaturesChangelogProps> = ({
  title = 'Features',
  subtitle = 'Track recently shipped platform capabilities alongside upcoming roadmap items.',
  badgeText = 'Roadmap',
  completedItems,
  plannedGroups,
  isAdmin = false,
  defaultTab = 'completed',
}) => {
  const [activeTab, setActiveTab] = useState<'completed' | 'future'>(defaultTab);

  const visibleCompleted = completedItems.filter((item) => isAdmin || !item.adminOnly);
  const visibleGroups = plannedGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => isAdmin || !item.adminOnly),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <div className="space-y-6 font-sans pb-12 max-w-4xl">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-bold text-white tracking-tight">{title}</h1>
          {badgeText && (
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
              {badgeText}
            </span>
          )}
        </div>
        {subtitle && <p className="text-sm text-neutral-400">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2 text-xs sm:text-sm">
        <button
          type="button"
          onClick={() => setActiveTab('completed')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
            activeTab === 'completed'
              ? 'bg-white/[0.08] text-white border border-white/20 shadow-sm'
              : 'text-neutral-400 hover:text-white hover:bg-white/[0.03] border border-transparent'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>Completed</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-xs font-semibold ${
              activeTab === 'completed' ? 'bg-white text-black' : 'bg-white/10 text-neutral-300'
            }`}
          >
            {visibleCompleted.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('future')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
            activeTab === 'future'
              ? 'bg-white/[0.08] text-white border border-white/20 shadow-sm'
              : 'text-neutral-400 hover:text-white hover:bg-white/[0.03] border border-transparent'
          }`}
        >
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          <span>Future</span>
        </button>
      </div>

      {activeTab === 'completed' ? (
        <div className="rounded-2xl bg-[var(--surface-panel)] border border-[var(--border-default)] overflow-hidden shadow-lg shadow-black/20">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.02]">
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-neutral-400 w-28">
                    Date
                  </th>
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-neutral-400 w-32">
                    Category
                  </th>
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    What
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-sm">
                {visibleCompleted.map((item, idx) => (
                  <tr key={idx} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs text-neutral-300 whitespace-nowrap">
                      {item.date}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-200 leading-relaxed">{item.what}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-6 pt-2">
          {visibleGroups.map((group, idx) => (
            <div key={idx} className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-400 border-b border-white/[0.08] pb-1.5">
                {group.name}
              </h2>
              <ul className="space-y-3.5 pl-1">
                {group.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="flex items-start gap-3">
                    <span className="mt-2 w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-white tracking-tight">
                          {item.title}
                        </span>
                        <span className="text-xs font-medium text-amber-400/80">(Planned)</span>
                      </div>
                      <p className="text-sm text-neutral-400 leading-relaxed">{item.description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FeaturesChangelog;
