import { Head, Link, router, usePage } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';
import {
    BoardGroup,
    MonthGrid,
    ProgressBar,
} from '@/components/meridian/board-ui';
import { Field, Page, Panel, StatusPill } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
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
    customer?: { id: number; brand_name: string } | null;
    project?: { code: string } | null;
    certification?: {
        id: number;
        code: string;
        scheme: string;
        subtype: string | null;
    } | null;
    items: Item[];
};
type CertificationOption = {
    id: number;
    code: string;
    customer_id: number;
    scheme: string;
    subtype: string | null;
    product: string;
    document_request_exists: boolean;
};

function linesFor(
    documents: Record<string, Record<string, string[]>>,
    scheme: string,
    subtype: string,
): string {
    const group = documents[scheme] ?? {};

    return (group[subtype] ?? group['*'] ?? []).join('\n');
}

export default function DocumentsIndex({
    requests,
    customers,
    projects,
    certifications,
}: {
    requests: RequestRow[];
    customers: { id: number; brand_name: string }[];
    projects: { id: number; code: string; name: string; customer_id: number }[];
    certifications: CertificationOption[];
}) {
    const { catalog } = usePage().props;
    const can = useCan('customers');
    const initialCustomer =
        typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search).get('customer')
            : null;
    const [customerId, setCustomerId] = useState(
        initialCustomer || String(customers[0]?.id ?? ''),
    );
    const [scheme, setScheme] = useState('BIS');
    const [subtype, setSubtype] = useState('CRS');
    const [certificationId, setCertificationId] = useState('');
    const [checklist, setChecklist] = useState(
        linesFor(catalog.service_documents, 'BIS', 'CRS'),
    );
    const subtypes = Object.keys(
        catalog.service_documents[scheme] ?? {},
    ).filter((key) => key !== '*');
    const [mode, setMode] = useState<'board' | 'calendar' | 'list'>('board');
    const shown = requests.filter(
        (request) =>
            !initialCustomer ||
            String(request.customer?.id ?? '') === initialCustomer,
    );
    const openCertifications = certifications.filter(
        (file) =>
            String(file.customer_id) === customerId &&
            !file.document_request_exists,
    );

    function create(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const items = checklist
            .split('\n')
            .map((line) => line.trim())
            .filter((line) => line !== '');
        router.post('/documents', {
            customer_id: customerId,
            project_id: data.get('project_id') || null,
            certification_id: certificationId || null,
            title: data.get('title'),
            category: `${scheme} ${subtype}`.trim(),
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
                description="Checklists stay on the customer. Mark each paper as it arrives, and the customer record keeps what they provided."
                actions={
                    <div className="flex rounded-lg border bg-card p-0.5">
                        {(
                            [
                                ['board', 'Board'],
                                ['calendar', 'Calendar'],
                                ['list', 'Checklists'],
                            ] as const
                        ).map(([key, label]) => (
                            <Button
                                key={key}
                                type="button"
                                size="sm"
                                variant={mode === key ? 'default' : 'ghost'}
                                onClick={() => setMode(key)}
                            >
                                {label}
                            </Button>
                        ))}
                    </div>
                }
            >
                {mode === 'calendar' ? (
                    <MonthGrid
                        entries={shown
                            .filter((request) => request.due_on)
                            .map((request) => ({
                                id: String(request.id),
                                date: request.due_on ?? '',
                                title: request.title,
                                meta: request.customer?.brand_name,
                                href: request.customer
                                    ? `/customers/${request.customer.id}`
                                    : '/documents',
                                tone: request.status,
                            }))}
                    />
                ) : mode === 'board' ? (
                    <div className="space-y-4">
                        {Object.entries(catalog.document_statuses).map(
                            ([status, label]) => {
                                const rows = shown.filter(
                                    (request) => request.status === status,
                                );
                                if (rows.length === 0) return null;

                                return (
                                    <BoardGroup
                                        key={status}
                                        title={label}
                                        statusKey={status}
                                        count={rows.length}
                                    >
                                        <div className="grid gap-3 p-3 md:grid-cols-2">
                                            {rows.map((request) => {
                                                const received =
                                                    request.items.filter(
                                                        (item) => item.received,
                                                    ).length;

                                                return (
                                                    <div
                                                        key={request.id}
                                                        className="rounded-lg border p-3"
                                                    >
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div>
                                                                <p className="font-mono text-[11px] text-muted-foreground">
                                                                    {
                                                                        request.code
                                                                    }
                                                                </p>
                                                                <p className="text-sm font-medium">
                                                                    {
                                                                        request.title
                                                                    }
                                                                </p>
                                                                {request.customer ? (
                                                                    <Link
                                                                        href={`/customers/${request.customer.id}`}
                                                                        className="text-xs text-[#225175] hover:underline"
                                                                    >
                                                                        {
                                                                            request
                                                                                .customer
                                                                                .brand_name
                                                                        }
                                                                    </Link>
                                                                ) : null}
                                                            </div>
                                                            <p className="text-xs text-muted-foreground">
                                                                {request.due_on
                                                                    ? formatDate(
                                                                          request.due_on,
                                                                      )
                                                                    : 'No due date'}
                                                            </p>
                                                        </div>
                                                        <div className="mt-2">
                                                            <ProgressBar
                                                                done={received}
                                                                total={
                                                                    request
                                                                        .items
                                                                        .length
                                                                }
                                                            />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </BoardGroup>
                                );
                            },
                        )}
                    </div>
                ) : (
                    <div className="grid gap-3">
                        {shown.map((request) => {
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
                                                {request.customer ? (
                                                    <Link
                                                        href={`/customers/${request.customer.id}`}
                                                        className="underline"
                                                    >
                                                        {
                                                            request.customer
                                                                .brand_name
                                                        }
                                                    </Link>
                                                ) : (
                                                    '—'
                                                )}
                                                {request.certification
                                                    ? ` · ${request.certification.scheme}${request.certification.subtype ? ` ${request.certification.subtype}` : ''}`
                                                    : request.category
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
                        {shown.length === 0 ? (
                            <Panel className="p-6 text-sm text-muted-foreground">
                                No document requests yet.
                            </Panel>
                        ) : null}
                    </div>
                )}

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
                                    value={customerId}
                                    onChange={(event) => {
                                        setCustomerId(event.target.value);
                                        setCertificationId('');
                                    }}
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
                            <Field label="Certification">
                                <select
                                    className={controlClass}
                                    value={certificationId}
                                    onChange={(event) => {
                                        const next = event.target.value;
                                        setCertificationId(next);
                                        const file = certifications.find(
                                            (item) => String(item.id) === next,
                                        );
                                        if (!file) {
                                            return;
                                        }
                                        setScheme(file.scheme);
                                        setSubtype(file.subtype ?? '');
                                        setChecklist(
                                            linesFor(
                                                catalog.service_documents,
                                                file.scheme,
                                                file.subtype ?? '',
                                            ),
                                        );
                                    }}
                                >
                                    <option value="">
                                        Not tied to a file yet
                                    </option>
                                    {openCertifications.map((file) => (
                                        <option key={file.id} value={file.id}>
                                            {file.code} · {file.scheme}{' '}
                                            {file.subtype} · {file.product}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field label="Service">
                                <select
                                    className={controlClass}
                                    value={scheme}
                                    onChange={(event) => {
                                        const next = event.target.value;
                                        const nextSubtype =
                                            Object.keys(
                                                catalog.service_documents[
                                                    next
                                                ] ?? {},
                                            ).find((key) => key !== '*') ?? '';
                                        setScheme(next);
                                        setSubtype(nextSubtype);
                                        setChecklist(
                                            linesFor(
                                                catalog.service_documents,
                                                next,
                                                nextSubtype,
                                            ),
                                        );
                                    }}
                                >
                                    {Object.entries(catalog.cert_schemes).map(
                                        ([key, item]) => (
                                            <option key={key} value={key}>
                                                {item.label}
                                            </option>
                                        ),
                                    )}
                                </select>
                            </Field>
                            <Field label="Kind">
                                <select
                                    className={controlClass}
                                    value={subtype}
                                    onChange={(event) => {
                                        setSubtype(event.target.value);
                                        setChecklist(
                                            linesFor(
                                                catalog.service_documents,
                                                scheme,
                                                event.target.value,
                                            ),
                                        );
                                    }}
                                >
                                    {subtypes.map((key) => (
                                        <option key={key} value={key}>
                                            {key}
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
                                    {projects
                                        .filter(
                                            (project) =>
                                                String(project.customer_id) ===
                                                customerId,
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
                            <Field label="Title">
                                <input
                                    name="title"
                                    className={controlClass}
                                    required
                                    placeholder="BIS ISI documents"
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
