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

type Offer = {
    id: number;
    standard_id: number;
    lab_id: number;
    lab_name: string | null;
    standard_code: string | null;
    standard_title: string | null;
    price: number;
    tat_days: number;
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
    const [open, setOpen] = useState(false);
    const [status, setStatus] = useState('all');
    const form = useForm<
        z.input<typeof schema>,
        unknown,
        z.output<typeof schema>
    >({
        resolver: zodResolver(schema),
        defaultValues: {
            customer_id: customers[0]?.id ?? 0,
            project_id: '',
            standard_id: offers[0]?.standard_id ?? 0,
            lab_id: 0,
            quoted_price: 0,
            owner_id: auth.user?.id ?? people[0]?.id ?? 1,
            sample_code: '',
            due_on: '',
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
                cell: ({ row }) =>
                    can.write ? (
                        <select
                            className={controlClass}
                            value={row.original.status}
                            onChange={(event) =>
                                router.patch(`/testing/${row.original.id}`, {
                                    status: event.target.value,
                                    sample_condition:
                                        row.original.sample_condition,
                                    sample_code: row.original.sample_code,
                                    due_on: row.original.due_on,
                                    owner_id: row.original.owner_id,
                                })
                            }
                        >
                            {Object.entries(catalog.test_statuses).map(
                                ([key, label]) => (
                                    <option key={key} value={key}>
                                        {label}
                                    </option>
                                ),
                            )}
                        </select>
                    ) : (
                        <StatusPill
                            value={row.original.status}
                            label={labelOf(
                                catalog.test_statuses,
                                row.original.status,
                            )}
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
                description="Which customer, which standard, which partner laboratory, and what it costs."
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
                        <Field label="Project">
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
                        <Button type="submit">Place with the laboratory</Button>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

TestingIndex.layout = { breadcrumbs: [{ title: 'Testing', href: '/testing' }] };
