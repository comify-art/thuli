import { describe, expect, it, vi } from 'vitest';
import type { Firestore } from 'firebase/firestore';
import { EventService } from '../eventService';
import type { EventRecord } from '../types';

const EVENTS: EventRecord[] = [
    {
        id: '2026-12-10-redmond',
        title: 'Session 01',
        date: '2026-12-10',
        status: 'completed',
        registrationOpen: false,
        recapBlogSlug: 'spacer-labs-dec-10-recap',
    },
    {
        id: '2027-01-07-redmond',
        title: 'Session 02',
        date: '2027-01-07',
        status: 'upcoming',
        registrationOpen: true,
    },
    {
        id: '2027-02-04-redmond',
        title: 'Session 03',
        date: '2027-02-04',
        status: 'upcoming',
        registrationOpen: true,
    },
    {
        id: '2027-03-04-redmond',
        title: 'Session 04 Draft',
        date: '2027-03-04',
        status: 'draft',
        registrationOpen: false,
    },
];

function createStubbedService(rows: EventRecord[]): EventService {
    const service = new EventService({} as Firestore, 'spacer_events');
    vi.spyOn(service, 'getAll').mockResolvedValue(rows);
    return service;
}

describe('EventService', () => {
    it('lists all events in reverse-chronological order', async () => {
        const service = createStubbedService([...EVENTS].reverse());
        const listed = await service.listEvents();
        expect(listed.map((e) => e.id)).toEqual([
            '2027-03-04-redmond',
            '2027-02-04-redmond',
            '2027-01-07-redmond',
            '2026-12-10-redmond',
        ]);
    });

    it('filters published events to upcoming and completed only', async () => {
        const service = createStubbedService(EVENTS);
        const published = await service.listPublishedEvents();
        expect(published.map((e) => e.id)).toEqual([
            '2027-02-04-redmond',
            '2027-01-07-redmond',
            '2026-12-10-redmond',
        ]);
    });

    it('resolves the earliest upcoming event on or after referenceDate', async () => {
        const service = createStubbedService(EVENTS);
        const next = await service.getNextUpcomingEvent('2026-12-15');
        expect(next?.id).toBe('2027-01-07-redmond');
    });

    it('returns null when no upcoming events exist', async () => {
        const service = createStubbedService([EVENTS[0], EVENTS[3]]);
        expect(await service.getNextUpcomingEvent('2026-12-15')).toBeNull();
    });
});
