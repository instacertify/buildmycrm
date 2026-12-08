import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { type ColumnDef } from '@tanstack/react-table';
import { FilePlus2, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
    BoardGroup,
    StatusBattery,
    StatusCell,
    statusColor,
} from '@/components/meridian/board-ui';
import { DataTable } from '@/components/meridian/data-table';
import { Field, Metric, Page, Panel } from '@/components/meridian/ui';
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
    product_interest: string | null;
    notes: string | null;
    lost_reason: string | null;
    owner?: { name: string } | null;
    customer?: { id: number; brand_name: string } | null;
};

const schema = z.object({
    company: z.string().min(2),
    contact_name: z.string().min(2),
    email: z.union([z.literal(''), z.string().email()]),
    phone: z.string().optional(),
    source: z.string().min(1),
    stage: z.string().min(1),
    estimated_value: z.coerce.number().min(0),
    owner_id: z.coerce.number().int().positive(),
    next_follow_up: z.string().optional(),
    city: z.string().optional(),
    product_interest: z.string().optional(),
    notes: z.string().optional(),
});

function isOverdue(value: string | null): boolean {
    if (!value) return false;
    return new Date(value) < new Date(new Date().toDateString());
}

export default function LeadsIndex({
    leads,
    people,
}: {
    leads: Lead[];
    people: Person[];
}) {
    const { catalog, auth } = usePage().props;
    const can = useCan('leads');
    const canFinance = useCan('finance');
    const params =
        typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search)
            : new URLSearchParams();

    const [open, setOpen] = useState(params.get('new') === '1');
    const [mode, setMode] = useState<'board' | 'groups' | 'table'>('board');
    const [filter, setFilter] = useState<
        'all' | 'mine' | 'overdue' | 'website'
    >('all');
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
            product_interest: '',
            notes: '',
        },
    });

    const filtered = useMemo(() => {
        const needle = search.trim().toLowerCase();
        return leads.filter((lead) => {
            if (filter === 'mine' && lead.owner_id !== auth.user?.id) {
                return false;
            }
            if (
                filter === 'overdue' &&
                !(
                    !['won', 'lost'].includes(lead.stage) &&
                    isOverdue(lead.next_follow_up)
                )
            ) {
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
    const overdueCount = leads.filter(
        (lead) =>
            !['won', 'lost'].includes(lead.stage) &&
            isOverdue(lead.next_follow_up),
    ).length;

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
                eyebrow="Zoho-style CRM"
                title="Lead pipeline"
                description="Drag cards across stages, click any color block to move a deal, or launch a quotation directly from a lead."
                actions={
                    <>
                        <div className="flex rounded-lg border bg-card p-0.5">
                            <Button
                                type="button"
                                size="sm"
                                variant={mode === 'board' ? 'default' : 'ghost'}
                                onClick={() => setMode('board')}
                            >
                                Kanban
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant={
                                    mode === 'groups' ? 'default' : 'ghost'
                                }
                                onClick={() => setMode('groups')}
                            >
                                Color board
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant={mode === 'table' ? 'default' : 'ghost'}
                                onClick={() => setMode('table')}
                            >
                                Table
                            </Button>
                        </div>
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
                        label="Overdue follow-ups"
                        value={String(overdueCount)}
                        hint="Needs a call or email today"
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
                                ['all', 'All leads'],
                                ['mine', 'My leads'],
                                ['overdue', `Overdue (${overdueCount})`],
                                ['website', 'Website'],
                            ] as const
                        ).map(([key, label]) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setFilter(key)}
                                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${filter === key ? 'bg-[#225175] text-white' : 'bg-white text-[#225175] ring-1 ring-border hover:bg-[#eef7fb]'}`}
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
                            className="bg-white pl-9"
                        />
                    </div>
                </div>

                {mode === 'table' ? (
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
                    <div className="flex gap-3 overflow-x-auto pb-2">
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
                                        className="flex w-76 shrink-0 flex-col rounded-xl border bg-white/70"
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
                                            className={`flex items-center justify-between rounded-t-xl px-3 py-2.5 ${tone.bg} ${tone.text}`}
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
                                        <div className="space-y-2.5 p-2.5">
                                            {cards.map((lead) => (
                                                <div
                                                    key={lead.id}
                                                    draggable={can.write}
                                                    onDragStart={() =>
                                                        setDragId(lead.id)
                                                    }
                                                    className="cursor-grab rounded-lg border bg-white p-3 shadow-xs transition hover:border-[#225175]/40 hover:shadow-sm"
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
                                },
                                { onSuccess: () => setOpen(false) },
                            );
                        })}
                    >
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field
                                label="Company"
                                error={form.formState.errors.company?.message}
                            >
                                <Input {...form.register('company')} />
                            </Field>
                            <Field
                                label="Contact"
                                error={
                                    form.formState.errors.contact_name?.message
                                }
                            >
                                <Input {...form.register('contact_name')} />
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
                            <Field label="City">
                                <Input {...form.register('city')} />
                            </Field>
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
                            <Field label="Source">
                                <select
                                    className={controlClass}
                                    {...form.register('source')}
                                >
                                    {Object.entries(catalog.lead_sources).map(
                                        ([key, label]) => (
                                            <option key={key} value={key}>
                                                {label}
                                            </option>
                                        ),
                                    )}
                                </select>
                            </Field>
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
                        </div>
                        <Field label="What they need">
                            <Input {...form.register('product_interest')} />
                        </Field>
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
