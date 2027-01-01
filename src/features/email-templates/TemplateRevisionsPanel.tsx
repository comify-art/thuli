import React from 'react';
import { History, RotateCcw } from 'lucide-react';
import type { EmailTemplateRevision } from './types';

export interface TemplateRevisionsPanelProps {
  revisions: EmailTemplateRevision[];
  busy: boolean;
  onRollback: (version: number) => void;
}

/**
 * Displays immutable revision snapshots for a template with 1-click restore.
 */
export const TemplateRevisionsPanel: React.FC<TemplateRevisionsPanelProps> = ({
  revisions,
  busy,
  onRollback,
}) => {
  if (revisions.length === 0) {
    return (
      <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 text-xs text-neutral-400 flex items-center gap-2">
        <History className="w-4 h-4 text-neutral-500" />
        <span>No saved revisions yet. Saving an override creates versioned snapshots here.</span>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-300">
        <History className="w-4 h-4 text-blue-400" />
        <span>Revision History ({revisions.length})</span>
      </div>

      <div className="space-y-2 max-h-60 overflow-y-auto">
        {revisions.map((rev) => (
          <div
            key={rev.version}
            className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/5 text-xs"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-white">v{rev.version}</span>
                <span className="px-1.5 py-0.5 rounded bg-white/5 text-[10px] uppercase text-neutral-400">
                  {rev.action}
                </span>
                <span className="text-neutral-400 truncate">{rev.updatedBy}</span>
              </div>
              <div className="text-[11px] text-neutral-500 mt-0.5">
                {rev.updatedAt ? new Date(rev.updatedAt).toLocaleString() : 'Unknown time'}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onRollback(rev.version)}
              disabled={busy}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-200 text-[11px] font-semibold transition-colors disabled:opacity-50 cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Restore</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
