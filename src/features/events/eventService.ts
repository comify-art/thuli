import { Firestore, orderBy } from 'firebase/firestore';
import { BaseAdminService } from '../../integrations/firebase/baseService';
import type { EventRecord } from './types';

function compareEventsDesc(a: EventRecord, b: EventRecord): number {
    return (b.date || '').localeCompare(a.date || '');
}

/**
 * Generic Firestore service for managing recurring events (`EventRecord`),
 * listing them in reverse-chronological order, and resolving the next upcoming event.
 */
export class EventService<T extends EventRecord = EventRecord> extends BaseAdminService<T> {
    constructor(db: Firestore, collectionName: string = 'events') {
        super(db, collectionName);
    }

    /**
     * Lists all events ordered reverse-chronologically by `date` (newest first).
     */
    async listEvents(): Promise<T[]> {
        const rows = await this.getAll([orderBy('date', 'desc')]);
        return [...rows].sort(compareEventsDesc);
    }

    /**
     * Lists public events (`upcoming` and `completed`) ordered reverse-chronologically.
     */
    async listPublishedEvents(): Promise<T[]> {
        const rows = await this.listEvents();
        return rows.filter((e) => e.status === 'upcoming' || e.status === 'completed');
    }

    /**
     * Returns the nearest upcoming event (`date >= referenceDate`, or earliest `upcoming`).
     */
    async getNextUpcomingEvent(referenceDate?: string): Promise<T | null> {
        const today = referenceDate ?? new Date().toISOString().slice(0, 10);
        const upcoming = (await this.listEvents())
            .filter((e) => e.status === 'upcoming')
            .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

        if (upcoming.length === 0) return null;
        return upcoming.find((e) => (e.date || '') >= today) ?? upcoming[0];
    }
}
