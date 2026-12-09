import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { type ColumnDef } from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { StatusCell } from '@/components/meridian/board-ui';
import { DataTable } from '@/components/meridian/data-table';
import { fieldValue, SearchSelect } from '@/components/meridian/search-select';
import { CaptureBlock, Field, Page, Panel } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { formatDate, inr, useCan } from '@/lib/crm';
import type { Person } from '@/types/crm';

type Offer = {
    id: number;
    standard_id: number;
    lab_id: number;
    lab_name: string | null;
    standard_code: string | null;
    standard_title: string | null;
    price: number;
    tat_days: number;
    accredited?: boolean;
    sample_note?: string | null;
    lab_city?: string | null;
};
type Order = {
    id: number;
    code: string;
    status: string;
    sample_code: string | null;
    sample_condition: string;
    quoted_price: string;
    lab_cost: string;
    due_on: string | null;
    owner_id: number;
    customer?: { id: number; brand_name: string } | null;
    standard?: { code: string; title: string } | null;
    lab?: { name: string; city: string } | null;
    owner?: { name: string } | null;
    handler?: string | null;
    team_manager?: string | null;
    ask_url?: string | null;
    product_name?: string | null;
    product_received?: boolean;
};

const schema = z.object({
    customer_id: z.coerce.number().int().positive(),
    project_id: z.string().optional(),
    standard_id: z.coerce.number().int().positive(),
    lab_id: z.coerce.number().int().positive(),
    quoted_price: z.coerce.number().min(0),
    owner_id: z.coerce.number().int().positive(),
    sample_code: z.string().optional(),
    due_on: z.string().optional(),
    print_labels: z.boolean().optional(),
});

export default function TestingIndex({
    orders,
    customers,
    projects,
    offers,
    people,
}: {
    orders: Order[];
    customers: { id: number; brand_name: string }[];
    projects: { id: number; code: string; name: string; customer_id: number }[];
    offers: Offer[];
    people: Person[];
}) {
    const { catalog, auth } = usePage().props;
    const can = useCan('testing');
    const params =
        typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search)
            : new URLSearchParams();
    const initialCustomer = Number(params.get('customer') || 0);
    const initialProject = params.get('project') ?? '';
    const [open, setOpen] = useState(params.get('new') === '1');
    const [status, setStatus] = useState('all');
    const form = useForm<
        z.input<typeof schema>,
        unknown,
        z.output<typeof schema>
    >({
        resolver: zodResolver(schema),
        defaultValues: {
            customer_id: initialCustomer || customers[0]?.id || 0,
            project_id: initialProject,
            standard_id: offers[0]?.standard_id ?? 0,
            lab_id: offers[0]?.lab_id ?? 0,
            quoted_price: offers[0]?.price ?? 0,
            owner_id: auth.user?.id ?? people[0]?.id ?? 1,
            sample_code: '',
            due_on: '',
            print_labels: true,
        },
    });
    const standardId = Number(form.watch('standard_id'));
    const choices = offers
        .filter((offer) => offer.standard_id === standardId)
        .sort((a, b) => a.price - b.price);
    const cheapest = choices[0];
    const fastest = [...choices].sort(
        (a, b) => a.tat_days - b.tat_days || a.price - b.price,
    )[0];
    const standards = Array.from(
        new Map(offers.map((offer) => [offer.standard_id, offer])).values(),
    );
    const visible =
        status === 'all'
            ? orders
            : orders.filter((order) => order.status === status);
    const columns = useMemo<ColumnDef<Order, unknown>[]>(
        () => [
            {
                accessorKey: 'code',
                header: 'Order',
                cell: ({ row }) => (
                    <span className="font-mono text-xs">
                        {row.original.code}
                    </span>
                ),
            },
            {
                id: 'customer',
                header: 'Customer',
                accessorFn: (row) => row.customer?.brand_name ?? '',
                cell: ({ row }) => (
                    <Link
                        href={`/customers/${row.original.customer?.id}`}
                        className="font-medium"
                    >
                        {row.original.customer?.brand_name}
                    </Link>
                ),
            },
            {
                id: 'standard',
                header: 'Standard',
                accessorFn: (row) => row.standard?.code ?? '',
            },
            {
                id: 'lab',
                header: 'Laboratory',
                accessorFn: (row) => row.lab?.name ?? '',
            },
            {
                id: 'handler',
                header: 'Handled by',
                accessorFn: (row) => row.handler ?? '',
            },
            {
                id: 'team_manager',
                header: 'Team manager',
                accessorFn: (row) => row.team_manager ?? '',
            },
            {
                accessorKey: 'status',
                header: 'Status',
                cell: ({ row }) => (
                    <StatusCell
                        value={row.original.status}
                        options={catalog.test_statuses}
                        disabled={!can.write}
                        onChange={(nextStatus) =>
                            router.patch(
                                `/testing/${row.original.id}`,
                                {
                                    status: nextStatus,
                                    sample_condition:
                                        row.original.sample_condition,
                                    sample_code: row.original.sample_code,
                                    due_on: row.original.due_on,
                                    owner_id: row.original.owner_id,
                                },
                                { preserveScroll: true },
                            )
                        }
                    />
                ),
            },
            { accessorKey: 'sample_code', header: 'Sample' },
            {
                accessorKey: 'due_on',
                header: 'Due',
                cell: ({ row }) => formatDate(row.original.due_on),
            },
            {
                accessorKey: 'quoted_price',
                header: 'Client',
                cell: ({ row }) => (
                    <span className="font-mono">
                        {inr(row.original.quoted_price)}
                    </span>
                ),
            },
            {
                id: 'trace',
                header: 'Trace',
                cell: ({ row }) => (
                    <div className="flex flex-col gap-1 text-xs">
                        <Link
                            href={`/testing/${row.original.id}/labels`}
                            className="font-semibold text-[#225175] hover:underline"
                        >
                            QR code
                        </Link>
                        <Link
                            href={`/documents?customer=${row.original.customer?.id ?? ''}&test=${row.original.id}`}
                            className="font-semibold text-[#0c2340] hover:underline"
                        >
                            Documents
                        </Link>
                        <button
                            type="button"
                            className="text-left font-semibold text-[#ef6a24]"
                            onClick={() =>
                                router.post(
                                    `/testing/${row.original.id}/share`,
                                    {},
                                    { preserveScroll: true },
                                )
                            }
                        >
                            Ask customer
                        </button>
                        {row.original.product_name ? (
                            <span className="text-muted-foreground">
                                {row.original.product_name}
                            </span>
                        ) : null}
                    </div>
                ),
            },
            {
                accessorKey: 'lab_cost',
                header: 'Lab',
                cell: ({ row }) => (
                    <span className="font-mono">
                        {inr(row.original.lab_cost)}
                    </span>
                ),
            },
        ],
        [auth.user?.id, can.write, catalog.test_statuses, people],
    );

    return (
        <>
            <Head title="Testing" />
            <Page
                eyebrow="Laboratory"
                title="Testing"
                description="The laboratory runs the test. This list shows the person handling the file and the team manager they report to. Pick the standard, then a laboratory. The cheapest price and the shortest lead time are marked."
                actions={
                    can.write ? (
                        <Button type="button" onClick={() => setOpen(true)}>
                            Allocate a test
                        </Button>
                    ) : null
                }
            >
                <div className="flex flex-wrap gap-2">
                    <Button
                        type="button"
                        size="sm"
                        variant={status === 'all' ? 'default' : 'outline'}
                        onClick={() => setStatus('all')}
                    >
                        All
                    </Button>
                    {Object.entries(catalog.test_statuses).map(
                        ([key, label]) => (
                            <Button
                                key={key}
                                type="button"
                                size="sm"
                                variant={status === key ? 'default' : 'outline'}
                                onClick={() => setStatus(key)}
                            >
                                {label}
                            </Button>
                        ),
                    )}
                </div>
                <Panel>
                    <DataTable
                        columns={columns}
                        data={visible}
                        searchPlaceholder="Search orders, customers, standards"
                    />
                </Panel>
            </Page>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle>Assign a test to a customer</DialogTitle>
                        <DialogDescription>
                            The test is stored on the customer. Laboratories
                            that run the chosen standard are suggested below.
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        className="grid gap-3"
                        onSubmit={form.handleSubmit((values) => {
                            const offer = offers.find(
                                (item) =>
                                    item.standard_id ===
                                        Number(values.standard_id) &&
                                    item.lab_id === Number(values.lab_id),
                            );
                            router.post(
                                '/testing',
                                {
                                    ...values,
                                    project_id: values.project_id || null,
                                    status: 'intake',
                                    sample_condition: 'pending',
                                    lab_cost:
                                        offer?.price ?? values.quoted_price,
                                    due_on: values.due_on || null,
                                    print_labels: values.print_labels ?? false,
                                },
                                { onSuccess: () => setOpen(false) },
                            );
                        })}
                    >
                        <CaptureBlock
                            tone="blue"
                            title="Client"
                            columns={false}
                        >
                            <Field label="Customer this test is for">
                                <SearchSelect
                                    searchUrl="/customers/lookup"
                                    placeholder="Search the customer record"
                                    value={fieldValue(
                                        form.watch('customer_id'),
                                    )}
                                    options={customers
                                        .filter(
                                            (item) =>
                                                String(item.id) ===
                                                String(
                                                    form.watch('customer_id'),
                                                ),
                                        )
                                        .map((item) => ({
                                            value: String(item.id),
                                            label: item.brand_name,
                                        }))}
                                    onChange={(next) =>
                                        form.setValue('customer_id', next, {
                                            shouldValidate: true,
                                        })
                                    }
                                />
                            </Field>
                            <Field label="Project for this client">
                                <SearchSelect
                                    placeholder="Search projects"
                                    emptyLabel="None"
                                    value={fieldValue(form.watch('project_id'))}
                                    options={projects
                                        .filter(
                                            (project) =>
                                                project.customer_id ===
                                                Number(
                                                    form.watch('customer_id'),
                                                ),
                                        )
                                        .map((project) => ({
                                            value: String(project.id),
                                            label: `${project.code} · ${project.name}`,
                                        }))}
                                    onChange={(next) =>
                                        form.setValue('project_id', next)
                                    }
                                />
                            </Field>
                        </CaptureBlock>
                        <CaptureBlock
                            tone="purple"
                            title="Laboratory"
                            columns={false}
                        >
                            <Field label="Standard">
                                <SearchSelect
                                    placeholder="Search standards"
                                    value={fieldValue(
                                        form.watch('standard_id'),
                                    )}
                                    options={standards.map((offer) => ({
                                        value: String(offer.standard_id),
                                        label: `${offer.standard_code} · ${offer.standard_title}`,
                                    }))}
                                    onChange={(next) => {
                                        form.setValue(
                                            'standard_id',
                                            Number(next),
                                        );
                                        const cheapest = offers
                                            .filter(
                                                (offer) =>
                                                    offer.standard_id ===
                                                    Number(next),
                                            )
                                            .sort(
                                                (a, b) => a.price - b.price,
                                            )[0];
                                        if (cheapest) {
                                            form.setValue(
                                                'lab_id',
                                                cheapest.lab_id,
                                            );
                                            form.setValue(
                                                'quoted_price',
                                                cheapest.price,
                                            );
                                            form.setValue(
                                                'due_on',
                                                leadDate(cheapest.tat_days),
                                            );
                                        }
                                    }}
                                />
                            </Field>
                            <Field label="Laboratory">
                                <SearchSelect
                                    placeholder="Search laboratories"
                                    emptyLabel="Select a laboratory"
                                    value={fieldValue(form.watch('lab_id'))}
                                    options={choices.map((offer) => ({
                                        value: String(offer.lab_id),
                                        label: `${offer.lab_name} · ${inr(offer.price)} · ${offer.tat_days} days`,
                                    }))}
                                    onChange={(next) => {
                                        const offer = choices.find(
                                            (item) =>
                                                item.lab_id === Number(next),
                                        );
                                        form.setValue('lab_id', Number(next));
                                        if (offer) {
                                            form.setValue(
                                                'quoted_price',
                                                offer.price,
                                            );
                                            form.setValue(
                                                'due_on',
                                                leadDate(offer.tat_days),
                                            );
                                        }
                                    }}
                                />
                            </Field>
                            <div className="grid gap-2">
                                <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                                    Laboratories that run this standard
                                </p>
                                {cheapest && fastest ? (
                                    <p className="text-sm text-muted-foreground">
                                        {cheapest.id === fastest.id
                                            ? `${cheapest.lab_name} is the cheapest and the shortest lead time: ${inr(cheapest.price)} in ${cheapest.tat_days} days.`
                                            : `Cheapest is ${cheapest.lab_name} at ${inr(cheapest.price)}, ${cheapest.tat_days} days. Shortest lead time is ${fastest.lab_name}, ${fastest.tat_days} days at ${inr(fastest.price)}.`}
                                    </p>
                                ) : null}
                                <a
                                    href={`/labs/standards/${standardId}/download`}
                                    className="text-sm font-medium text-[#225175] hover:underline"
                                >
                                    Download this standard
                                </a>
                                {choices.length === 0 ? (
                                    <p className="text-xs text-muted-foreground">
                                        No laboratory in the test library runs
                                        this standard yet.
                                    </p>
                                ) : (
                                    choices.map((offer) => {
                                        const selected =
                                            Number(form.watch('lab_id')) ===
                                            offer.lab_id;

                                        return (
                                            <button
                                                key={offer.id}
                                                type="button"
                                                className={`rounded-lg border px-3 py-2 text-left ${selected ? 'border-[#ef6a24] bg-[#fff4e2]' : 'bg-white'}`}
                                                onClick={() => {
                                                    form.setValue(
                                                        'lab_id',
                                                        offer.lab_id,
                                                    );
                                                    form.setValue(
                                                        'quoted_price',
                                                        offer.price,
                                                    );
                                                    form.setValue(
                                                        'due_on',
                                                        leadDate(
                                                            offer.tat_days,
                                                        ),
                                                    );
                                                }}
                                            >
                                                <span className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
                                                    {offer.lab_name}
                                                    {cheapest?.id ===
                                                    offer.id ? (
                                                        <span className="rounded-full bg-[#e3f9ef] px-2 py-0.5 text-[11px] font-semibold text-[#007a47]">
                                                            Cheapest
                                                        </span>
                                                    ) : null}
                                                    {fastest?.id ===
                                                    offer.id ? (
                                                        <span className="rounded-full bg-[#eaf2ff] px-2 py-0.5 text-[11px] font-semibold text-[#2563c9]">
                                                            Fastest
                                                        </span>
                                                    ) : null}
                                                </span>
                                                <span className="mt-1 block text-xs text-muted-foreground">
                                                    {offer.lab_city
                                                        ? `${offer.lab_city} · `
                                                        : ''}
                                                    {inr(offer.price)} ·{' '}
                                                    {offer.tat_days} days
                                                    {offer.accredited
                                                        ? ' · accredited'
                                                        : ''}
                                                    {offer.sample_note
                                                        ? ` · ${offer.sample_note}`
                                                        : ''}
                                                </span>
                                            </button>
                                        );
                                    })
                                )}
                            </div>
                        </CaptureBlock>
                        <CaptureBlock tone="orange" title="Assignment">
                            <Field label="Client price">
                                <Input
                                    type="number"
                                    {...form.register('quoted_price')}
                                />
                            </Field>
                            <Field label="Sample code">
                                <Input {...form.register('sample_code')} />
                            </Field>
                            <Field label="Due">
                                <Input
                                    type="date"
                                    {...form.register('due_on')}
                                />
                            </Field>
                            <Field label="Handled by">
                                <SearchSelect
                                    placeholder="Search who handles this test"
                                    value={fieldValue(form.watch('owner_id'))}
                                    options={people.map((person) => ({
                                        value: String(person.id),
                                        label: person.name,
                                    }))}
                                    onChange={(next) =>
                                        form.setValue('owner_id', next)
                                    }
                                />
                            </Field>
                        </CaptureBlock>
                        <label className="flex items-center gap-2 text-sm">
                            <input
                                type="checkbox"
                                checked={form.watch('print_labels') ?? false}
                                onChange={(event) =>
                                    form.setValue(
                                        'print_labels',
                                        event.target.checked,
                                    )
                                }
                            />
                            Print an Instacertify QR for this sample. Anyone on
                            the desk can scan or search the number.
                        </label>
                        <Button type="submit">Place with the laboratory</Button>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

function leadDate(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() + days);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${date.getFullYear()}-${month}-${day}`;
}

TestingIndex.layout = { breadcrumbs: [{ title: 'Testing', href: '/testing' }] };
