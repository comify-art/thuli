export type EmailTemplateCategory = string;

export interface EmailTemplateLayout {
  title?: string;
  subtitle?: string;
  preheader?: string;
  ctaLabel?: string;
  ctaUrlParam?: string;
  rawUrlParam?: string;
  footerNote?: string;
}

export interface EmailTemplateItem {
  id: string;
  name: string;
  category: EmailTemplateCategory;
  description?: string;
  subjectTemplate: string;
  textTemplate: string;
  bodyHtmlTemplate: string;
  layout?: EmailTemplateLayout;
  allowedParams: string[];
  rawHtmlParams?: string[];
  sampleParams?: Record<string, string>;
  version: number;
  updatedAt?: string | null;
  updatedBy?: string | null;
  source: 'db' | 'default';
}

export interface EmailTemplateRevision {
  version: number;
  templateId: string;
  name: string;
  category: EmailTemplateCategory;
  subjectTemplate: string;
  textTemplate: string;
  bodyHtmlTemplate: string;
  layout?: EmailTemplateLayout;
  updatedAt: string | null;
  updatedBy: string;
  action: 'save' | 'reset' | 'rollback';
}

export interface EmailTemplatePreviewResult {
  subject: string;
  text: string;
  html: string;
  valid: boolean;
  unknownParams: string[];
}

export interface EmailTemplateDraftInput {
  templateId: string;
  subjectTemplate: string;
  textTemplate: string;
  bodyHtmlTemplate: string;
  layout?: {
    title?: string;
    subtitle?: string;
    ctaLabel?: string;
    footerNote?: string;
  };
}

export interface TemplateEditorAdapter {
  listTemplates: () => Promise<EmailTemplateItem[]>;
  getTemplate: (
    templateId: string
  ) => Promise<{ template: EmailTemplateItem; revisions: EmailTemplateRevision[] }>;
  previewTemplate: (draft: EmailTemplateDraftInput) => Promise<EmailTemplatePreviewResult>;
  saveTemplate: (
    draft: EmailTemplateDraftInput
  ) => Promise<{ template: EmailTemplateItem; revisions: EmailTemplateRevision[] }>;
  resetTemplate: (
    templateId: string
  ) => Promise<{ template: EmailTemplateItem; revisions: EmailTemplateRevision[] }>;
  rollbackTemplate: (
    templateId: string,
    targetVersion: number
  ) => Promise<{ template: EmailTemplateItem; revisions: EmailTemplateRevision[] }>;
  sendTestEmail: (
    draft: EmailTemplateDraftInput,
    testRecipient: string
  ) => Promise<{ message?: string }>;
}
