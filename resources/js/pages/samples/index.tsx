import { Head, Link, router, usePage } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';
import {
    MonthGrid,
    StatusCell,
    statusColor,
} from '@/components/meridian/board-ui';
import { SearchSelect } from '@/components/meridian/search-select';
import { Field, Page, Panel, Segmented } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import { controlClass, formatDate, useCan } from '@/lib/crm';

type Sample = {
    id: number;
    code: string;
    description: string;
    status: string;
    condition: string;
    quantity: string;
    location: string | null;
    expected_on: string | null;
    courier: string | null;
    awb: string | null;
    customer?: { id: number; brand_name: string } | null;
    project?: { code: string } | null;
    lab?: { name: string; city: string } | null;
    movements?: {
        id: number;
        status: string;
        note: string | null;
        location: string | null;
        created_at: string;
        user?: { name: string } | null;
    }[];
};

export default function SamplesIndex({
    samples,
    customers,
    projects,
    labs,
}: {
    samples: Sample[];
    customers: { id: number; brand_name: string }[];
    projects: { id: number; code: string; name: string; customer_id: number }[];
    labs: { id: number; name: string; city: string }[];
}) {
    const { catalog } = usePage().props;
    const can = useCan('testing');
    const params =
        typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search)
            : new URLSearchParams();
    const initialCustomer = params.get('customer') ?? '';
    const initialProject = params.get('project') ?? '';
    const [mode, setMode] = useState<'board' | 'calendar' | 'table'>('board');
    const [focusCustomer, setFocusCustomer] = useState(initialCustomer);
    const [sampleCustomer, setSampleCustomer] = useState(initialCustomer);
    const [sampleProject, setSampleProject] = useState(initialProject);
    const [sampleLab, setSampleLab] = useState('');
    const [sampleStatus, setSampleStatus] = useState('awaited');
    const [sampleCondition, setSampleCondition] = useState('pending');
    const visible = samples.filter(
        (sample) =>
            focusCustomer === '' ||
            String(sample.customer?.id ?? '') === focusCustomer,
    );

    function saveStatus(sample: Sample, status: string) {
        router.patch(
            `/samples/${sample.id}`,
            {
                status,
                condition: sample.condition,
                location: sample.location,
                courier: sample.courier,
                awb: sample.awb,
                expected_on: sample.expected_on?.slice(0, 10) ?? null,
            },
            { preserveScroll: true },
        );
    }

    function create(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        router.post('/samples', {
            customer_id: data.get('customer_id'),
            project_id: data.get('project_id') || null,
            lab_id: data.get('lab_id') || null,
            description: data.get('description'),
            status: data.get('status'),
            condition: data.get('condition'),
            quantity: data.get('quantity'),
            location: data.get('location') || null,
            expected_on: data.get('expected_on') || null,
            courier: data.get('courier') || null,
            awb: data.get('awb') || null,
            remarks: data.get('remarks') || null,
        });
    }

    return (
        <>
            <Head title="Samples" />
            <Page
                eyebrow="Laboratory"
                title="Sample desk"
                description="Follow each sample from the customer to the office, the courier, and the partner laboratory. The calendar is the date it is expected."
                actions={
                    <Segmented
                        label="Sample views"
                        value={mode}
                        onChange={setMode}
                        options={[
                            ['board', 'Kanban'],
                            ['calendar', 'Calendar'],
                            ['table', 'Table'],
                        ]}
                    />
                }
            >
                {focusCustomer ? (
                    <button
                        type="button"
                        className="w-fit rounded-full bg-[#fff0e7] px-3 py-1 text-xs font-semibold text-[#bf4a0f]"
                        onClick={() => setFocusCustomer('')}
                    >
                        This customer only ×
                    </button>
                ) : null}
                {mode === 'calendar' ? (
                    <MonthGrid
                        entries={visible
                            .filter((sample) => sample.expected_on)
                            .map((sample) => ({
                                id: String(sample.id),
                                date: sample.expected_on ?? '',
                                title: sample.code,
                                meta: sample.customer?.brand_name,
                                href: sample.customer
                                    ? `/customers/${sample.customer.id}`
                                    : '/samples',
                                tone: sample.status,
                            }))}
                    />
                ) : mode === 'board' ? (
                    <div className="flex gap-4 overflow-x-auto pb-3">
                        {Object.entries(catalog.sample_statuses ?? {}).map(
                            ([status, label]) => {
                                const rows = visible.filter(
                                    (sample) => sample.status === status,
                                );
                                const tone = statusColor(status);

                                return (
                                    <div
                                        key={status}
                                        className="flex w-96 shrink-0 flex-col rounded-xl border border-[#e6e8ec] bg-[#f7f8fa]"
                                    >
                                        <div
                                            className={`flex items-center justify-between gap-3 rounded-t-xl px-4 py-3 ${tone.bg} ${tone.text}`}
                                        >
                                            <span className="text-xs font-bold tracking-wide uppercase">
                                                {label}
                                            </span>
                                            <span className="rounded-full bg-black/15 px-1.5 py-0.5 text-[10px] font-semibold">
                                                {rows.length}
                                            </span>
                                        </div>
                                        <div className="space-y-3 p-3">
                                            {rows.map((sample) => (
                                                <Panel
                                                    key={sample.id}
                                                    className="p-4"
                                                    style={{
                                                        borderLeftWidth: '3px',
                                                        borderLeftColor:
                                                            tone.hex,
                                                    }}
                                                >
                                                    <p className="font-mono text-[11px] text-muted-foreground">
                                                        {sample.code}
                                                    </p>
                                                    <p className="text-sm font-medium">
                                                        {sample.description}
                                                    </p>
                                                    {sample.customer ? (
                                                        <Link
                                                            href={`/customers/${sample.customer.id}`}
                                                            className="text-xs text-[#225175] hover:underline"
                                                        >
                                                            {
                                                                sample.customer
                                                                    .brand_name
                                                            }
                                                        </Link>
                                                    ) : null}
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        {sample.lab
                                                            ? sample.lab.name
                                                            : (sample.location ??
                                                              'Location not set')}
                                                        {sample.expected_on
                                                            ? ` · ${formatDate(sample.expected_on)}`
                                                            : ''}
                                                    </p>
                                                    <div className="mt-2">
                                                        <StatusCell
                                                            value={
                                                                sample.status
                                                            }
                                                            options={
                                                                catalog.sample_statuses ??
                                                                {}
                                                            }
                                                            disabled={
                                                                !can.write
                                                            }
                                                            onChange={(next) =>
                                                                saveStatus(
                                                                    sample,
                                                                    next,
                                                                )
                                                            }
                                                        />
                                                    </div>
                                                </Panel>
                                            ))}
                                        </div>
                                    </div>
                                );
                            },
                        )}
                    </div>
                ) : (
                    <Panel className="overflow-hidden">
                        <table className="w-full text-sm">
                            <thead className="border-b text-left text-xs text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-2 font-medium">
                                        Sample
                                    </th>
                                    <th className="px-4 py-2 font-medium">
                                        Customer
                                    </th>
                                    <th className="px-4 py-2 font-medium">
                                        Where
                                    </th>
                                    <th className="px-4 py-2 font-medium">
                                        Expected
                                    </th>
                                    <th className="px-4 py-2 font-medium">
                                        Status
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {visible.map((sample) => (
                                    <tr
                                        key={sample.id}
                                        className="border-b last:border-0"
                                    >
                                        <td className="px-4 py-3">
                                            <p className="font-medium">
                                                {sample.code}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {sample.description}
                                                {sample.project
                                                    ? ` · ${sample.project.code}`
                                                    : ''}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3">
                                            {sample.customer ? (
                                                <Link
                                                    href={`/customers/${sample.customer.id}`}
                                                    className="text-[#225175] hover:underline"
                                                >
                                                    {sample.customer.brand_name}
                                                </Link>
                                            ) : (
                                                '—'
                                            )}
                                            {sample.movements?.[0] ? (
                                                <span className="block text-xs text-muted-foreground">
                                                    {sample.movements[0].note}{' '}
                                                    {formatDate(
                                                        sample.movements[0]
                                                            .created_at,
                                                    )}
                                                </span>
                                            ) : null}
                                        </td>
                                        <td className="px-4 py-3">
                                            {sample.lab
                                                ? `${sample.lab.name}, ${sample.lab.city}`
                                                : (sample.location ?? '—')}
                                            {sample.awb ? (
                                                <span className="block text-xs text-muted-foreground">
                                                    {sample.courier}{' '}
                                                    {sample.awb}
                                                </span>
                                            ) : null}
                                        </td>
                                        <td className="px-4 py-3">
                                            {formatDate(sample.expected_on)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusCell
                                                value={sample.status}
                                                options={
                                                    catalog.sample_statuses ??
                                                    {}
                                                }
                                                disabled={!can.write}
                                                onChange={(nextStatus) =>
                                                    router.patch(
                                                        `/samples/${sample.id}`,
                                                        {
                                                            status: nextStatus,
                                                            condition:
                                                                sample.condition,
                                                            location:
                                                                sample.location,
                                                            courier:
                                                                sample.courier,
                                                            awb: sample.awb,
                                                            expected_on:
                                                                sample.expected_on?.slice(
                                                                    0,
                                                                    10,
                                                                ) ?? null,
                                                        },
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            />
                                        </td>
                                    </tr>
                                ))}
                                {visible.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="px-4 py-8 text-sm text-muted-foreground"
                                        >
                                            No samples logged yet.
                                        </td>
                                    </tr>
                                ) : null}
                            </tbody>
                        </table>
                    </Panel>
                )}

                {can.write ? (
                    <Panel className="p-4">
                        <h2 className="text-sm font-medium">Log a sample</h2>
                        <form
                            className="mt-3 grid gap-3 md:grid-cols-3"
                            onSubmit={create}
                        >
                            <Field label="Customer">
                                <SearchSelect
                                    name="customer_id"
                                    searchUrl="/customers/lookup"
                                    placeholder="Search the customer record"
                                    value={sampleCustomer}
                                    options={customers
                                        .filter(
                                            (item) =>
                                                String(item.id) ===
                                                sampleCustomer,
                                        )
                                        .map((item) => ({
                                            value: String(item.id),
                                            label: item.brand_name,
                                        }))}
                                    onChange={setSampleCustomer}
                                />
                            </Field>
                            <Field label="Project">
                                <SearchSelect
                                    name="project_id"
                                    placeholder="Search projects"
                                    emptyLabel="None"
                                    value={sampleProject}
                                    options={projects.map((project) => ({
                                        value: String(project.id),
                                        label: `${project.code} · ${project.name}`,
                                    }))}
                                    onChange={setSampleProject}
                                />
                            </Field>
                            <Field label="Laboratory">
                                <SearchSelect
                                    name="lab_id"
                                    placeholder="Search laboratories"
                                    emptyLabel="Not assigned"
                                    value={sampleLab}
                                    options={labs.map((lab) => ({
                                        value: String(lab.id),
                                        label: lab.name,
                                    }))}
                                    onChange={setSampleLab}
                                />
                            </Field>
                            <Field label="What was sent">
                                <input
                                    name="description"
                                    className={controlClass}
                                    required
                                    placeholder="Two sealed adaptors"
                                />
                            </Field>
                            <Field label="Status">
                                <SearchSelect
                                    name="status"
                                    placeholder="Search status"
                                    value={sampleStatus}
                                    options={Object.entries(
                                        catalog.sample_statuses ?? {},
                                    ).map(([value, label]) => ({
                                        value,
                                        label,
                                    }))}
                                    onChange={setSampleStatus}
                                />
                            </Field>
                            <Field label="Condition">
                                <SearchSelect
                                    name="condition"
                                    placeholder="Search condition"
                                    value={sampleCondition}
                                    options={Object.entries(
                                        catalog.sample_conditions,
                                    ).map(([value, label]) => ({
                                        value,
                                        label,
                                    }))}
                                    onChange={setSampleCondition}
                                />
                            </Field>
                            <Field label="Quantity">
                                <input
                                    name="quantity"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    defaultValue="1"
                                    className={controlClass}
                                    required
                                />
                            </Field>
                            <Field label="Location">
                                <input
                                    name="location"
                                    className={controlClass}
                                />
                            </Field>
                            <Field label="Expected">
                                <input
                                    name="expected_on"
                                    type="date"
                                    className={controlClass}
                                />
                            </Field>
                            <Field label="Courier">
                                <input
                                    name="courier"
                                    className={controlClass}
                                />
                            </Field>
                            <Field label="AWB">
                                <input name="awb" className={controlClass} />
                            </Field>
                            <div className="md:col-span-3">
                                <Button type="submit">Log sample</Button>
                            </div>
                        </form>
                    </Panel>
                ) : null}
            </Page>
        </>
    );
}

SamplesIndex.layout = {
    breadcrumbs: [{ title: 'Samples', href: '/samples' }],
};
