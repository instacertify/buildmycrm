import { Head, router } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { fieldValue, SearchSelect } from '@/components/meridian/search-select';
import { Field, Page, Panel, Segmented } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { inr, useCan } from '@/lib/crm';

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
    prices_count: number;
    open_tests_count: number;
};
type Standard = {
    id: number;
    code: string;
    title: string;
    family: string;
    scheme: string;
    summary: string | null;
    has_file: boolean;
};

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
    const [view, setView] = useState<'labs' | 'standards'>('labs');
    const [family, setFamily] = useState('all');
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
    const families = useMemo(
        () => [
            'all',
            ...Array.from(new Set(standards.map((item) => item.family))),
        ],
        [standards],
    );
    const visibleStandards = standards.filter(
        (item) => family === 'all' || item.family === family,
    );

    return (
        <>
            <Head title="Lab library" />
            <Page
                eyebrow="Laboratory"
                title="Lab library"
                description="Each laboratory keeps its own set of standards. The same standard, such as IS 9873 Part 1, can be offered by more than one lab. Download a standard from the standards view."
                actions={
                    <>
                        <Segmented
                            label="Library view"
                            value={view}
                            onChange={setView}
                            options={[
                                ['labs', 'Labs'],
                                ['standards', 'Standards'],
                            ]}
                        />
                        {can.write ? (
                            <Button type="button" onClick={() => setOpen(true)}>
                                Add a price
                            </Button>
                        ) : null}
                    </>
                }
            >
                {view === 'labs' ? (
                    <div className="grid gap-4 xl:grid-cols-2">
                        {labs.map((lab) => {
                            const rows = offers
                                .filter((offer) => offer.lab_id === lab.id)
                                .sort((a, b) =>
                                    (a.standard_code ?? '').localeCompare(
                                        b.standard_code ?? '',
                                    ),
                                );

                            return (
                                <Panel key={lab.id} className="p-4">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="font-semibold">
                                                {lab.name}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {lab.city}
                                                {lab.nabl_number
                                                    ? ` · ${lab.nabl_number}`
                                                    : ''}
                                            </p>
                                        </div>
                                        <span className="font-mono text-xs text-muted-foreground">
                                            {lab.code}
                                        </span>
                                    </div>
                                    {lab.scope_summary ? (
                                        <p className="mt-2 text-sm text-muted-foreground">
                                            {lab.scope_summary}
                                        </p>
                                    ) : null}
                                    <div className="mt-3">
                                        {rows.length === 0 ? (
                                            <p className="border-t py-3 text-sm text-muted-foreground">
                                                No standards priced yet.
                                            </p>
                                        ) : (
                                            rows.map((offer) => (
                                                <div
                                                    key={offer.id}
                                                    className="grid gap-1 border-t py-2.5 sm:grid-cols-[minmax(0,1fr)_7.5rem_5.5rem] sm:items-baseline"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="font-mono text-xs font-semibold text-[#225175]">
                                                            {
                                                                offer.standard_code
                                                            }
                                                        </p>
                                                        <p className="truncate text-sm">
                                                            {
                                                                offer.standard_title
                                                            }
                                                        </p>
                                                    </div>
                                                    <p className="font-mono text-sm sm:text-right">
                                                        {inr(offer.price)}
                                                    </p>
                                                    <p className="text-sm text-muted-foreground sm:text-right">
                                                        {offer.tat_days} days
                                                    </p>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </Panel>
                            );
                        })}
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="flex flex-wrap gap-2">
                            {families.map((item) => (
                                <Button
                                    key={item}
                                    type="button"
                                    size="sm"
                                    aria-pressed={family === item}
                                    variant={
                                        family === item ? 'default' : 'outline'
                                    }
                                    onClick={() => setFamily(item)}
                                >
                                    {item === 'all' ? 'All families' : item}
                                </Button>
                            ))}
                        </div>
                        {visibleStandards.map((standard) => {
                            const rows = offers
                                .filter(
                                    (offer) =>
                                        offer.standard_id === standard.id,
                                )
                                .sort((a, b) => a.price - b.price);
                            const cheapest = rows[0];
                            const fastest = [...rows].sort(
                                (a, b) =>
                                    a.tat_days - b.tat_days ||
                                    a.price - b.price,
                            )[0];

                            return (
                                <Panel key={standard.id} className="p-4">
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="font-mono text-xs font-semibold text-[#225175]">
                                                {standard.code}
                                            </p>
                                            <p className="text-base font-semibold">
                                                {standard.title}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {standard.family} ·{' '}
                                                {standard.scheme}
                                                {standard.has_file
                                                    ? ' · your file'
                                                    : ' · desk copy'}
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Button asChild size="sm">
                                                <a
                                                    href={`/labs/standards/${standard.id}/download`}
                                                >
                                                    Download
                                                </a>
                                            </Button>
                                            {can.write ? (
                                                <label className="text-xs font-medium text-[#225175]">
                                                    <span className="sr-only">
                                                        Upload {standard.code}
                                                    </span>
                                                    <input
                                                        type="file"
                                                        accept="application/pdf"
                                                        aria-label={`Upload ${standard.code}`}
                                                        className="block max-w-44 text-xs"
                                                        onChange={(event) => {
                                                            const file =
                                                                event.target
                                                                    .files?.[0];
                                                            if (!file) return;
                                                            router.post(
                                                                `/labs/standards/${standard.id}/file`,
                                                                { file },
                                                                {
                                                                    forceFormData: true,
                                                                },
                                                            );
                                                        }}
                                                    />
                                                </label>
                                            ) : null}
                                        </div>
                                    </div>
                                    {standard.summary ? (
                                        <p className="mt-2 text-sm text-muted-foreground">
                                            {standard.summary}
                                        </p>
                                    ) : null}
                                    <div className="mt-3">
                                        {rows.length === 0 ? (
                                            <p className="border-t py-3 text-sm text-muted-foreground">
                                                No laboratory runs this standard
                                                yet.
                                            </p>
                                        ) : (
                                            rows.map((offer) => (
                                                <div
                                                    key={offer.id}
                                                    className="grid gap-1 border-t py-2.5 sm:grid-cols-[minmax(0,1fr)_auto_7.5rem_5.5rem] sm:items-center"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-medium">
                                                            {offer.lab_name}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {offer.lab_city}
                                                        </p>
                                                    </div>
                                                    <div className="flex flex-wrap gap-1">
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
                                                    </div>
                                                    <p className="font-mono text-sm sm:text-right">
                                                        {inr(offer.price)}
                                                    </p>
                                                    <p className="text-sm text-muted-foreground sm:text-right">
                                                        {offer.tat_days} days
                                                    </p>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </Panel>
                            );
                        })}
                    </div>
                )}
            </Page>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add a laboratory price</DialogTitle>
                        <DialogDescription>
                            The same standard can be priced at more than one
                            laboratory.
                        </DialogDescription>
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
                            <SearchSelect
                                placeholder="Search laboratories"
                                value={fieldValue(form.watch('lab_id'))}
                                options={labs.map((lab) => ({
                                    value: String(lab.id),
                                    label: lab.name,
                                }))}
                                onChange={(next) =>
                                    form.setValue('lab_id', next)
                                }
                            />
                        </Field>
                        <Field label="Standard">
                            <SearchSelect
                                placeholder="Search standards"
                                value={fieldValue(form.watch('standard_id'))}
                                options={standards.map((standard) => ({
                                    value: String(standard.id),
                                    label: `${standard.code} · ${standard.title}`,
                                }))}
                                onChange={(next) =>
                                    form.setValue('standard_id', next)
                                }
                            />
                        </Field>
                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Price">
                                <Input
                                    type="number"
                                    {...form.register('price')}
                                />
                            </Field>
                            <Field label="Lead time in days">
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
    breadcrumbs: [{ title: 'Lab library', href: '/labs' }],
};
