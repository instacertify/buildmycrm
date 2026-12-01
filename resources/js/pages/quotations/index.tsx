import { Head, Link, router, usePage } from '@inertiajs/react';
import { Page, Panel, StatusPill } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import { formatDate, inr, labelOf, useCan } from '@/lib/crm';

type Row = {
    id: number;
    number: string;
    status: string;
    subject: string;
    issue_date: string | null;
    total: string;
    customer: string | null;
    editable: boolean;
    share_url: string | null;
    decision_note: string | null;
};

export default function QuotationsIndex({ quotations }: { quotations: Row[] }) {
    const { catalog } = usePage().props;
    const can = useCan('finance');

    return (
        <>
            <Head title="Quotations" />
            <Page
                eyebrow="Company"
                title="Quotations"
                description="Shared quotations stay editable until the customer accepts or disapproves. Print a copy, or send the customer their link."
                actions={
                    can.write ? (
                        <Button asChild>
                            <Link href="/finance/quotations/create">
                                New quotation
                            </Link>
                        </Button>
                    ) : null
                }
            >
                <Panel>
                    {quotations.length === 0 ? (
                        <p className="p-6 text-sm text-muted-foreground">
                            No quotations yet.
                        </p>
                    ) : null}
                    {quotations.map((quote) => (
                        <div
                            key={quote.id}
                            className="grid gap-3 border-b px-4 py-3 text-sm last:border-b-0 lg:grid-cols-[140px_1fr_120px_auto] lg:items-center"
                        >
                            <div>
                                <p className="font-mono text-xs">
                                    {quote.number}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {formatDate(quote.issue_date)}
                                </p>
                            </div>
                            <div>
                                <p className="font-medium">{quote.subject}</p>
                                <p className="text-xs text-muted-foreground">
                                    {quote.customer ?? '—'} · {inr(quote.total)}
                                </p>
                                {quote.share_url ? (
                                    <p className="mt-1 truncate text-xs text-[#225175]">
                                        {quote.share_url}
                                    </p>
                                ) : (
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Not shared yet
                                    </p>
                                )}
                                {quote.decision_note ? (
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        {quote.decision_note}
                                    </p>
                                ) : null}
                            </div>
                            <StatusPill
                                value={quote.status}
                                label={labelOf(
                                    catalog.quote_statuses,
                                    quote.status,
                                )}
                            />
                            <div className="flex flex-wrap gap-2">
                                <Button asChild size="sm" variant="outline">
                                    <Link
                                        href={`/finance/quotations/${quote.id}`}
                                    >
                                        {quote.editable ? 'Edit' : 'View'}
                                    </Link>
                                </Button>
                                <Button asChild size="sm" variant="outline">
                                    <a
                                        href={`/finance/quotations/${quote.id}/pdf?inline=1`}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        Print
                                    </a>
                                </Button>
                                {can.write && quote.editable ? (
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={() =>
                                            router.post(
                                                `/finance/quotations/${quote.id}/share`,
                                            )
                                        }
                                    >
                                        {quote.share_url
                                            ? 'Share link'
                                            : 'Share'}
                                    </Button>
                                ) : null}
                            </div>
                        </div>
                    ))}
                </Panel>
            </Page>
        </>
    );
}

QuotationsIndex.layout = {
    breadcrumbs: [{ title: 'Quotations', href: '/quotations' }],
};
