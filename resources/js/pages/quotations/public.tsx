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
    service_name?: string | null;
    certification_type?: string | null;
    services?: string[];
    timeline?: string | null;
    sections?: Record<string, string> | null;
    notes: string | null;
    terms: string | null;
    decision_note: string | null;
    currency?: string;
    exchange_rate?: string | number | null;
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
        destination?: string | null;
        category?: string | null;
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

    function decide(decision: 'accepted' | 'revision') {
        router.post(`/q/${token}`, { decision, note });
    }

    return (
        <>
            <Head title={quotation.number} />
            <style>{`@media print { .no-print { display: none !important; } body { background: white; } }`}</style>
            <main className="min-h-screen bg-white px-4 py-8 text-[#1b2430]">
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
                        certificationType={quotation.certification_type}
                        services={quotation.services ?? []}
                        timeline={quotation.timeline}
                        sections={quotation.sections}
                        notes={quotation.notes ?? ''}
                        terms={quotation.terms ?? ''}
                        customer={quotation.customer}
                        forCustomer
                        currency={quotation.currency ?? 'INR'}
                        exchangeRate={quotation.exchange_rate}
                        lines={quotation.lines}
                    />
                    <section className="no-print mt-4 rounded-xl border bg-white p-5 shadow-sm">
                        {quotation.status === 'accepted' ? (
                            <p className="inline-flex items-center gap-2 rounded-md bg-[#e3f9ef] px-3 py-2 text-sm font-semibold text-[#007a47]">
                                You accepted this quotation.
                            </p>
                        ) : null}
                        {quotation.status === 'declined' ? (
                            <p className="inline-flex items-center gap-2 rounded-md bg-[#fdecef] px-3 py-2 text-sm font-semibold text-[#b52239]">
                                You disapproved this quotation.
                                {quotation.decision_note
                                    ? ` ${quotation.decision_note}`
                                    : ''}
                            </p>
                        ) : null}
                        {quotation.status === 'revision' ? (
                            <p className="rounded-md bg-[#fff8d6] px-3 py-2 text-sm font-semibold text-[#8a6a00]">
                                You asked for a revision.
                                {quotation.decision_note
                                    ? ` ${quotation.decision_note}`
                                    : ''}{' '}
                                The desk will update this quotation and the same
                                link will show the new version.
                            </p>
                        ) : null}
                        {open ? (
                            <div className="space-y-3">
                                <p className="text-sm font-medium">
                                    Accept this quotation, or ask for a
                                    revision. A revision needs a short note so
                                    the desk knows what to change.
                                </p>
                                <label className="grid gap-1.5 text-sm font-medium">
                                    Revision note
                                    <span className="font-normal text-muted-foreground">
                                        Required only when you ask for a
                                        revision.
                                    </span>
                                    <textarea
                                        className="min-h-20 w-full rounded-md border border-[#e4e0d6] bg-white px-3 py-2 text-sm font-normal focus-visible:ring-2 focus-visible:ring-[#0c2340]/15 focus-visible:outline-none"
                                        value={note}
                                        placeholder="What should change?"
                                        onChange={(event) =>
                                            setNote(event.target.value)
                                        }
                                    />
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    <Button
                                        type="button"
                                        className="bg-[#00c875] text-white hover:bg-[#00ad65]"
                                        onClick={() => decide('accepted')}
                                    >
                                        Accept
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="border-[#ffcb00] text-[#8a6a00] hover:bg-[#fff8d6]"
                                        disabled={note.trim() === ''}
                                        onClick={() => decide('revision')}
                                    >
                                        Ask to revise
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
