import React, { useState, useEffect, useCallback } from 'react';
import {
  FileCode2,
  Save,
  RotateCcw,
  Eye,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Braces,
  History,
} from 'lucide-react';
import { Modal } from '../../ui/primitives/Modal';
import type {
  EmailTemplateCategory,
  EmailTemplateDraftInput,
  EmailTemplateItem,
  EmailTemplatePreviewResult,
  EmailTemplateRevision,
  TemplateEditorAdapter,
} from './types';
import { DualViewportPreview } from './DualViewportPreview';
import { TemplateRevisionsPanel } from './TemplateRevisionsPanel';

export interface TemplateEditorProps {
  adapter: TemplateEditorAdapter;
  title?: string;
  defaultTestEmail?: string;
  testPlaceholder?: string;
  titleMaxLength?: number;
  subtitleMaxLength?: number;
  footerMaxLength?: number;
}

/**
 * Turnkey, adapter-driven Email Template Editor with category filtering,
 * parameter guardrails, side-by-side Desktop/Mobile preview, [TEST] send, and revision rollback.
 */
export const TemplateEditor: React.FC<TemplateEditorProps> = ({
  adapter,
  title = 'Email Templates',
  defaultTestEmail = '',
  testPlaceholder = 'test@example.com',
  titleMaxLength = 40,
  subtitleMaxLength = 60,
  footerMaxLength = 80,
}) => {
  const [templates, setTemplates] = useState<EmailTemplateItem[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<'all' | EmailTemplateCategory>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [revisions, setRevisions] = useState<EmailTemplateRevision[]>([]);
  const [showParamsModal, setShowParamsModal] = useState(false);
  const [showRevisionsModal, setShowRevisionsModal] = useState(false);

  const [subjectTemplate, setSubjectTemplate] = useState('');
  const [bodyHtmlTemplate, setBodyHtmlTemplate] = useState('');
  const [textTemplate, setTextTemplate] = useState('');
  const [layoutTitle, setLayoutTitle] = useState('');
  const [layoutSubtitle, setLayoutSubtitle] = useState('');
  const [layoutCtaLabel, setLayoutCtaLabel] = useState('');
  const [layoutFooterNote, setLayoutFooterNote] = useState('');

  const [preview, setPreview] = useState<EmailTemplatePreviewResult | null>(null);
  const [testEmail, setTestEmail] = useState(defaultTestEmail);

  const [loadingList, setLoadingList] = useState(true);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const selectedTemplate = templates.find((t) => t.id === selectedId) || null;
  const categories: Array<'all' | EmailTemplateCategory> = [
    'all',
    ...Array.from(new Set(templates.map((t) => t.category))),
  ];

  const hydrateDraft = useCallback(
    (tpl: EmailTemplateItem) => {
      setSubjectTemplate(tpl.subjectTemplate);
      setBodyHtmlTemplate(tpl.bodyHtmlTemplate);
      setTextTemplate(tpl.textTemplate);
      setLayoutTitle((tpl.layout?.title || '').slice(0, titleMaxLength));
      setLayoutSubtitle((tpl.layout?.subtitle || '').slice(0, subtitleMaxLength));
      setLayoutCtaLabel(tpl.layout?.ctaLabel || '');
      setLayoutFooterNote((tpl.layout?.footerNote || '').slice(0, footerMaxLength));
    },
    [titleMaxLength, subtitleMaxLength, footerMaxLength]
  );

  const runPreview = useCallback(
    async (draft: EmailTemplateDraftInput) => {
      setLoadingPreview(true);
      try {
        const res = await adapter.previewTemplate(draft);
        setPreview(res);
      } catch (err) {
        console.warn('Template preview failed:', err);
      } finally {
        setLoadingPreview(false);
      }
    },
    [adapter]
  );

  const selectTemplate = useCallback(
    async (tpl: EmailTemplateItem) => {
      setSelectedId(tpl.id);
      setError(null);
      setStatusMessage(null);
      hydrateDraft(tpl);

      try {
        const data = await adapter.getTemplate(tpl.id);
        if (data.template) {
          hydrateDraft(data.template);
          setRevisions(data.revisions || []);
          await runPreview({
            templateId: data.template.id,
            subjectTemplate: data.template.subjectTemplate,
            textTemplate: data.template.textTemplate,
            bodyHtmlTemplate: data.template.bodyHtmlTemplate,
            layout: {
              title: data.template.layout?.title,
              subtitle: data.template.layout?.subtitle,
              ctaLabel: data.template.layout?.ctaLabel,
              footerNote: data.template.layout?.footerNote,
            },
          });
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load template details.');
      }
    },
    [adapter, hydrateDraft, runPreview]
  );

  useEffect(() => {
    let cancelled = false;
    adapter
      .listTemplates()
      .then((list) => {
        if (cancelled) return;
        setTemplates(list);
        if (list.length > 0) {
          void selectTemplate(list[0]);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load email templates.');
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingList(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [adapter, selectTemplate]);

  const currentDraftPayload = (): EmailTemplateDraftInput => ({
    templateId: selectedTemplate?.id || '',
    subjectTemplate,
    textTemplate,
    bodyHtmlTemplate,
    layout: {
      title: layoutTitle,
      subtitle: layoutSubtitle,
      ctaLabel: layoutCtaLabel || undefined,
      footerNote: layoutFooterNote,
    },
  });

  const handleSave = async () => {
    if (!selectedTemplate) return;
    setSaving(true);
    setError(null);
    setStatusMessage(null);
    try {
      const draft = currentDraftPayload();
      const data = await adapter.saveTemplate(draft);
      setTemplates((prev) => prev.map((t) => (t.id === data.template.id ? data.template : t)));
      setRevisions(data.revisions || []);
      setStatusMessage(`Saved override (v${data.template.version}).`);
      await runPreview(draft);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save template.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!selectedTemplate) return;
    setSaving(true);
    setError(null);
    setStatusMessage(null);
    try {
      const data = await adapter.resetTemplate(selectedTemplate.id);
      setTemplates((prev) => prev.map((t) => (t.id === data.template.id ? data.template : t)));
      hydrateDraft(data.template);
      setRevisions(data.revisions || []);
      setStatusMessage('Reset to bundled code default.');
      await runPreview({
        templateId: data.template.id,
        subjectTemplate: data.template.subjectTemplate,
        textTemplate: data.template.textTemplate,
        bodyHtmlTemplate: data.template.bodyHtmlTemplate,
        layout: data.template.layout,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to reset template.');
    } finally {
      setSaving(false);
    }
  };

  const handleRollback = async (targetVersion: number) => {
    if (!selectedTemplate) return;
    setSaving(true);
    setError(null);
    setStatusMessage(null);
    try {
      const data = await adapter.rollbackTemplate(selectedTemplate.id, targetVersion);
      setTemplates((prev) => prev.map((t) => (t.id === data.template.id ? data.template : t)));
      hydrateDraft(data.template);
      setRevisions(data.revisions || []);
      setStatusMessage(`Restored from v${targetVersion} as v${data.template.version}.`);
      await runPreview({
        templateId: data.template.id,
        subjectTemplate: data.template.subjectTemplate,
        textTemplate: data.template.textTemplate,
        bodyHtmlTemplate: data.template.bodyHtmlTemplate,
        layout: data.template.layout,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to rollback template.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    if (!selectedTemplate) return;
    setSendingTest(true);
    setError(null);
    setStatusMessage(null);
    try {
      const data = await adapter.sendTestEmail(currentDraftPayload(), testEmail);
      setStatusMessage(data.message || `Test email queued for ${testEmail}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send test email.');
    } finally {
      setSendingTest(false);
    }
  };

  const filteredTemplates =
    categoryFilter === 'all'
      ? templates
      : templates.filter((t) => t.category === categoryFilter);

  return (
    <div className="w-full space-y-5 text-left font-sans">
      <div className="p-4 rounded-2xl bg-[var(--surface-panel)] border border-[var(--border-default)] space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center">
              <FileCode2 className="w-4 h-4 text-blue-400" />
            </div>
            <h1 className="text-base font-bold text-white tracking-tight">{title}</h1>
          </div>

          {!loadingList && templates.length > 0 && (
            <>
              <div className="flex flex-wrap items-center gap-1 shrink-0">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-blue-600 text-white'
                        : 'bg-white/5 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <select
                value={selectedId || ''}
                onChange={(e) => {
                  const found = templates.find((t) => t.id === e.target.value);
                  if (found) void selectTemplate(found);
                }}
                className="bg-[var(--surface-input)] border border-[var(--border-default)] rounded-xl text-sm text-white py-1.5 px-3 flex-1 min-w-[240px]"
                aria-label="Select Email Template"
              >
                {filteredTemplates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id} className="bg-neutral-900 text-white">
                    {tpl.name} ({tpl.id}) —{' '}
                    {tpl.source === 'db' ? `DB Override v${tpl.version}` : 'Code Default'}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        {selectedTemplate && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg sm:text-xl font-bold text-blue-300">
                {selectedTemplate.name}
              </h2>
              <span className="text-xs font-mono text-neutral-400 bg-white/5 px-2 py-0.5 rounded">
                {selectedTemplate.id}
              </span>
            </div>
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold uppercase shrink-0 ${
                selectedTemplate.source === 'db'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-white/10 text-neutral-300 border border-white/10'
              }`}
            >
              {selectedTemplate.source === 'db'
                ? `DB v${selectedTemplate.version}`
                : 'Code Default'}
            </span>
          </div>
        )}

        {selectedTemplate && (
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setShowParamsModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-neutral-200 hover:bg-white/10 text-sm font-semibold cursor-pointer"
            >
              <Braces className="w-4 h-4 text-blue-400" />
              <span>Parameters ({selectedTemplate.allowedParams.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setShowRevisionsModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-neutral-200 hover:bg-white/10 text-sm font-semibold cursor-pointer"
            >
              <History className="w-4 h-4 text-blue-400" />
              <span>Revisions ({revisions.length})</span>
            </button>
            <button
              type="button"
              onClick={() => void runPreview(currentDraftPayload())}
              disabled={loadingPreview}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-neutral-200 hover:bg-white/10 text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>Refresh Preview</span>
            </button>
            {selectedTemplate.source === 'db' && (
              <button
                type="button"
                onClick={() => void handleReset()}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-neutral-200 hover:bg-white/10 text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset to Default</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving || preview?.valid === false}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50 cursor-pointer ml-auto"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Save Override</span>
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      )}
      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" />
          <span>{statusMessage}</span>
        </div>
      )}

      {loadingList ? (
        <div className="py-16 flex items-center justify-center gap-2 text-neutral-400 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
          <span>Loading templates...</span>
        </div>
      ) : (
        selectedTemplate && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
            <div className="p-5 rounded-2xl bg-[var(--surface-panel)] border border-[var(--border-default)] space-y-4">
              {selectedTemplate.description && (
                <p className="text-sm text-neutral-300 pb-3 border-b border-[var(--border-subtle)]">
                  {selectedTemplate.description}
                </p>
              )}

              {preview && !preview.valid && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-sm text-amber-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    Unknown parameters detected:{' '}
                    <code className="font-mono">{preview.unknownParams.join(', ')}</code>
                  </span>
                </div>
              )}

              <div className="space-y-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-sm font-medium text-neutral-200">Header Title</label>
                    <span className="text-xs text-neutral-400 font-mono">
                      {layoutTitle.length}/{titleMaxLength}
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={titleMaxLength}
                    value={layoutTitle}
                    onChange={(e) => setLayoutTitle(e.target.value)}
                    className="w-full bg-[var(--surface-input)] border border-[var(--border-default)] rounded-xl py-2 px-3 text-sm text-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-sm font-medium text-neutral-200">Header Subtitle</label>
                    <span className="text-xs text-neutral-400 font-mono">
                      {layoutSubtitle.length}/{subtitleMaxLength}
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={subtitleMaxLength}
                    value={layoutSubtitle}
                    onChange={(e) => setLayoutSubtitle(e.target.value)}
                    className="w-full bg-[var(--surface-input)] border border-[var(--border-default)] rounded-xl py-2 px-3 text-sm text-white"
                  />
                </div>

                {selectedTemplate.layout?.ctaUrlParam && (
                  <div>
                    <label className="block text-sm font-medium text-neutral-200 mb-1.5">
                      Primary CTA Label
                    </label>
                    <input
                      type="text"
                      value={layoutCtaLabel}
                      onChange={(e) => setLayoutCtaLabel(e.target.value)}
                      className="w-full bg-[var(--surface-input)] border border-[var(--border-default)] rounded-xl py-2 px-3 text-sm text-white"
                    />
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-sm font-medium text-neutral-200">Footer Note</label>
                    <span className="text-xs text-neutral-400 font-mono">
                      {layoutFooterNote.length}/{footerMaxLength}
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={footerMaxLength}
                    value={layoutFooterNote}
                    onChange={(e) => setLayoutFooterNote(e.target.value)}
                    className="w-full bg-[var(--surface-input)] border border-[var(--border-default)] rounded-xl py-2 px-3 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-200 mb-1.5">
                  Subject Template
                </label>
                <input
                  type="text"
                  value={subjectTemplate}
                  onChange={(e) => setSubjectTemplate(e.target.value)}
                  className="w-full bg-[var(--surface-input)] border border-[var(--border-default)] rounded-xl py-2 px-3 text-sm font-mono text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-200 mb-1.5">
                  Body HTML Template
                </label>
                <textarea
                  rows={10}
                  value={bodyHtmlTemplate}
                  onChange={(e) => setBodyHtmlTemplate(e.target.value)}
                  className="w-full bg-[var(--surface-input)] border border-[var(--border-default)] rounded-xl py-2 px-3 text-sm font-mono text-white resize-y leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-200 mb-1.5">
                  Plain-Text Template
                </label>
                <textarea
                  rows={6}
                  value={textTemplate}
                  onChange={(e) => setTextTemplate(e.target.value)}
                  className="w-full bg-[var(--surface-input)] border border-[var(--border-default)] rounded-xl py-2 px-3 text-sm font-mono text-white resize-y leading-relaxed"
                />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[var(--surface-panel)] border border-[var(--border-default)] xl:sticky xl:top-4">
              <DualViewportPreview
                preview={preview}
                loading={loadingPreview}
                testEmail={testEmail}
                sendingTest={sendingTest}
                testPlaceholder={testPlaceholder}
                onTestEmailChange={setTestEmail}
                onSendTest={() => void handleSendTest()}
              />
            </div>
          </div>
        )
      )}

      <Modal
        isOpen={Boolean(showRevisionsModal && selectedTemplate)}
        onClose={() => setShowRevisionsModal(false)}
        title={`Revision History — ${selectedTemplate?.name || ''}`}
        subtitle="Restore any previous saved override as a new version."
        icon={<History className="w-5 h-5 text-blue-400" />}
        size="lg"
      >
        <TemplateRevisionsPanel
          revisions={revisions}
          busy={saving}
          onRollback={(v) => {
            void handleRollback(v);
            setShowRevisionsModal(false);
          }}
        />
      </Modal>

      <Modal
        isOpen={Boolean(showParamsModal && selectedTemplate)}
        onClose={() => setShowParamsModal(false)}
        title="Allowed Template Parameters"
        subtitle="Click any variable to copy it. Standard variables are HTML-escaped automatically."
        icon={<Braces className="w-5 h-5 text-blue-400" />}
        size="lg"
      >
        <div className="flex flex-wrap gap-2 py-1">
          {(selectedTemplate?.allowedParams || []).map((param) => (
            <button
              key={param}
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(`{{${param}}}`);
                setStatusMessage(`Copied {{${param}}} to clipboard.`);
                setShowParamsModal(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-mono text-blue-300 cursor-pointer"
            >
              <span>{`{{${param}}}`}</span>
              <Copy className="w-3.5 h-3.5 opacity-60" />
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
};
