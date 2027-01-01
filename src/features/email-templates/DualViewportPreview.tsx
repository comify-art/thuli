import React, { useState } from 'react';
import { Monitor, Smartphone, FileText, Send, Loader2 } from 'lucide-react';
import type { EmailTemplatePreviewResult } from './types';

export interface DualViewportPreviewProps {
  preview: EmailTemplatePreviewResult | null;
  loading: boolean;
  testEmail: string;
  sendingTest: boolean;
  testPlaceholder?: string;
  onTestEmailChange: (val: string) => void;
  onSendTest: () => void;
}

/**
 * Renders live Desktop (600px), Mobile (375px), and Plain-Text previews
 * inside isolated iframes alongside a [TEST] email send bar.
 */
export const DualViewportPreview: React.FC<DualViewportPreviewProps> = ({
  preview,
  loading,
  testEmail,
  sendingTest,
  testPlaceholder = 'test@example.com',
  onTestEmailChange,
  onSendTest,
}) => {
  const [viewMode, setViewMode] = useState<'desktop' | 'mobile' | 'text'>('desktop');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10">
          {(
            [
              { id: 'desktop', label: 'Desktop (600px)', icon: Monitor },
              { id: 'mobile', label: 'Mobile (375px)', icon: Smartphone },
              { id: 'text', label: 'Plain Text', icon: FileText },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewMode(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                viewMode === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
          <input
            type="email"
            value={testEmail}
            onChange={(e) => onTestEmailChange(e.target.value)}
            placeholder={testPlaceholder}
            className="bg-[var(--surface-input)] border border-[var(--border-default)] rounded-xl text-sm text-white py-1.5 px-3 w-full sm:w-56 focus:outline-none"
          />
          <button
            type="button"
            onClick={onSendTest}
            disabled={sendingTest || !testEmail.includes('@')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
          >
            {sendingTest ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>Send [TEST]</span>
          </button>
        </div>
      </div>

      {preview && (
        <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-sm">
          <span className="text-neutral-400 font-semibold uppercase tracking-wider text-xs mr-2">
            Subject:
          </span>
          <span className="font-mono text-white">{preview.subject}</span>
        </div>
      )}

      {loading ? (
        <div className="py-20 flex items-center justify-center gap-2 text-neutral-400 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
          <span>Rendering preview...</span>
        </div>
      ) : !preview ? (
        <div className="py-16 text-center text-sm text-neutral-500">
          Click Refresh Preview to render this template.
        </div>
      ) : viewMode === 'text' ? (
        <pre className="p-4 rounded-2xl bg-black/40 border border-[var(--border-default)] text-sm text-neutral-200 whitespace-pre-wrap font-mono max-h-[680px] overflow-y-auto leading-relaxed">
          {preview.text}
        </pre>
      ) : viewMode === 'desktop' ? (
        <iframe
          title="Desktop Email Preview"
          srcDoc={preview.html}
          sandbox=""
          className="w-full h-[680px] rounded-2xl border border-[var(--border-default)] bg-[#f1f5f9]"
        />
      ) : (
        <div className="w-[375px] max-w-full mx-auto">
          <iframe
            title="Mobile Email Preview"
            srcDoc={preview.html}
            sandbox=""
            className="w-[375px] max-w-full h-[680px] rounded-2xl border border-[var(--border-default)] bg-[#f1f5f9]"
          />
        </div>
      )}
    </div>
  );
};
