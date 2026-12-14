import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { RegistrantEmailDrawer } from '../RegistrantEmailDrawer';

describe('RegistrantEmailDrawer', () => {
    it('renders deduplicated recipient count and sends via custom onSend handler', async () => {
        const onSend = vi.fn().mockResolvedValue({ ok: true, recipientCount: 2 });
        const onClose = vi.fn();

        render(
            <RegistrantEmailDrawer
                isOpen
                onClose={onClose}
                recipients={[
                    { email: 'ada@example.com', name: 'Ada' },
                    { email: 'ada@example.com', name: 'Ada Dup' },
                    { email: 'grace@example.com', name: 'Grace' },
                ]}
                fromName="Zanavu Ventures"
                fromEmail="noreply@zanavu.com"
                onSend={onSend}
            />
        );

        expect(screen.getByText('2 registrants')).toBeInTheDocument();

        fireEvent.change(screen.getByLabelText(/Subject/i), {
            target: { value: 'Jan 7 Meet Reminder' },
        });
        fireEvent.change(screen.getByLabelText(/Body \(Markdown\)/i), {
            target: { value: 'See you on **Jan 7**!' },
        });
        fireEvent.click(screen.getByRole('button', { name: /Send Email/i }));

        await waitFor(() => {
            expect(onSend).toHaveBeenCalledWith(
                expect.objectContaining({
                    fromName: 'Zanavu Ventures',
                    fromEmail: 'noreply@zanavu.com',
                    toEmail: 'noreply@zanavu.com',
                    recipientMode: 'bcc',
                    recipients: ['ada@example.com', 'grace@example.com'],
                    subject: 'Jan 7 Meet Reminder',
                    markdown: 'See you on **Jan 7**!',
                    isTest: false,
                })
            );
        });

        expect(await screen.findByText(/Email sent to 2 registrant\(s\) via BCC\./i)).toBeInTheDocument();
    });
});
