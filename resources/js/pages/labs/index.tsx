import { Head, router } from '@inertiajs/react';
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
import { controlClass, inr, useCan } from '@/lib/crm';

type Offer = {
    id: number;
    lab_id: number;
    lab_name: string | null;
    lab_city: string | null;
    nabl_number: string | null;
    standard_id: number;
    standard_code: string | null;
    standard_title: string | null;
    family: string | null;
    scheme: string | null;
    price: number;
    tat_days: number;
    sample_note: string | null;
    accredited: boolean;
};
type Lab = {
    id: number;
    name: string;
    code: string;
    city: string;
    nabl_number: string | null;
    scope_summary: string | null;
    contact_name: string | null;
    prices_count: number;
    open_tests_count: number;
};
type Standard = { id: number; code: string; title: string };

const schema = z.object({
    lab_id: z.coerce.number().int().positive(),
    standard_id: z.coerce.number().int().positive(),
    price: z.coerce.number().min(0),
    tat_days: z.coerce.number().int().min(1),
    sample_note: z.string().optional(),
});

export default function LabsIndex({
    labs,
    standards,
    offers,
}: {
    labs: Lab[];
    standards: Standard[];
    offers: Offer[];
}) {
    const can = useCan('labs');
    const [scheme, setScheme] = useState('all');
    const [picked, setPicked] = useState<string | null>(null);
    const [open, setOpen] = useState(false);
    const form = useForm<
        z.input<typeof schema>,
        unknown,
        z.output<typeof schema>
    >({
        resolver: zodResolver(schema),
        defaultValues: {
            lab_id: labs[0]?.id ?? 0,
            standard_id: standards[0]?.id ?? 0,
            price: 0,
            tat_days: 10,
            sample_note: '',
        },
    });
    const rows = offers.filter(
        (offer) => scheme === 'all' || offer.scheme === scheme,
    );
    const comparison = offers
        .filter((offer) => offer.standard_code === picked)
        .sort((a, b) => a.price - b.price);
    const columns = useMemo<ColumnDef<Offer, unknown>[]>(
        () => [
            {
                accessorKey: 'standard_code',
                header: 'Standard',
                cell: ({ row }) => (
                    <button
                        type="button"
                        className="text-left font-medium whitespace-nowrap"
                        onClick={() => setPicked(row.original.standard_code)}
                    >
                        {row.original.standard_code}
                    </button>
                ),
            },
            { accessorKey: 'standard_title', header: 'Title' },
            {
                accessorKey: 'scheme',
                header: 'Scheme',
                cell: ({ row }) => (
                    <StatusPill
                        value="qualified"
                        label={row.original.scheme ?? ''}
                    />
                ),
            },
            { accessorKey: 'family', header: 'Family' },
            { accessorKey: 'lab_name', header: 'Laboratory' },
            { accessorKey: 'lab_city', header: 'City' },
            {
                accessorKey: 'nabl_number',
                header: 'NABL',
                cell: ({ row }) => (
                    <span className="font-mono text-xs">
                        {row.original.nabl_number}
                    </span>
                ),
            },
            {
                accessorKey: 'price',
                header: 'Price',
                cell: ({ row }) => (
                    <span className="font-mono">{inr(row.original.price)}</span>
                ),
            },
            {
                accessorKey: 'tat_days',
                header: 'TAT',
                cell: ({ row }) => `${row.original.tat_days} d`,
            },
            { accessorKey: 'sample_note', header: 'Sample' },
        ],
        [],
    );
    const schemes = [
        'all',
        ...Array.from(
            new Set(offers.map((offer) => offer.scheme).filter(Boolean)),
        ),
    ];

    return (
        <>
            <Head title="Labs and standards" />
            <Page
                eyebrow="Laboratory"
                title="Test library"
                description="The tests each partner laboratory can run, with price and turnaround. Pick a standard to compare laboratories."
                actions={
                    can.write ? (
                        <Button type="button" onClick={() => setOpen(true)}>
                            Add a price
                        </Button>
                    ) : null
                }
            >
                <div className="grid gap-3 md:grid-cols-3">
                    {labs.map((lab, index) => (
                        <Panel
                            key={lab.id}
                            className="p-4"
                            style={{
                                borderTop: `4px solid ${['#579bfc', '#00c875', '#fdab3d', '#a25ddc', '#ff642e', '#00c2e0'][index % 6]}`,
                            }}
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="font-medium">{lab.name}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {lab.city} · {lab.nabl_number}
                                    </p>
                                </div>
                                <span className="font-mono text-xs">
                                    {lab.code}
                                </span>
                            </div>
                            <p className="mt-2 text-sm text-muted-foreground">
                                {lab.scope_summary}
                            </p>
                            <p className="mt-3 text-xs">
                                {lab.prices_count} standards ·{' '}
                                {lab.open_tests_count} open tests
                            </p>
                        </Panel>
                    ))}
                </div>
                <div className="flex flex-wrap gap-2">
                    {schemes.map((item) => (
                        <Button
                            key={item}
                            type="button"
                            size="sm"
                            variant={scheme === item ? 'default' : 'outline'}
                            onClick={() => setScheme(item ?? 'all')}
                        >
                            {item === 'all' ? 'All schemes' : item}
                        </Button>
                    ))}
                </div>
                <div className="grid gap-4 xl:grid-cols-[1fr_280px]">
                    <Panel>
                        <DataTable
                            columns={columns}
                            data={rows}
                            searchPlaceholder="Search a standard or laboratory"
                        />
                    </Panel>
                    <Panel className="p-4">
                        <p className="text-sm font-medium">
                            {picked ?? 'Compare a standard'}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Click a standard code to see every laboratory that
                            tests it, cheapest first.
                        </p>
                        <div className="mt-4 space-y-3">
                            {comparison.map((offer) => (
                                <div
                                    key={offer.id}
                                    className="rounded-lg border p-3"
                                >
                                    <p className="text-sm font-medium">
                                        {offer.lab_name}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {offer.lab_city} · {offer.nabl_number}
                                    </p>
                                    <p className="mt-2 font-mono text-sm">
                                        {inr(offer.price)} · {offer.tat_days}{' '}
                                        days
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {offer.sample_note}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </Panel>
                </div>
            </Page>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Price book row</DialogTitle>
                    </DialogHeader>
                    <form
                        className="grid gap-3"
                        onSubmit={form.handleSubmit((values) =>
                            router.post(
                                '/labs/prices',
                                { ...values, accredited: true },
                                { onSuccess: () => setOpen(false) },
                            ),
                        )}
                    >
                        <Field label="Laboratory">
                            <select
                                className={controlClass}
                                {...form.register('lab_id')}
                            >
                                {labs.map((lab) => (
                                    <option key={lab.id} value={lab.id}>
                                        {lab.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Standard">
                            <select
                                className={controlClass}
                                {...form.register('standard_id')}
                            >
                                {standards.map((standard) => (
                                    <option
                                        key={standard.id}
                                        value={standard.id}
                                    >
                                        {standard.code} · {standard.title}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Price">
                                <Input
                                    type="number"
                                    {...form.register('price')}
                                />
                            </Field>
                            <Field label="TAT days">
                                <Input
                                    type="number"
                                    {...form.register('tat_days')}
                                />
                            </Field>
                        </div>
                        <Field label="Sample note">
                            <Input {...form.register('sample_note')} />
                        </Field>
                        <Button type="submit">Save price</Button>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

LabsIndex.layout = {
    breadcrumbs: [{ title: 'Labs & standards', href: '/labs' }],
};
