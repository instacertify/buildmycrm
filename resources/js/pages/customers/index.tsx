import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { type ColumnDef } from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { DataTable } from '@/components/meridian/data-table';
import { fieldValue, SearchSelect } from '@/components/meridian/search-select';
import {
    CaptureBlock,
    Field,
    Page,
    Panel,
    StatusPill,
} from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { inr, labelOf, useCan } from '@/lib/crm';
import type { Person } from '@/types/crm';

type Customer = {
    id: number;
    code: string;
    legal_name: string;
    brand_name: string;
    city: string | null;
    industry: string | null;
    status: string;
    gstin: string | null;
    open_tests_count: number;
    certifications_count: number;
    projects_count: number;
    invoiced_sum: string | null;
    collected_sum: string | null;
    owner?: { name: string } | null;
};

const schema = z.object({
    legal_name: z.string().min(2),
    brand_name: z.string().min(2),
    gstin: z.string().optional(),
    industry: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    status: z.string().min(1),
    owner_id: z.coerce.number().int().positive(),
});

export default function CustomersIndex({
    customers,
    people,
}: {
    customers: Customer[];
    people: Person[];
}) {
    const { catalog, auth } = usePage().props;
    const can = useCan('customers');
    const [open, setOpen] = useState(
        typeof window !== 'undefined' &&
            new URLSearchParams(window.location.search).get('new') === '1',
    );
    const form = useForm<
        z.input<typeof schema>,
        unknown,
        z.output<typeof schema>
    >({
        resolver: zodResolver(schema),
        defaultValues: {
            legal_name: '',
            brand_name: '',
            gstin: '',
            industry: '',
            city: '',
            state: '',
            status: 'onboarding',
            owner_id: auth.user?.id ?? people[0]?.id ?? 1,
        },
    });
    const columns = useMemo<ColumnDef<Customer, unknown>[]>(
        () => [
            {
                accessorKey: 'brand_name',
                header: 'Customer',
                cell: ({ row }) => (
                    <Link
                        href={`/customers/${row.original.id}`}
                        className="font-medium"
                    >
                        {row.original.brand_name}
                    </Link>
                ),
            },
            {
                accessorKey: 'code',
                header: 'Code',
                cell: ({ row }) => (
                    <span className="font-mono text-xs">
                        {row.original.code}
                    </span>
                ),
            },
            { accessorKey: 'city', header: 'City' },
            {
                accessorKey: 'status',
                header: 'Status',
                cell: ({ row }) => (
                    <StatusPill
                        value={row.original.status}
                        label={labelOf(
                            catalog.customer_statuses,
                            row.original.status,
                        )}
                    />
                ),
            },
            { accessorKey: 'open_tests_count', header: 'Open tests' },
            { accessorKey: 'certifications_count', header: 'Files' },
            {
                id: 'outstanding',
                header: 'Outstanding',
                accessorFn: (row) =>
                    Number(row.invoiced_sum ?? 0) -
                    Number(row.collected_sum ?? 0),
                cell: ({ row }) => (
                    <span className="font-mono">
                        {inr(
                            Number(row.original.invoiced_sum ?? 0) -
                                Number(row.original.collected_sum ?? 0),
                        )}
                    </span>
                ),
            },
            {
                id: 'owner',
                header: 'Owner',
                accessorFn: (row) => row.owner?.name ?? '',
            },
        ],
        [catalog.customer_statuses],
    );

    return (
        <>
            <Head title="Customers" />
            <Page
                eyebrow="CRM"
                title="Customers"
                description="Each account keeps its drive, tests, certificates and money in one record."
                actions={
                    can.write ? (
                        <Button type="button" onClick={() => setOpen(true)}>
                            New customer
                        </Button>
                    ) : null
                }
            >
                <Panel>
                    <DataTable
                        columns={columns}
                        data={customers}
                        searchPlaceholder="Search customers"
                    />
                </Panel>
            </Page>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>New customer</DialogTitle>
                    </DialogHeader>
                    <form
                        className="grid gap-3"
                        onSubmit={form.handleSubmit((values) =>
                            router.post('/customers', values),
                        )}
                    >
                        <CaptureBlock
                            tone="teal"
                            title="Account"
                            columns={false}
                        >
                            <Field
                                label="Legal name"
                                error={
                                    form.formState.errors.legal_name?.message
                                }
                            >
                                <Input {...form.register('legal_name')} />
                            </Field>
                            <Field
                                label="Brand"
                                error={
                                    form.formState.errors.brand_name?.message
                                }
                            >
                                <Input {...form.register('brand_name')} />
                            </Field>
                        </CaptureBlock>
                        <CaptureBlock tone="orange" title="Commercial">
                            <Field label="GSTIN">
                                <Input {...form.register('gstin')} />
                            </Field>
                            <Field label="Industry">
                                <Input {...form.register('industry')} />
                            </Field>
                            <Field label="City">
                                <Input {...form.register('city')} />
                            </Field>
                            <Field label="State">
                                <Input {...form.register('state')} />
                            </Field>
                            <Field label="Status">
                                <SearchSelect
                                    placeholder="Search status"
                                    value={form.watch('status')}
                                    options={Object.entries(
                                        catalog.customer_statuses,
                                    ).map(([value, label]) => ({
                                        value,
                                        label,
                                    }))}
                                    onChange={(next) =>
                                        form.setValue('status', next)
                                    }
                                />
                            </Field>
                            <Field label="Owner">
                                <SearchSelect
                                    placeholder="Search owner"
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
                        <Button type="submit">Create and open the drive</Button>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

CustomersIndex.layout = {
    breadcrumbs: [{ title: 'Customers', href: '/customers' }],
};
