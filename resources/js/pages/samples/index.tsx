import { Head, router, usePage } from '@inertiajs/react';
import { type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Page, Panel, StatusPill } from '@/components/meridian/ui';
import { controlClass, formatDate, labelOf, useCan } from '@/lib/crm';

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
    customer?: { brand_name: string } | null;
    project?: { code: string } | null;
    lab?: { name: string; city: string } | null;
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
                description="Where each customer's sample is: awaited, in the office, with the courier, or at the partner laboratory."
            >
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
                                <th className="px-4 py-2 font-medium">Where</th>
                                <th className="px-4 py-2 font-medium">
                                    Expected
                                </th>
                                <th className="px-4 py-2 font-medium">
                                    Status
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {samples.map((sample) => (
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
                                        {sample.customer?.brand_name ?? '—'}
                                    </td>
                                    <td className="px-4 py-3">
                                        {sample.lab
                                            ? `${sample.lab.name}, ${sample.lab.city}`
                                            : (sample.location ?? '—')}
                                        {sample.awb ? (
                                            <span className="block text-xs text-muted-foreground">
                                                {sample.courier} {sample.awb}
                                            </span>
                                        ) : null}
                                    </td>
                                    <td className="px-4 py-3">
                                        {formatDate(sample.expected_on)}
                                    </td>
                                    <td className="px-4 py-3">
                                        <StatusPill
                                            value={sample.status}
                                            label={labelOf(
                                                catalog.sample_statuses,
                                                sample.status,
                                            )}
                                        />
                                        {can.write ? (
                                            <select
                                                className={`${controlClass} mt-2`}
                                                defaultValue={sample.status}
                                                onChange={(event) =>
                                                    router.patch(
                                                        `/samples/${sample.id}`,
                                                        {
                                                            status: event.target
                                                                .value,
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
                                                    )
                                                }
                                            >
                                                {Object.entries(
                                                    catalog.sample_statuses ??
                                                        {},
                                                ).map(([value, label]) => (
                                                    <option
                                                        key={value}
                                                        value={value}
                                                    >
                                                        {label}
                                                    </option>
                                                ))}
                                            </select>
                                        ) : null}
                                    </td>
                                </tr>
                            ))}
                            {samples.length === 0 ? (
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

                {can.write ? (
                    <Panel className="p-4">
                        <h2 className="text-sm font-medium">Log a sample</h2>
                        <form
                            className="mt-3 grid gap-3 md:grid-cols-3"
                            onSubmit={create}
                        >
                            <Field label="Customer">
                                <select
                                    name="customer_id"
                                    className={controlClass}
                                    required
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
                                    name="project_id"
                                    className={controlClass}
                                >
                                    <option value="">None</option>
                                    {projects.map((project) => (
                                        <option
                                            key={project.id}
                                            value={project.id}
                                        >
                                            {project.code} · {project.name}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field label="Laboratory">
                                <select name="lab_id" className={controlClass}>
                                    <option value="">Not assigned</option>
                                    {labs.map((lab) => (
                                        <option key={lab.id} value={lab.id}>
                                            {lab.name}
                                        </option>
                                    ))}
                                </select>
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
                                <select
                                    name="status"
                                    className={controlClass}
                                    defaultValue="awaited"
                                >
                                    {Object.entries(
                                        catalog.sample_statuses ?? {},
                                    ).map(([value, label]) => (
                                        <option key={value} value={value}>
                                            {label}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field label="Condition">
                                <select
                                    name="condition"
                                    className={controlClass}
                                    defaultValue="pending"
                                >
                                    {Object.entries(
                                        catalog.sample_conditions,
                                    ).map(([value, label]) => (
                                        <option key={value} value={value}>
                                            {label}
                                        </option>
                                    ))}
                                </select>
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
