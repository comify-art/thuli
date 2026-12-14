import React, { useMemo, useState } from 'react';
import { CalendarClock, Eye, Mail, Pencil, Send } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
    Alert,
    Checkbox,
    Drawer,
    FormField,
    StatusBadge,
    Textarea,
    TextInput,
} from '../../ui/primitives';
import type {
    AdminEmailSendPayload,
    AdminEmailSendResult,
    EmailRecipient,
    EmailRecipientMode,
} from './types';

export interface RegistrantEmailDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    recipients: EmailRecipient[];
    fromName: string;
    fromEmail: string;
    toEmail?: string;
    endpoint?: string;
    getAuthToken?: () => Promise<string>;
    onSend?: (payload: AdminEmailSendPayload) => Promise<AdminEmailSendResult>;
    testEmailTarget?: string;
    title?: string;
    subtitle?: string;
    subjectPlaceholder?: string;
    bodyPlaceholder?: string;
}

function getDefaultLocalDateTime(): string {
    const d = new Date(Date.now() + 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Slide-over Markdown email composer for sending or scheduling bulk emails to event registrants.
 */
export const RegistrantEmailDrawer: React.FC<RegistrantEmailDrawerProps> = ({
    isOpen,
    onClose,
    recipients,
    fromName,
    fromEmail,
    toEmail,
    endpoint = '/api/admin-email',
    getAuthToken,
    onSend,
    testEmailTarget,
    title = 'Email Registrants',
    subtitle = 'Compose in Markdown. Formatted as HTML + plain text on send.',
    subjectPlaceholder = 'Event update & details',
    bodyPlaceholder = 'Hi everyone,\n\nLooking forward to seeing you!',
}) => {
    const [subject, setSubject] = useState('');
    const [markdownBody, setMarkdownBody] = useState('');
    const [recipientMode, setRecipientMode] = useState<EmailRecipientMode>('bcc');
    const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write');
    const [scheduleEnabled, setScheduleEnabled] = useState(false);
    const [scheduledLocalTime, setScheduledLocalTime] = useState(getDefaultLocalDateTime);
    const [sendingMode, setSendingMode] = useState<'test' | 'send' | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);

    const resolvedToEmail = toEmail || fromEmail;
    const recipientEmails = useMemo(
        () => Array.from(new Set(recipients.map((r) => r.email.trim()).filter(Boolean))),
        [recipients]
    );

    const handleSend = async (isTest: boolean) => {
        if (!subject.trim() || !markdownBody.trim()) {
            setError('Please enter both a subject and an email body.');
            return;
        }
        if (!isTest && recipientEmails.length === 0) {
            setError('No registrant email addresses selected.');
            return;
        }
        if (!onSend && !getAuthToken) {
            setError('You must be signed in as an admin to send emails.');
            return;
        }

        let scheduledAtIso: string | undefined;
        if (!isTest && scheduleEnabled) {
            const parsed = new Date(scheduledLocalTime);
            if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now() + 60_000) {
                setError('Please choose a scheduled time at least 1 minute in the future.');
                return;
            }
            scheduledAtIso = parsed.toISOString();
        }

        setSendingMode(isTest ? 'test' : 'send');
        setError(null);
        setStatusMessage(null);

        const payload: AdminEmailSendPayload = {
            fromName,
            fromEmail,
            toEmail: resolvedToEmail,
            recipientMode,
            recipients: isTest ? [] : recipientEmails,
            subject: subject.trim(),
            markdown: markdownBody.trim(),
            isTest,
            ...(scheduledAtIso ? { scheduledAt: scheduledAtIso } : {}),
        };

        try {
            let result: AdminEmailSendResult;
            if (onSend) {
                result = await onSend(payload);
            } else {
                const idToken = await getAuthToken!();
                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${idToken}`,
                    },
                    body: JSON.stringify(payload),
                });
                result = (await response.json().catch(() => ({}))) as AdminEmailSendResult;
                if (!response.ok || !result.ok) {
                    throw new Error(result.error || 'Failed to send email.');
                }
            }

            if (result.ok === false) {
                throw new Error(result.error || 'Failed to send email.');
            }

            const modeLabel = recipientMode.toUpperCase();
            if (isTest) {
                setStatusMessage(`Test email sent to ${testEmailTarget || resolvedToEmail}.`);
            } else if (result.scheduled) {
                setStatusMessage(
                    `Email scheduled for ${new Date(scheduledLocalTime).toLocaleString()} (${recipientEmails.length} in ${modeLabel}).`
                );
            } else {
                setStatusMessage(`Email sent to ${recipientEmails.length} registrant(s) via ${modeLabel}.`);
            }
        } catch (err) {
            setError((err as Error).message || 'Failed to send email.');
        } finally {
            setSendingMode(null);
        }
    };

    const busy = sendingMode !== null;

    return (
        <Drawer
            isOpen={isOpen}
            onClose={() => !busy && onClose()}
            title={title}
            subtitle={subtitle}
            icon={<Mail className="w-5 h-5 text-brand-400" />}
            position="right"
            size="lg"
            footer={
                <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                    <button
                        type="button"
                        onClick={() => void handleSend(true)}
                        disabled={busy || !subject.trim() || !markdownBody.trim()}
                        className="btn-secondary !text-xs"
                    >
                        <Send className="w-3.5 h-3.5" />
                        {sendingMode === 'test' ? 'Sending test...' : 'Send Test to Myself'}
                    </button>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={busy}
                            className="btn-secondary"
                        >
                            Close
                        </button>
                        <button
                            type="button"
                            onClick={() => void handleSend(false)}
                            disabled={
                                busy ||
                                !subject.trim() ||
                                !markdownBody.trim() ||
                                recipientEmails.length === 0
                            }
                            className="btn-primary"
                        >
                            {scheduleEnabled ? (
                                <CalendarClock className="w-4 h-4" />
                            ) : (
                                <Send className="w-4 h-4" />
                            )}
                            {sendingMode === 'send'
                                ? scheduleEnabled
                                    ? 'Scheduling...'
                                    : 'Sending...'
                                : scheduleEnabled
                                    ? 'Schedule Email'
                                    : 'Send Email'}
                        </button>
                    </div>
                </div>
            }
        >
            <div className="space-y-4">
                {error && (
                    <Alert variant="error" title="Email error">
                        {error}
                    </Alert>
                )}
                {statusMessage && (
                    <Alert variant="success" title="Success">
                        {statusMessage}
                    </Alert>
                )}

                <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-neutral-400">From:</span>
                        <span className="text-neutral-200 font-medium">
                            {fromName} &lt;{fromEmail}&gt;
                        </span>
                    </div>
                    {recipientMode !== 'to' && (
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-neutral-400">To:</span>
                            <span className="text-neutral-200 font-medium">
                                {resolvedToEmail}
                            </span>
                        </div>
                    )}
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span className="text-neutral-400">Send registrants as:</span>
                        <div className="inline-flex rounded-md border border-white/10 overflow-hidden text-xs">
                            {(['to', 'cc', 'bcc'] as const).map((mode) => (
                                <button
                                    key={mode}
                                    type="button"
                                    onClick={() => setRecipientMode(mode)}
                                    className={`px-2.5 py-1 uppercase transition cursor-pointer ${
                                        recipientMode === mode
                                            ? 'bg-blue-600 text-white font-semibold'
                                            : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/[0.06]'
                                    }`}
                                >
                                    {mode}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                        <span className="text-neutral-400 shrink-0 uppercase">{recipientMode}:</span>
                        <div className="text-right space-y-1">
                            <StatusBadge
                                variant="blue"
                                label={`${recipientEmails.length} registrant${recipientEmails.length === 1 ? '' : 's'}`}
                                size="sm"
                            />
                            {recipientEmails.length > 0 && (
                                <p className="text-[11px] text-neutral-400 max-h-16 overflow-y-auto break-words">
                                    {recipientEmails.join(', ')}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                <FormField label="Subject" htmlFor="email-registrants-subject" required>
                    <TextInput
                        id="email-registrants-subject"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder={subjectPlaceholder}
                        required
                    />
                </FormField>

                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <label
                            htmlFor="email-registrants-body"
                            className="text-sm font-medium text-neutral-200"
                        >
                            Body (Markdown) <span className="text-red-400">*</span>
                        </label>
                        <div className="inline-flex rounded-md border border-white/10 overflow-hidden text-xs">
                            <button
                                type="button"
                                onClick={() => setActiveTab('write')}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 transition cursor-pointer ${
                                    activeTab === 'write'
                                        ? 'bg-white/10 text-white'
                                        : 'text-neutral-400 hover:text-neutral-200'
                                }`}
                            >
                                <Pencil className="w-3 h-3" />
                                Write
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('preview')}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 transition cursor-pointer ${
                                    activeTab === 'preview'
                                        ? 'bg-white/10 text-white'
                                        : 'text-neutral-400 hover:text-neutral-200'
                                }`}
                            >
                                <Eye className="w-3 h-3" />
                                Preview
                            </button>
                        </div>
                    </div>

                    {activeTab === 'write' ? (
                        <Textarea
                            id="email-registrants-body"
                            rows={10}
                            value={markdownBody}
                            onChange={(e) => setMarkdownBody(e.target.value)}
                            placeholder={bodyPlaceholder}
                            required
                        />
                    ) : (
                        <div className="min-h-[240px] max-h-[340px] overflow-y-auto rounded-lg border border-white/10 bg-white/[0.03] p-4 prose prose-invert prose-sm max-w-none">
                            {markdownBody.trim() ? (
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                    {markdownBody}
                                </ReactMarkdown>
                            ) : (
                                <p className="text-neutral-500 italic">Nothing to preview yet.</p>
                            )}
                        </div>
                    )}
                </div>

                <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3 space-y-3">
                    <Checkbox
                        label="Schedule email for later"
                        checked={scheduleEnabled}
                        onChange={(e) => setScheduleEnabled(e.target.checked)}
                    />
                    {scheduleEnabled && (
                        <FormField label="Send date & time (local)" htmlFor="email-registrants-schedule">
                            <TextInput
                                id="email-registrants-schedule"
                                type="datetime-local"
                                value={scheduledLocalTime}
                                onChange={(e) => setScheduledLocalTime(e.target.value)}
                            />
                        </FormField>
                    )}
                </div>
            </div>
        </Drawer>
    );
};
