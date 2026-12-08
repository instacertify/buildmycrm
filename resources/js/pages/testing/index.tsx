import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { type ColumnDef } from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { StatusCell } from '@/components/meridian/board-ui';
import { DataTable } from '@/components/meridian/data-table';
import { Field, Page, Panel } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { controlClass, formatDate, inr, useCan } from '@/lib/crm';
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
    const choices = offers.filter((offer) => offer.standard_id === standardId);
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
                            Barcode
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
                description="A test belongs to the client's project. Choose the customer, the project, the standard, and the laboratory."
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
                        <DialogTitle>Allocate a test</DialogTitle>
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
                        <Field label="Customer">
                            <select
                                className={controlClass}
                                {...form.register('customer_id')}
                            >
                                {customers.map((customer) => (
                                    <option
                                        key={customer.id}
                                        value={customer.id}
                                    >
                                        {customer.brand_name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Project for this client">
                            <select
                                className={controlClass}
                                {...form.register('project_id')}
                            >
                                <option value="">None</option>
                                {projects
                                    .filter(
                                        (project) =>
                                            project.customer_id ===
                                            Number(form.watch('customer_id')),
                                    )
                                    .map((project) => (
                                        <option
                                            key={project.id}
                                            value={project.id}
                                        >
                                            {project.code} · {project.name}
                                        </option>
                                    ))}
                            </select>
                        </Field>
                        <Field label="Standard">
                            <select
                                className={controlClass}
                                {...form.register('standard_id')}
                                onChange={(event) => {
                                    form.setValue(
                                        'standard_id',
                                        Number(event.target.value),
                                    );
                                    const next = offers.find(
                                        (offer) =>
                                            offer.standard_id ===
                                            Number(event.target.value),
                                    );
                                    if (next) {
                                        form.setValue('lab_id', next.lab_id);
                                        form.setValue(
                                            'quoted_price',
                                            next.price,
                                        );
                                    }
                                }}
                            >
                                {standards.map((offer) => (
                                    <option
                                        key={offer.standard_id}
                                        value={offer.standard_id}
                                    >
                                        {offer.standard_code} ·{' '}
                                        {offer.standard_title}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Laboratory from the price book">
                            <select
                                className={controlClass}
                                {...form.register('lab_id')}
                                onChange={(event) => {
                                    const offer = choices.find(
                                        (item) =>
                                            item.lab_id ===
                                            Number(event.target.value),
                                    );
                                    form.setValue(
                                        'lab_id',
                                        Number(event.target.value),
                                    );
                                    if (offer)
                                        form.setValue(
                                            'quoted_price',
                                            offer.price,
                                        );
                                }}
                            >
                                <option value="">Select</option>
                                {choices.map((offer) => (
                                    <option key={offer.id} value={offer.lab_id}>
                                        {offer.lab_name} · {inr(offer.price)} ·{' '}
                                        {offer.tat_days} days
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <div className="grid gap-2">
                            <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                                Labs that run this test
                            </p>
                            {choices.length === 0 ? (
                                <p className="text-xs text-muted-foreground">
                                    No laboratory in the test library runs this
                                    standard yet.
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
                                            }}
                                        >
                                            <span className="text-sm font-semibold">
                                                {offer.lab_name}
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
                        <div className="grid gap-3 sm:grid-cols-2">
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
                        </div>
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
                            Print a barcode for this sample, marked with the TRF
                            number
                        </label>
                        <Button type="submit">Place with the laboratory</Button>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

TestingIndex.layout = { breadcrumbs: [{ title: 'Testing', href: '/testing' }] };
