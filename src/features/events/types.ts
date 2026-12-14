export type EventStatus = 'draft' | 'upcoming' | 'completed' | 'archived';

export type AttendanceStatus = 'registered' | 'attended' | 'no_show' | 'cancelled';

export interface EventRecord {
    id: string;
    badge?: string;
    title: string;
    date: string;
    dateLabel?: string;
    timeLabel?: string;
    startTime?: string;
    durationMinutes?: number;
    timezone?: string;
    venue?: string;
    address?: string;
    mapsUrl?: string;
    notes?: string;
    status: EventStatus;
    registrationOpen: boolean;
    recapBlogSlug?: string | null;
    url?: string;
    organizerName?: string;
    organizerEmail?: string;
}

export interface EventRegistrationRecord {
    id: string;
    eventId: string;
    sessionDate?: string;
    name: string;
    email: string;
    stage?: string;
    idea?: string;
    profileUrl?: string;
    attendanceStatus?: AttendanceStatus;
    crmNotes?: string;
    tags?: string[];
}

export interface EmailRecipient {
    email: string;
    name?: string;
}

export type EmailRecipientMode = 'to' | 'cc' | 'bcc';

export interface AdminEmailSendPayload {
    fromName: string;
    fromEmail: string;
    toEmail: string;
    recipientMode: EmailRecipientMode;
    recipients: string[];
    subject: string;
    markdown: string;
    isTest: boolean;
    scheduledAt?: string;
}

export interface AdminEmailSendResult {
    ok?: boolean;
    scheduled?: boolean;
    recipientMode?: EmailRecipientMode;
    recipientCount?: number;
    error?: string;
}
