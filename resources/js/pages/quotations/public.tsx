import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import { Letterhead } from '@/components/meridian/letterhead';
import { Button } from '@/components/ui/button';

type PublicQuote = {
    number: string;
    status: string;
    issue_date: string;
    valid_until: string;
    subject: string;
    notes: string | null;
    terms: string | null;
    decision_note: string | null;
    prepared_by: string | null;
    customer: {
        legal_name: string;
        brand_name: string;
        address_line: string | null;
        city: string | null;
        state: string | null;
        pin: string | null;
        gstin: string | null;
    } | null;
    lines: {
        description: string;
        standard: string | null;
        lab: string | null;
        qty: number;
        unit_price: number;
        tat_days: number;
    }[];
};

export default function PublicQuotation({
    token,
    quotation,
}: {
    token: string;
    quotation: PublicQuote;
}) {
    const [note, setNote] = useState('');
    const open = quotation.status === 'sent' || quotation.status === 'draft';

    function decide(decision: 'accepted' | 'declined') {
        router.post(`/q/${token}`, { decision, note });
    }

    return (
        <>
            <Head title={quotation.number} />
            <style>{`@media print { .no-print { display: none !important; } body { background: white; } }`}</style>
            <main className="min-h-screen bg-[#eef7fb] px-4 py-8 text-[#0d2538]">
                <div className="mx-auto max-w-3xl">
                    <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
                        <img
                            src="/brand/instacertify-logo.png"
                            alt="Instacertify"
                            className="h-9 w-auto"
                        />
                        <Button asChild variant="outline">
                            <a
                                href={`/q/${token}/pdf`}
                                target="_blank"
                                rel="noreferrer"
                            >
                                Print
                            </a>
                        </Button>
                    </div>
                    <Letterhead
                        number={quotation.number}
                        issueDate={quotation.issue_date}
                        validUntil={quotation.valid_until}
                        subject={quotation.subject}
                        notes={quotation.notes ?? ''}
                        terms={quotation.terms ?? ''}
                        customer={quotation.customer}
                        preparedBy={quotation.prepared_by ?? undefined}
                        lines={quotation.lines}
                    />
                    <section className="no-print mt-4 rounded-lg bg-white p-4 shadow-sm">
                        {quotation.status === 'accepted' ? (
                            <p className="text-sm font-medium text-[#225175]">
                                You accepted this quotation.
                            </p>
                        ) : null}
                        {quotation.status === 'declined' ? (
                            <p className="text-sm font-medium text-[#225175]">
                                You disapproved this quotation.
                                {quotation.decision_note
                                    ? ` ${quotation.decision_note}`
                                    : ''}
                            </p>
                        ) : null}
                        {open ? (
                            <div className="space-y-3">
                                <p className="text-sm">
                                    Accept this quotation, or disapprove it. You
                                    can add a short note.
                                </p>
                                <textarea
                                    className="min-h-20 w-full rounded-md border px-3 py-2 text-sm"
                                    value={note}
                                    placeholder="Optional note"
                                    onChange={(event) =>
                                        setNote(event.target.value)
                                    }
                                />
                                <div className="flex flex-wrap gap-2">
                                    <Button
                                        type="button"
                                        onClick={() => decide('accepted')}
                                    >
                                        Accept
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => decide('declined')}
                                    >
                                        Disapprove
                                    </Button>
                                </div>
                            </div>
                        ) : null}
                    </section>
                </div>
            </main>
        </>
    );
}
