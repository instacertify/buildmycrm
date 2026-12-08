import { Head, Link, router, usePage } from '@inertiajs/react';
import { Check, Copy, FolderPlus, Printer, Share2 } from 'lucide-react';
import { useState } from 'react';
import {
    BoardGroup,
    StatusBattery,
    StatusCell,
} from '@/components/meridian/board-ui';
import { Metric, Page, Panel } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDate, inr, money, useCan } from '@/lib/crm';

type Row = {
    id: number;
    number: string;
    status: string;
    subject: string;
    service_name: string | null;
    timeline: string | null;
    issue_date: string | null;
    valid_until: string | null;
    total: string;
    customer_id: number;
    customer: string | null;
    project_id: number | null;
    project_code: string | null;
    owner: string | null;
    editable: boolean;
    share_url: string | null;
    decision_note: string | null;
    currency?: string;
};

export default function QuotationsIndex({ quotations }: { quotations: Row[] }) {
    const { catalog } = usePage().props;
    const can = useCan('finance');
    const canProjects = useCan('projects');
    const [view, setView] = useState<'groups' | 'table'>('groups');
    const [search, setSearch] = useState('');
    const [copiedId, setCopiedId] = useState<number | null>(null);

    const filtered = quotations.filter((quote) => {
        const needle = search.trim().toLowerCase();
        if (!needle) return true;
        return [
            quote.number,
            quote.subject,
            quote.customer ?? '',
            quote.service_name ?? '',
            quote.owner ?? '',
        ]
            .join(' ')
            .toLowerCase()
            .includes(needle);
    });

    const totalValue = filtered.reduce(
        (sum, quote) => sum + Number(quote.total || 0),
        0,
    );
    const acceptedValue = filtered
        .filter((quote) => quote.status === 'accepted')
        .reduce((sum, quote) => sum + Number(quote.total || 0), 0);
    const sharedCount = filtered.filter((quote) =>
        Boolean(quote.share_url),
    ).length;

    const editableStatuses: Record<string, string> = {
        draft: catalog.quote_statuses.draft ?? 'Draft',
        sent: catalog.quote_statuses.sent ?? 'Sent',
        expired: catalog.quote_statuses.expired ?? 'Expired',
    };

    function copyLink(quote: Row) {
        if (!quote.share_url) return;
        navigator.clipboard?.writeText(quote.share_url).catch(() => undefined);
        setCopiedId(quote.id);
        window.setTimeout(() => setCopiedId(null), 1800);
    }

    function renderRow(quote: Row) {
        return (
            <div
                key={quote.id}
                className="grid gap-3 border-b px-4 py-3 text-sm transition last:border-b-0 hover:bg-[#f7fbfd] lg:grid-cols-[130px_1fr_135px_125px_auto] lg:items-center"
            >
                <div>
                    <Link
                        href={`/finance/quotations/${quote.id}`}
                        className="font-mono text-xs font-semibold text-[#225175] hover:underline"
                    >
                        {quote.number}
                    </Link>
                    <p className="text-[11px] text-muted-foreground">
                        {formatDate(quote.issue_date)}
                    </p>
                </div>

                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <Link
                            href={`/finance/quotations/${quote.id}`}
                            className="font-medium hover:text-[#225175]"
                        >
                            {quote.subject}
                        </Link>
                        {quote.project_id && quote.project_code ? (
                            <Link
                                href={`/projects/${quote.project_id}`}
                                className="rounded bg-[#eaf2ff] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#2563c9] hover:underline"
                            >
                                {quote.project_code}
                            </Link>
                        ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground">
                        <Link
                            href={`/customers/${quote.customer_id}`}
                            className="font-medium text-foreground/80 hover:underline"
                        >
                            {quote.customer ?? '—'}
                        </Link>
                        {quote.owner ? ` · ${quote.owner}` : ''}
                        {quote.timeline ? ` · ${quote.timeline}` : ''}
                    </p>
                    {quote.status === 'revision' && quote.decision_note ? (
                        <p className="mt-1 text-xs text-[#8a6a00]">
                            Revision: {quote.decision_note}
                        </p>
                    ) : null}
                    {quote.share_url ? (
                        <div className="mt-1 flex items-center gap-2">
                            <span className="truncate text-[11px] text-[#225175]">
                                {quote.share_url}
                            </span>
                            <button
                                type="button"
                                onClick={() => copyLink(quote)}
                                className="inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium text-[#225175] hover:bg-[#eef7fb]"
                            >
                                {copiedId === quote.id ? (
                                    <>
                                        <Check className="size-3 text-[#00c875]" />
                                        Copied
                                    </>
                                ) : (
                                    <>
                                        <Copy className="size-3" />
                                        Copy
                                    </>
                                )}
                            </button>
                        </div>
                    ) : (
                        <p className="mt-1 text-[11px] text-muted-foreground">
                            Not shared yet
                        </p>
                    )}
                    {quote.decision_note ? (
                        <p className="mt-1 rounded bg-[#f4f7fa] px-2 py-1 text-xs text-foreground/80">
                            Customer note: {quote.decision_note}
                        </p>
                    ) : null}
                </div>

                <div className="font-mono text-sm font-semibold">
                    {money(quote.total, quote.currency)}
                    <span className="block font-sans text-[11px] font-normal text-muted-foreground">
                        Valid {formatDate(quote.valid_until)}
                    </span>
                </div>

                <div>
                    <StatusCell
                        value={quote.status}
                        options={
                            quote.editable
                                ? editableStatuses
                                : catalog.quote_statuses
                        }
                        disabled={!can.write || !quote.editable}
                        onChange={(next) =>
                            router.patch(
                                `/finance/quotations/${quote.id}/status`,
                                { status: next },
                                { preserveScroll: true },
                            )
                        }
                    />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <Button asChild size="sm" variant="outline">
                        <Link href={`/finance/quotations/${quote.id}`}>
                            {quote.editable ? 'Edit' : 'View'}
                        </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                        <a
                            href={`/finance/quotations/${quote.id}/pdf?inline=1`}
                            target="_blank"
                            rel="noreferrer"
                            className="gap-1"
                        >
                            <Printer className="size-3.5" />
                            Print
                        </a>
                    </Button>
                    {can.write && quote.editable ? (
                        <Button
                            type="button"
                            size="sm"
                            className="gap-1"
                            onClick={() =>
                                router.post(
                                    `/finance/quotations/${quote.id}/share`,
                                )
                            }
                        >
                            <Share2 className="size-3.5" />
                            {quote.share_url ? 'Share link' : 'Share'}
                        </Button>
                    ) : null}
                    {canProjects.write && !quote.project_id ? (
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="gap-1 text-[#225175]"
                            onClick={() =>
                                router.post(
                                    `/finance/quotations/${quote.id}/project`,
                                )
                            }
                        >
                            <FolderPlus className="size-3.5" />
                            Project
                        </Button>
                    ) : null}
                </div>
            </div>
        );
    }

    return (
        <>
            <Head title="Quotations" />
            <Page
                eyebrow="Company"
                title="Quotations"
                description="Share a link with the customer. They can accept the quotation or ask for a revision. It stays editable until they accept."
                actions={
                    <>
                        <div className="flex rounded-lg border bg-card p-0.5">
                            <Button
                                type="button"
                                size="sm"
                                variant={
                                    view === 'groups' ? 'default' : 'ghost'
                                }
                                onClick={() => setView('groups')}
                            >
                                Color board
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant={view === 'table' ? 'default' : 'ghost'}
                                onClick={() => setView('table')}
                            >
                                All rows
                            </Button>
                        </div>
                        {can.write ? (
                            <Button asChild>
                                <Link href="/finance/quotations/create">
                                    New quotation
                                </Link>
                            </Button>
                        ) : null}
                    </>
                }
            >
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Metric
                        label="Total quotations"
                        value={String(filtered.length)}
                        hint={`${sharedCount} shared with customers`}
                        accent="#225175"
                    />
                    <Metric
                        label="Quoted value"
                        value={inr(totalValue)}
                        hint="Across visible proposals"
                        accent="#579bfc"
                    />
                    <Metric
                        label="Accepted value"
                        value={inr(acceptedValue)}
                        hint="Ready for execution & billing"
                        accent="#00c875"
                    />
                    <Panel className="flex flex-col justify-between p-4">
                        <p className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                            Status mix
                        </p>
                        <div className="my-2">
                            <StatusBattery
                                values={filtered.map((q) => q.status)}
                                labels={catalog.quote_statuses}
                                className="h-3.5"
                            />
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Click any draft/sent status block to update
                        </p>
                    </Panel>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Filter by number, customer, subject or owner..."
                        aria-label="Filter quotations"
                        className="w-full max-w-sm bg-white"
                    />
                    <Link
                        href="/library"
                        className="text-xs font-medium text-[#225175] hover:underline"
                    >
                        Browse 53 quotation formats →
                    </Link>
                </div>

                {filtered.length === 0 ? (
                    <Panel className="p-8 text-center text-sm text-muted-foreground">
                        No quotations match your filter.
                    </Panel>
                ) : view === 'table' ? (
                    <Panel>{filtered.map(renderRow)}</Panel>
                ) : (
                    <div className="space-y-4">
                        {Object.entries(catalog.quote_statuses).map(
                            ([status, label]) => {
                                const rows = filtered.filter(
                                    (quote) => quote.status === status,
                                );
                                if (rows.length === 0) return null;
                                const groupSum = rows.reduce(
                                    (sum, row) => sum + Number(row.total || 0),
                                    0,
                                );
                                return (
                                    <BoardGroup
                                        key={status}
                                        title={label}
                                        statusKey={status}
                                        count={rows.length}
                                        summary={inr(groupSum)}
                                    >
                                        {rows.map(renderRow)}
                                    </BoardGroup>
                                );
                            },
                        )}
                    </div>
                )}
            </Page>
        </>
    );
}

QuotationsIndex.layout = {
    breadcrumbs: [{ title: 'Quotations', href: '/quotations' }],
};
