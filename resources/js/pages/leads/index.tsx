import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { type ColumnDef } from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { DataTable } from '@/components/meridian/data-table';
import { Field, Page, Panel, StatusPill } from '@/components/meridian/ui';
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
    next_follow_up: string | null;
    city: string | null;
    product_interest: string | null;
    notes: string | null;
    lost_reason: string | null;
    owner?: { name: string } | null;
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

export default function LeadsIndex({
    leads,
    people,
}: {
    leads: Lead[];
    people: Person[];
}) {
    const { catalog, auth } = usePage().props;
    const can = useCan('leads');
    const [open, setOpen] = useState(false);
    const [mode, setMode] = useState<'board' | 'table'>('board');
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

    const columns = useMemo<ColumnDef<Lead, unknown>[]>(
        () => [
            {
                accessorKey: 'company',
                header: 'Company',
                cell: ({ row }) => (
                    <Link
                        href={`/leads/${row.original.id}`}
                        className="font-medium"
                    >
                        {row.original.company}
                    </Link>
                ),
            },
            { accessorKey: 'contact_name', header: 'Contact' },
            {
                accessorKey: 'stage',
                header: 'Stage',
                cell: ({ row }) => (
                    <StatusPill
                        value={row.original.stage}
                        label={labelOf(catalog.lead_stages, row.original.stage)}
                    />
                ),
            },
            {
                accessorKey: 'estimated_value',
                header: 'Value',
                cell: ({ row }) => (
                    <span className="font-mono">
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
                cell: ({ row }) => formatDate(row.original.next_follow_up),
            },
            {
                accessorKey: 'source',
                header: 'Source',
                cell: ({ row }) =>
                    labelOf(catalog.lead_sources, row.original.source),
            },
        ],
        [catalog],
    );

    function move(lead: Lead, stage: string) {
        router.patch(
            `/leads/${lead.id}`,
            {
                ...lead,
                email: lead.email ?? '',
                stage,
                owner_id: lead.owner_id,
                estimated_value: Number(lead.estimated_value),
            },
            { preserveScroll: true },
        );
    }

    return (
        <>
            <Head title="Leads" />
            <Page
                eyebrow="CRM"
                title="Lead pipeline"
                description="Follow-ups, value and the moment a conversation becomes a customer."
                actions={
                    <>
                        <div className="flex rounded-md border bg-card p-0.5">
                            <Button
                                type="button"
                                size="sm"
                                variant={mode === 'board' ? 'default' : 'ghost'}
                                onClick={() => setMode('board')}
                            >
                                Board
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
                {mode === 'table' ? (
                    <Panel>
                        <DataTable
                            columns={columns}
                            data={leads}
                            searchPlaceholder="Search companies and contacts"
                        />
                    </Panel>
                ) : (
                    <div className="flex gap-3 overflow-x-auto pb-2">
                        {Object.entries(catalog.lead_stages).map(
                            ([stage, label]) => {
                                const cards = leads.filter(
                                    (lead) => lead.stage === stage,
                                );
                                const total = cards.reduce(
                                    (sum, lead) =>
                                        sum + Number(lead.estimated_value),
                                    0,
                                );
                                return (
                                    <div
                                        key={stage}
                                        className="w-72 shrink-0"
                                        onDragOver={(event) =>
                                            event.preventDefault()
                                        }
                                        onDrop={() => {
                                            const lead = leads.find(
                                                (item) => item.id === dragId,
                                            );
                                            if (lead && lead.stage !== stage) {
                                                move(lead, stage);
                                            }
                                            setDragId(null);
                                        }}
                                    >
                                        <div className="mb-2 flex items-center justify-between px-1">
                                            <StatusPill
                                                value={stage}
                                                label={label}
                                            />
                                            <span className="font-mono text-[11px] text-muted-foreground">
                                                {inr(total)}
                                            </span>
                                        </div>
                                        <div className="space-y-2">
                                            {cards.map((lead) => (
                                                <Panel
                                                    key={lead.id}
                                                    className="cursor-grab p-3"
                                                >
                                                    <div
                                                        draggable
                                                        onDragStart={() =>
                                                            setDragId(lead.id)
                                                        }
                                                    >
                                                        <Link
                                                            href={`/leads/${lead.id}`}
                                                            className="font-medium"
                                                        >
                                                            {lead.company}
                                                        </Link>
                                                        <p className="text-xs text-muted-foreground">
                                                            {lead.contact_name}{' '}
                                                            · {lead.city}
                                                        </p>
                                                        <p className="mt-2 line-clamp-2 text-xs">
                                                            {
                                                                lead.product_interest
                                                            }
                                                        </p>
                                                        <div className="mt-3 flex items-center justify-between text-xs">
                                                            <span className="font-mono">
                                                                {inr(
                                                                    lead.estimated_value,
                                                                )}
                                                            </span>
                                                            <span
                                                                className={
                                                                    lead.next_follow_up &&
                                                                    new Date(
                                                                        lead.next_follow_up,
                                                                    ) <
                                                                        new Date()
                                                                        ? 'text-rose-600'
                                                                        : 'text-muted-foreground'
                                                                }
                                                            >
                                                                {formatDate(
                                                                    lead.next_follow_up,
                                                                )}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </Panel>
                                            ))}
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
