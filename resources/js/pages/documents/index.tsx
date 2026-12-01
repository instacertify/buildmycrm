import { Head, router, usePage } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Page, Panel, StatusPill } from '@/components/meridian/ui';
import { controlClass, formatDate, labelOf, useCan } from '@/lib/crm';

type Item = {
    id: number;
    name: string;
    received: boolean;
    required: boolean;
};

type RequestRow = {
    id: number;
    code: string;
    title: string;
    status: string;
    category: string | null;
    due_on: string | null;
    notes: string | null;
    customer?: { brand_name: string } | null;
    project?: { code: string } | null;
    items: Item[];
};

export default function DocumentsIndex({
    requests,
    customers,
    projects,
}: {
    requests: RequestRow[];
    customers: { id: number; brand_name: string }[];
    projects: { id: number; code: string; name: string; customer_id: number }[];
}) {
    const { catalog } = usePage().props;
    const can = useCan('customers');
    const [checklist, setChecklist] = useState(
        'GST certificate\nPAN\nBrand authorisation\nProduct photographs',
    );

    function create(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const items = checklist
            .split('\n')
            .map((line) => line.trim())
            .filter((line) => line !== '');
        router.post('/documents', {
            customer_id: data.get('customer_id'),
            project_id: data.get('project_id') || null,
            title: data.get('title'),
            category: data.get('category') || null,
            due_on: data.get('due_on') || null,
            notes: data.get('notes') || null,
            items,
        });
    }

    return (
        <>
            <Head title="Document requests" />
            <Page
                eyebrow="Customers"
                title="Document requests"
                description="Ask a customer for the file a scheme needs, then tick each document as it arrives."
            >
                <div className="grid gap-3">
                    {requests.map((request) => {
                        const received = request.items.filter(
                            (item) => item.received,
                        ).length;

                        return (
                            <Panel key={request.id} className="p-4">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <p className="font-mono text-[11px] text-muted-foreground">
                                            {request.code}
                                            {request.project
                                                ? ` · ${request.project.code}`
                                                : ''}
                                        </p>
                                        <h2 className="text-sm font-medium">
                                            {request.title}
                                        </h2>
                                        <p className="text-xs text-muted-foreground">
                                            {request.customer?.brand_name ??
                                                '—'}
                                            {request.category
                                                ? ` · ${request.category}`
                                                : ''}
                                            {request.due_on
                                                ? ` · due ${formatDate(request.due_on)}`
                                                : ''}
                                        </p>
                                    </div>
                                    <StatusPill
                                        value={request.status}
                                        label={`${labelOf(catalog.document_statuses, request.status)} · ${received}/${request.items.length}`}
                                    />
                                </div>
                                <ul className="mt-3 grid gap-2">
                                    {request.items.map((item) => (
                                        <li key={item.id}>
                                            <label className="flex items-center gap-2 text-sm">
                                                <input
                                                    type="checkbox"
                                                    checked={item.received}
                                                    disabled={!can.write}
                                                    onChange={() =>
                                                        router.patch(
                                                            `/document-items/${item.id}`,
                                                            {
                                                                received:
                                                                    !item.received,
                                                            },
                                                        )
                                                    }
                                                />
                                                <span
                                                    className={
                                                        item.received
                                                            ? 'text-muted-foreground line-through'
                                                            : ''
                                                    }
                                                >
                                                    {item.name}
                                                </span>
                                            </label>
                                        </li>
                                    ))}
                                </ul>
                            </Panel>
                        );
                    })}
                    {requests.length === 0 ? (
                        <Panel className="p-6 text-sm text-muted-foreground">
                            No document requests yet.
                        </Panel>
                    ) : null}
                </div>

                {can.write ? (
                    <Panel className="p-4">
                        <h2 className="text-sm font-medium">Ask for a file</h2>
                        <form
                            className="mt-3 grid gap-3 md:grid-cols-2"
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
                            <Field label="Title">
                                <input
                                    name="title"
                                    className={controlClass}
                                    required
                                    placeholder="BIS ISI documents"
                                />
                            </Field>
                            <Field label="Category">
                                <input
                                    name="category"
                                    className={controlClass}
                                    placeholder="BIS"
                                />
                            </Field>
                            <Field label="Due">
                                <input
                                    name="due_on"
                                    type="date"
                                    className={controlClass}
                                />
                            </Field>
                            <Field label="Checklist, one document per line">
                                <textarea
                                    className={`${controlClass} h-28 py-2`}
                                    value={checklist}
                                    onChange={(event) =>
                                        setChecklist(event.target.value)
                                    }
                                />
                            </Field>
                            <div className="md:col-span-2">
                                <Button type="submit">Open request</Button>
                            </div>
                        </form>
                    </Panel>
                ) : null}
            </Page>
        </>
    );
}

DocumentsIndex.layout = {
    breadcrumbs: [{ title: 'Document requests', href: '/documents' }],
};
