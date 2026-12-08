import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { type ColumnDef } from '@tanstack/react-table';
import { FilePlus2, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
    BoardGroup,
    MonthGrid,
    StatusBattery,
    StatusCell,
    statusColor,
} from '@/components/meridian/board-ui';
import { DataTable } from '@/components/meridian/data-table';
import {
    CaptureBlock,
    Field,
    Metric,
    Page,
    Panel,
    Segmented,
} from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { controlClass, formatDate, inr, labelOf, useCan } from '@/lib/crm';
import type { Person } from '@/types/crm';

type Lead = {
    id: number;
    company: string;
    contact_name: string;
    email: string | null;
    phone: string | null;
    source: string;
    stage: string;
    estimated_value: string;
    owner_id: number;
    customer_id: number | null;
    next_follow_up: string | null;
    city: string | null;
    country?: string | null;
    product_interest: string | null;
    request_category: string | null;
    project_type: string | null;
    whatsapp: string | null;
    source_detail: string | null;
    notes: string | null;
    lost_reason: string | null;
    owner?: { name: string } | null;
    customer?: { id: number; brand_name: string } | null;
};

const schema = z.object({
    company: z.string().trim().min(1, 'Company name is required'),
    contact_name: z.string().trim().min(1, 'Name is required'),
    email: z.union([z.literal(''), z.string().email()]),
    phone: z.string().optional(),
    source: z.string().min(1, 'Choose a lead source'),
    stage: z.string().min(1),
    estimated_value: z.coerce.number().min(0),
    owner_id: z.coerce.number().int().positive(),
    next_follow_up: z.string().optional(),
    city: z.string().optional(),
    country: z.string().optional(),
    product_interest: z.string().optional(),
    request_category: z.string().optional(),
    project_type: z.string().optional(),
    whatsapp: z.string().optional(),
    notes: z.string().optional(),
});

function ListedChoice({
    label,
    kind,
    value,
    options,
    required = false,
    allowEmpty = false,
    emptyLabel = 'Select',
    error,
    onChange,
}: {
    label: string;
    kind: 'source' | 'city' | 'country' | 'service';
    value: string;
    options: { value: string; label: string }[];
    required?: boolean;
    allowEmpty?: boolean;
    emptyLabel?: string;
    error?: string;
    onChange: (value: string) => void;
}) {
    const [adding, setAdding] = useState(false);
    const [draft, setDraft] = useState('');

    function save() {
        const name = draft.trim();

        if (name === '') {
            return;
        }

        router.post(
            '/leads/options',
            { kind, name },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    onChange(name);
                    setDraft('');
                    setAdding(false);
                },
            },
        );
    }

    return (
        <Field label={label} error={error}>
            <select
                className={controlClass}
                required={required}
                value={value}
                onChange={(event) => onChange(event.target.value)}
            >
                {allowEmpty ? <option value="">{emptyLabel}</option> : null}
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
            {adding ? (
                <div className="mt-2 flex gap-2">
                    <Input
                        value={draft}
                        placeholder={`Add ${label.toLowerCase()}`}
                        onChange={(event) => setDraft(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                                event.preventDefault();
                                save();
                            }
                        }}
                    />
                    <Button type="button" variant="outline" onClick={save}>
                        Add
                    </Button>
                </div>
            ) : (
                <button
                    type="button"
                    className="mt-1 w-fit text-left text-xs font-medium text-[#0c2340] underline"
                    onClick={() => setAdding(true)}
                >
                    Add if it is missing
                </button>
            )}
        </Field>
    );
}

function todayKey(): string {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return `${now.getFullYear()}-${month}-${day}`;
}

function isOverdue(value: string | null): boolean {
    if (!value) return false;

    return value.slice(0, 10) < todayKey();
}

function isDue(value: string | null): boolean {
    if (!value) return false;

    return value.slice(0, 10) <= todayKey();
}

export default function LeadsIndex({
    leads,
    people,
    lists,
}: {
    leads: Lead[];
    people: Person[];
    lists: {
        sources: { value: string; label: string }[];
        cities: string[];
        countries: string[];
        services: string[];
    };
}) {
    const { catalog, auth } = usePage().props;
    const can = useCan('leads');
    const canFinance = useCan('finance');
    const params =
        typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search)
            : new URLSearchParams();

    const [open, setOpen] = useState(params.get('new') === '1');
    const [mode, setMode] = useState<
        'board' | 'groups' | 'table' | 'calendar' | 'library'
    >('board');
    const [filter, setFilter] = useState<
        'open' | 'due' | 'mine' | 'won' | 'lost' | 'website' | 'all'
    >(params.get('stage') ? 'all' : 'open');
    const [stageFilter, setStageFilter] = useState<string>(
        params.get('stage') ?? 'all',
    );
    const [search, setSearch] = useState('');
    const [dragId, setDragId] = useState<number | null>(null);

    const form = useForm<
        z.input<typeof schema>,
        unknown,
        z.output<typeof schema>
    >({
        resolver: zodResolver(schema),
        defaultValues: {
            company: '',
            contact_name: '',
            email: '',
            phone: '',
            source: 'inbound',
            stage: 'new',
            estimated_value: 0,
            owner_id: auth.user?.id ?? people[0]?.id ?? 1,
            next_follow_up: '',
            city: '',
            country: 'India',
            product_interest: '',
            request_category: '',
            project_type: '',
            whatsapp: '',
            notes: '',
        },
    });

    const filtered = useMemo(() => {
        const needle = search.trim().toLowerCase();
        return leads.filter((lead) => {
            const openLead = !['won', 'lost'].includes(lead.stage);
            if (filter === 'open' && !openLead) {
                return false;
            }
            if (filter === 'mine' && lead.owner_id !== auth.user?.id) {
                return false;
            }
            if (filter === 'due' && !(openLead && isDue(lead.next_follow_up))) {
                return false;
            }
            if (filter === 'won' && lead.stage !== 'won') {
                return false;
            }
            if (filter === 'lost' && lead.stage !== 'lost') {
                return false;
            }
            if (filter === 'website' && lead.source !== 'website') {
                return false;
            }
            if (stageFilter !== 'all' && lead.stage !== stageFilter) {
                return false;
            }
            if (!needle) return true;
            return [
                lead.company,
                lead.contact_name,
                lead.city ?? '',
                lead.product_interest ?? '',
                lead.project_type ?? '',
                lead.request_category ?? '',
                lead.owner?.name ?? '',
            ]
                .join(' ')
                .toLowerCase()
                .includes(needle);
        });
    }, [leads, filter, stageFilter, search, auth.user?.id]);

    const openPipeline = filtered
        .filter((lead) => !['won', 'lost'].includes(lead.stage))
        .reduce((sum, lead) => sum + Number(lead.estimated_value || 0), 0);
    const wonValue = filtered
        .filter((lead) => lead.stage === 'won')
        .reduce((sum, lead) => sum + Number(lead.estimated_value || 0), 0);
    const dueCount = leads.filter(
        (lead) =>
            !['won', 'lost'].includes(lead.stage) && isDue(lead.next_follow_up),
    ).length;
    const libraries = useMemo(() => {
        const groups = new Map<string, Lead[]>();
        filtered.forEach((lead) => {
            const name =
                (
                    lead.project_type ||
                    lead.product_interest ||
                    lead.request_category ||
                    'General enquiry'
                ).trim() || 'General enquiry';
            groups.set(name, [...(groups.get(name) ?? []), lead]);
        });

        return [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
    }, [filtered]);

    function exportCsv() {
        const header = [
            'Company',
            'Contact',
            'Email',
            'Phone',
            'WhatsApp',
            'Needs',
            'Service',
            'Stage',
            'Value',
            'Owner',
            'Follow-up',
            'Source',
        ];
        const lines = filtered.map((lead) => [
            lead.company,
            lead.contact_name,
            lead.email ?? '',
            lead.phone ?? '',
            lead.whatsapp ?? '',
            lead.request_category ?? '',
            lead.project_type || lead.product_interest || '',
            labelOf(catalog.lead_stages, lead.stage),
            lead.estimated_value,
            lead.owner?.name ?? '',
            lead.next_follow_up?.slice(0, 10) ?? '',
            labelOf(catalog.lead_sources, lead.source),
        ]);
        const csv = [header, ...lines]
            .map((row) =>
                row
                    .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
                    .join(','),
            )
            .join('\n');
        const url = URL.createObjectURL(
            new Blob([csv], { type: 'text/csv;charset=utf-8' }),
        );
        const link = document.createElement('a');
        link.href = url;
        link.download = 'instacertify-leads.csv';
        link.click();
        URL.revokeObjectURL(url);
    }

    function move(lead: Lead, stage: string) {
        router.patch(
            `/leads/${lead.id}`,
            {
                company: lead.company,
                contact_name: lead.contact_name,
                email: lead.email ?? '',
                phone: lead.phone,
                source: lead.source,
                stage,
                owner_id: lead.owner_id,
                estimated_value: Number(lead.estimated_value),
                next_follow_up: lead.next_follow_up?.slice(0, 10) ?? null,
                city: lead.city,
                product_interest: lead.product_interest,
                notes: lead.notes,
                lost_reason: lead.lost_reason,
            },
            { preserveScroll: true },
        );
    }

    const columns = useMemo<ColumnDef<Lead, unknown>[]>(
        () => [
            {
                accessorKey: 'company',
                header: 'Company',
                cell: ({ row }) => (
                    <div>
                        <Link
                            href={`/leads/${row.original.id}`}
                            className="font-medium text-[#225175] hover:underline"
                        >
                            {row.original.company}
                        </Link>
                        {row.original.product_interest ? (
                            <p className="line-clamp-1 text-xs text-muted-foreground">
                                {row.original.product_interest}
                            </p>
                        ) : null}
                    </div>
                ),
            },
            { accessorKey: 'contact_name', header: 'Contact' },
            {
                accessorKey: 'stage',
                header: 'Stage',
                cell: ({ row }) => (
                    <StatusCell
                        value={row.original.stage}
                        options={catalog.lead_stages}
                        disabled={!can.write}
                        onChange={(stage) => move(row.original, stage)}
                    />
                ),
            },
            {
                accessorKey: 'estimated_value',
                header: 'Value',
                cell: ({ row }) => (
                    <span className="font-mono font-medium">
                        {inr(row.original.estimated_value)}
                    </span>
                ),
            },
            {
                id: 'owner',
                header: 'Owner',
                accessorFn: (row) => row.owner?.name ?? '',
            },
            {
                accessorKey: 'next_follow_up',
                header: 'Follow-up',
                cell: ({ row }) => (
                    <span
                        className={
                            isOverdue(row.original.next_follow_up)
                                ? 'font-medium text-[#e2445c]'
                                : ''
                        }
                    >
                        {formatDate(row.original.next_follow_up)}
                    </span>
                ),
            },
            {
                accessorKey: 'source',
                header: 'Source',
                cell: ({ row }) =>
                    labelOf(catalog.lead_sources, row.original.source),
            },
        ],
        [catalog, can.write],
    );

    return (
        <>
            <Head title="Leads" />
            <Page
                eyebrow="Lead desk"
                title="Lead pipeline"
                description="Work the open book, the follow-up calendar, and the service library. Move a deal from the kanban or open a quotation from the lead."
                actions={
                    <>
                        <Segmented
                            label="Lead views"
                            value={mode}
                            onChange={setMode}
                            options={[
                                ['board', 'Kanban'],
                                ['calendar', 'Calendar'],
                                ['library', 'Library'],
                                ['groups', 'Color board'],
                                ['table', 'Table'],
                            ]}
                        />
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={exportCsv}
                        >
                            Export
                        </Button>
                        {can.write ? (
                            <Button type="button" onClick={() => setOpen(true)}>
                                New lead
                            </Button>
                        ) : null}
                    </>
                }
            >
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Metric
                        label="Open pipeline"
                        value={inr(openPipeline)}
                        hint={`${filtered.filter((l) => !['won', 'lost'].includes(l.stage)).length} active deals`}
                        accent="#579bfc"
                    />
                    <Metric
                        label="Won value"
                        value={inr(wonValue)}
                        hint="Converted or won"
                        accent="#00c875"
                    />
                    <Metric
                        label="Follow-ups due"
                        value={String(dueCount)}
                        hint="Today or earlier, still open"
                        accent="#e2445c"
                    />
                    <Panel className="flex flex-col justify-between p-4">
                        <p className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                            Pipeline distribution
                        </p>
                        <div className="my-2">
                            <StatusBattery
                                values={filtered.map((lead) => lead.stage)}
                                labels={catalog.lead_stages}
                                className="h-3.5"
                            />
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {filtered.length} of {leads.length} leads shown
                        </p>
                    </Panel>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {(
                            [
                                ['open', 'Open'],
                                ['due', `Follow-up due (${dueCount})`],
                                ['mine', 'Assigned to me'],
                                ['won', 'Won'],
                                ['lost', 'Lost'],
                                ['website', 'Website'],
                                ['all', 'All'],
                            ] as const
                        ).map(([key, label]) => (
                            <button
                                key={key}
                                type="button"
                                aria-pressed={filter === key}
                                onClick={() => setFilter(key)}
                                className={`min-h-8 rounded-full px-3 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#225175] ${filter === key ? 'bg-[#225175] text-white' : 'bg-white text-[#225175] ring-1 ring-border hover:bg-[#eef7fb]'}`}
                            >
                                {label}
                            </button>
                        ))}
                        {stageFilter !== 'all' ? (
                            <button
                                type="button"
                                onClick={() => setStageFilter('all')}
                                className="rounded-full bg-[#fff0e7] px-3 py-1 text-xs font-semibold text-[#bf4a0f]"
                            >
                                Stage:{' '}
                                {labelOf(catalog.lead_stages, stageFilter)} ×
                            </button>
                        ) : null}
                    </div>
                    <div className="relative w-full max-w-xs">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Filter leads..."
                            aria-label="Filter leads"
                            className="bg-white pl-9"
                        />
                    </div>
                </div>

                {mode === 'calendar' ? (
                    <MonthGrid
                        entries={filtered
                            .filter((lead) => lead.next_follow_up)
                            .map((lead) => ({
                                id: String(lead.id),
                                date: lead.next_follow_up ?? '',
                                title: lead.company,
                                meta: lead.contact_name,
                                href: `/leads/${lead.id}`,
                                tone: lead.stage,
                            }))}
                        onDay={
                            can.write
                                ? (iso) => {
                                      form.setValue('next_follow_up', iso);
                                      setOpen(true);
                                  }
                                : undefined
                        }
                    />
                ) : mode === 'library' ? (
                    <div className="space-y-4">
                        {libraries.map(([service, rows]) => (
                            <BoardGroup
                                key={service}
                                title={service}
                                statusKey={rows[0]?.stage ?? 'new'}
                                count={rows.length}
                                summary={inr(
                                    rows.reduce(
                                        (sum, lead) =>
                                            sum +
                                            Number(lead.estimated_value || 0),
                                        0,
                                    ),
                                )}
                            >
                                <div className="divide-y">
                                    {rows.map((lead) => (
                                        <div
                                            key={lead.id}
                                            className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5"
                                        >
                                            <div>
                                                <Link
                                                    href={`/leads/${lead.id}`}
                                                    className="font-medium text-[#225175] hover:underline"
                                                >
                                                    {lead.company}
                                                </Link>
                                                <p className="text-xs text-muted-foreground">
                                                    {lead.contact_name}
                                                    {lead.request_category
                                                        ? ` · ${lead.request_category}`
                                                        : ''}
                                                    {lead.city
                                                        ? ` · ${lead.city}`
                                                        : ''}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <StatusCell
                                                    value={lead.stage}
                                                    options={
                                                        catalog.lead_stages
                                                    }
                                                    disabled={!can.write}
                                                    onChange={(stage) =>
                                                        move(lead, stage)
                                                    }
                                                />
                                                {canFinance.write ? (
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() =>
                                                            router.post(
                                                                `/leads/${lead.id}/quote`,
                                                            )
                                                        }
                                                    >
                                                        Quote
                                                    </Button>
                                                ) : null}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </BoardGroup>
                        ))}
                        {libraries.length === 0 ? (
                            <Panel className="p-6 text-sm text-muted-foreground">
                                No leads in this library view.
                            </Panel>
                        ) : null}
                    </div>
                ) : mode === 'table' ? (
                    <Panel>
                        <DataTable
                            columns={columns}
                            data={filtered}
                            searchPlaceholder="Search companies and contacts"
                        />
                    </Panel>
                ) : mode === 'groups' ? (
                    <div className="space-y-4">
                        {Object.entries(catalog.lead_stages).map(
                            ([stage, label]) => {
                                const rows = filtered.filter(
                                    (lead) => lead.stage === stage,
                                );
                                if (rows.length === 0) return null;
                                const total = rows.reduce(
                                    (sum, lead) =>
                                        sum + Number(lead.estimated_value || 0),
                                    0,
                                );
                                return (
                                    <BoardGroup
                                        key={stage}
                                        title={label}
                                        statusKey={stage}
                                        count={rows.length}
                                        summary={inr(total)}
                                    >
                                        {rows.map((lead) => (
                                            <div
                                                key={lead.id}
                                                className="grid gap-3 border-b px-4 py-3 text-sm transition last:border-b-0 hover:bg-[#f7fbfd] lg:grid-cols-[1fr_140px_130px_120px_auto] lg:items-center"
                                            >
                                                <div>
                                                    <Link
                                                        href={`/leads/${lead.id}`}
                                                        className="font-medium text-[#225175] hover:underline"
                                                    >
                                                        {lead.company}
                                                    </Link>
                                                    <p className="text-xs text-muted-foreground">
                                                        {lead.contact_name}
                                                        {lead.city
                                                            ? ` · ${lead.city}`
                                                            : ''}
                                                        {lead.country
                                                            ? ` · ${lead.country}`
                                                            : ''}
                                                        {lead.product_interest
                                                            ? ` · ${lead.product_interest}`
                                                            : ''}
                                                    </p>
                                                </div>
                                                <StatusCell
                                                    value={lead.stage}
                                                    options={
                                                        catalog.lead_stages
                                                    }
                                                    disabled={!can.write}
                                                    onChange={(next) =>
                                                        move(lead, next)
                                                    }
                                                />
                                                <span className="font-mono font-semibold">
                                                    {inr(lead.estimated_value)}
                                                </span>
                                                <span
                                                    className={`text-xs ${isOverdue(lead.next_follow_up) ? 'font-semibold text-[#e2445c]' : 'text-muted-foreground'}`}
                                                >
                                                    {formatDate(
                                                        lead.next_follow_up,
                                                    )}
                                                </span>
                                                <div className="flex items-center gap-1.5">
                                                    {can.write &&
                                                    canFinance.write ? (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            className="gap-1"
                                                            onClick={() =>
                                                                router.post(
                                                                    `/leads/${lead.id}/quote`,
                                                                )
                                                            }
                                                        >
                                                            <FilePlus2 className="size-3.5" />
                                                            Quote
                                                        </Button>
                                                    ) : null}
                                                    <Button
                                                        asChild
                                                        size="sm"
                                                        variant="ghost"
                                                    >
                                                        <Link
                                                            href={`/leads/${lead.id}`}
                                                        >
                                                            Open
                                                        </Link>
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </BoardGroup>
                                );
                            },
                        )}
                    </div>
                ) : (
                    <div className="flex gap-4 overflow-x-auto pb-3">
                        {Object.entries(catalog.lead_stages).map(
                            ([stage, label]) => {
                                const cards = filtered.filter(
                                    (lead) => lead.stage === stage,
                                );
                                const total = cards.reduce(
                                    (sum, lead) =>
                                        sum + Number(lead.estimated_value || 0),
                                    0,
                                );
                                const tone = statusColor(stage);

                                return (
                                    <div
                                        key={stage}
                                        className="flex w-96 shrink-0 flex-col rounded-xl border border-[#e6e8ec] bg-[#f7f8fa]"
                                        onDragOver={(event) =>
                                            event.preventDefault()
                                        }
                                        onDrop={() => {
                                            const lead = leads.find(
                                                (item) => item.id === dragId,
                                            );
                                            if (
                                                can.write &&
                                                lead &&
                                                lead.stage !== stage
                                            ) {
                                                move(lead, stage);
                                            }
                                            setDragId(null);
                                        }}
                                    >
                                        <div
                                            className={`flex items-center justify-between gap-3 rounded-t-xl px-4 py-3 ${tone.bg} ${tone.text}`}
                                        >
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-bold tracking-wide uppercase">
                                                    {label}
                                                </span>
                                                <span className="rounded-full bg-black/15 px-1.5 py-0.5 text-[10px] font-semibold">
                                                    {cards.length}
                                                </span>
                                            </div>
                                            <span className="font-mono text-[11px] font-semibold">
                                                {inr(total)}
                                            </span>
                                        </div>
                                        <div className="space-y-3 p-3">
                                            {cards.map((lead) => (
                                                <div
                                                    key={lead.id}
                                                    draggable={can.write}
                                                    onDragStart={() =>
                                                        setDragId(lead.id)
                                                    }
                                                    className="cursor-grab rounded-xl border border-[#e6e8ec] bg-white p-4 shadow-[0_1px_2px_rgba(12,35,64,0.04)] transition hover:border-[#0c2340]/25 hover:shadow-sm"
                                                    style={{
                                                        borderLeftWidth: '3px',
                                                        borderLeftColor:
                                                            tone.hex,
                                                    }}
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <Link
                                                            href={`/leads/${lead.id}`}
                                                            className="font-semibold text-foreground hover:text-[#225175] hover:underline"
                                                        >
                                                            {lead.company}
                                                        </Link>
                                                        {lead.source ===
                                                        'website' ? (
                                                            <span className="rounded bg-[#e3f4fc] px-1.5 py-0.5 text-[10px] font-semibold text-[#006b99]">
                                                                Web
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                    <p className="text-xs text-muted-foreground">
                                                        {lead.contact_name}
                                                        {lead.city
                                                            ? ` · ${lead.city}`
                                                            : ''}
                                                        {lead.country
                                                            ? ` · ${lead.country}`
                                                            : ''}
                                                    </p>
                                                    {lead.product_interest ? (
                                                        <p className="mt-2 line-clamp-2 text-xs text-foreground/80">
                                                            {
                                                                lead.product_interest
                                                            }
                                                        </p>
                                                    ) : null}
                                                    <div className="mt-3 flex items-center justify-between text-xs">
                                                        <span className="font-mono font-semibold text-[#225175]">
                                                            {inr(
                                                                lead.estimated_value,
                                                            )}
                                                        </span>
                                                        <span
                                                            className={
                                                                isOverdue(
                                                                    lead.next_follow_up,
                                                                )
                                                                    ? 'font-semibold text-[#e2445c]'
                                                                    : 'text-muted-foreground'
                                                            }
                                                        >
                                                            {formatDate(
                                                                lead.next_follow_up,
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div className="mt-2.5 flex items-center justify-between border-t pt-2">
                                                        <span className="text-[11px] text-muted-foreground">
                                                            {lead.owner?.name ??
                                                                'Unassigned'}
                                                        </span>
                                                        {can.write &&
                                                        canFinance.write ? (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    router.post(
                                                                        `/leads/${lead.id}/quote`,
                                                                    )
                                                                }
                                                                className="inline-flex items-center gap-1 rounded bg-[#fff0e7] px-2 py-0.5 text-[11px] font-semibold text-[#bf4a0f] hover:bg-[#ef6a24] hover:text-white"
                                                            >
                                                                <FilePlus2 className="size-3" />
                                                                Quote
                                                            </button>
                                                        ) : null}
                                                    </div>
                                                </div>
                                            ))}
                                            {cards.length === 0 ? (
                                                <p className="py-6 text-center text-xs text-muted-foreground">
                                                    Drop a lead here
                                                </p>
                                            ) : null}
                                        </div>
                                    </div>
                                );
                            },
                        )}
                    </div>
                )}
            </Page>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle>New lead</DialogTitle>
                    </DialogHeader>
                    <form
                        className="grid gap-3"
                        onSubmit={form.handleSubmit((values) => {
                            router.post(
                                '/leads',
                                {
                                    ...values,
                                    email: values.email || null,
                                    next_follow_up:
                                        values.next_follow_up || null,
                                    request_category:
                                        values.request_category || null,
                                    project_type: values.project_type || null,
                                    whatsapp: values.whatsapp || null,
                                },
                                { onSuccess: () => setOpen(false) },
                            );
                        })}
                    >
                        <CaptureBlock tone="blue" title="Who is enquiring">
                            <Field
                                label="Company name"
                                error={form.formState.errors.company?.message}
                            >
                                <Input required {...form.register('company')} />
                            </Field>
                            <Field
                                label="Contact name"
                                error={
                                    form.formState.errors.contact_name?.message
                                }
                            >
                                <Input
                                    required
                                    {...form.register('contact_name')}
                                />
                            </Field>
                            <Field
                                label="Email"
                                error={form.formState.errors.email?.message}
                            >
                                <Input {...form.register('email')} />
                            </Field>
                            <Field label="Phone">
                                <Input {...form.register('phone')} />
                            </Field>
                            <ListedChoice
                                label="City"
                                kind="city"
                                value={form.watch('city') ?? ''}
                                allowEmpty
                                emptyLabel="Select a city"
                                options={lists.cities.map((city) => ({
                                    value: city,
                                    label: city,
                                }))}
                                onChange={(city) =>
                                    form.setValue('city', city, {
                                        shouldValidate: true,
                                    })
                                }
                            />
                            <ListedChoice
                                label="Country"
                                kind="country"
                                value={form.watch('country') ?? 'India'}
                                required
                                options={[...lists.countries]
                                    .sort((left, right) =>
                                        left === 'India'
                                            ? -1
                                            : right === 'India'
                                              ? 1
                                              : left.localeCompare(right),
                                    )
                                    .map((country) => ({
                                        value: country,
                                        label: country,
                                    }))}
                                onChange={(country) =>
                                    form.setValue('country', country, {
                                        shouldValidate: true,
                                    })
                                }
                            />
                            <Field
                                label="Value"
                                error={
                                    form.formState.errors.estimated_value
                                        ?.message
                                }
                            >
                                <Input
                                    type="number"
                                    {...form.register('estimated_value')}
                                />
                            </Field>
                            <ListedChoice
                                label="Lead source"
                                kind="source"
                                required
                                value={form.watch('source')}
                                error={form.formState.errors.source?.message}
                                options={lists.sources}
                                onChange={(source) =>
                                    form.setValue('source', source, {
                                        shouldValidate: true,
                                    })
                                }
                            />
                            <Field label="Stage">
                                <select
                                    className={controlClass}
                                    {...form.register('stage')}
                                >
                                    {Object.entries(catalog.lead_stages).map(
                                        ([key, label]) => (
                                            <option key={key} value={key}>
                                                {label}
                                            </option>
                                        ),
                                    )}
                                </select>
                            </Field>
                            <Field label="Owner">
                                <select
                                    className={controlClass}
                                    {...form.register('owner_id')}
                                >
                                    {people.map((person) => (
                                        <option
                                            key={person.id}
                                            value={person.id}
                                        >
                                            {person.name}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field label="Follow-up">
                                <Input
                                    type="date"
                                    {...form.register('next_follow_up')}
                                />
                            </Field>
                        </CaptureBlock>
                        <CaptureBlock tone="orange" title="What they need">
                            <Field label="Needs">
                                <Input
                                    placeholder="Testing, certification, inspection"
                                    {...form.register('request_category')}
                                />
                            </Field>
                            <ListedChoice
                                label="Service"
                                kind="service"
                                value={form.watch('project_type') ?? ''}
                                allowEmpty
                                emptyLabel="Select a service"
                                options={lists.services.map((service) => ({
                                    value: service,
                                    label: service,
                                }))}
                                error={
                                    form.formState.errors.project_type?.message
                                }
                                onChange={(service) =>
                                    form.setValue('project_type', service, {
                                        shouldValidate: true,
                                    })
                                }
                            />
                            <Field label="WhatsApp">
                                <Input {...form.register('whatsapp')} />
                            </Field>
                            <Field label="Product">
                                <Input {...form.register('product_interest')} />
                            </Field>
                        </CaptureBlock>
                        <Button
                            type="submit"
                            disabled={form.formState.isSubmitting}
                        >
                            Save lead
                        </Button>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

LeadsIndex.layout = { breadcrumbs: [{ title: 'Leads', href: '/leads' }] };
