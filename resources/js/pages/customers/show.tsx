import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
    BadgeCheck,
    FilePlus2,
    FileQuestion,
    FileText,
    FlaskConical,
    Folder,
    FolderKanban,
    Package,
} from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { StatusCell } from '@/components/meridian/board-ui';
import {
    ColorTile,
    Metric,
    Page,
    Panel,
    StatusPill,
} from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDate, inr, labelOf, useCan } from '@/lib/crm';

type Node = {
    id: number;
    parent_id: number | null;
    kind: string;
    name: string;
    size: number;
    mime: string | null;
    locked: boolean;
    created_at: string;
    uploader?: { name: string } | null;
};
type Customer = {
    id: number;
    code: string;
    legal_name: string;
    brand_name: string;
    gstin: string | null;
    pan?: string | null;
    industry: string | null;
    address_line: string | null;
    city: string | null;
    state: string | null;
    pin: string | null;
    website?: string | null;
    status: string;
    owner_id: number | null;
    since: string | null;
    notes: string | null;
    owner?: { name: string; title?: string | null } | null;
    contacts: {
        id: number;
        name: string;
        role: string | null;
        email: string | null;
        phone: string | null;
        is_primary: boolean;
    }[];
    drive_nodes: Node[];
    projects: { id: number; code: string; name: string; status: string }[];
    test_orders: {
        id: number;
        code: string;
        status: string;
        quoted_price: string;
        report_on: string | null;
        standard?: { code: string; title?: string } | null;
        lab?: { name: string } | null;
    }[];
    samples: {
        id: number;
        code: string;
        status: string;
        description: string;
        expected_on?: string | null;
        location?: string | null;
    }[];
    document_requests: {
        id: number;
        code: string;
        title: string;
        status: string;
        category: string | null;
        certification_id: number | null;
        items?: { id: number; name: string; received: boolean }[];
    }[];
    certifications: {
        id: number;
        code: string;
        scheme: string;
        product: string;
        stage: string;
    }[];
    quotations: {
        id: number;
        number: string;
        subject?: string;
        status: string;
        total: string;
        shared_at?: string | null;
        decided_at?: string | null;
        decision_note?: string | null;
        issue_date?: string | null;
    }[];
    invoices: {
        id: number;
        number: string;
        display_status: string;
        total: string;
        amount_paid: string;
    }[];
    activities: {
        id: number;
        body: string;
        created_at: string;
        user?: { name: string } | null;
    }[];
};

const contactSchema = z.object({
    name: z.string().min(2),
    role: z.string().optional(),
    email: z.union([z.literal(''), z.string().email()]),
    phone: z.string().optional(),
});

export default function CustomerShow({ customer }: { customer: Customer }) {
    const { catalog, auth } = usePage().props;
    const can = useCan('customers');
    const canFinance = useCan('finance');
    const canProjects = useCan('projects');
    const canTesting = useCan('testing');
    const canCerts = useCan('certifications');
    const [tab, setTab] = useState<
        'overview' | 'record' | 'drive' | 'work' | 'finance'
    >('overview');
    const folders = customer.drive_nodes.filter(
        (node) => node.kind === 'folder',
    );
    const [folderId, setFolderId] = useState<number>(folders[0]?.id ?? 0);
    const files = customer.drive_nodes.filter(
        (node) => node.parent_id === folderId,
    );
    const contact = useForm<z.infer<typeof contactSchema>>({
        resolver: zodResolver(contactSchema),
        defaultValues: { name: '', role: '', email: '', phone: '' },
    });
    const [folderName, setFolderName] = useState('');

    const quotedTotal = customer.quotations.reduce(
        (sum, q) => sum + Number(q.total || 0),
        0,
    );
    const outstanding = customer.invoices.reduce(
        (sum, inv) =>
            sum + Math.max(0, Number(inv.total) - Number(inv.amount_paid)),
        0,
    );
    const sharedQuotes = customer.quotations.filter(
        (quote) =>
            quote.shared_at ||
            ['sent', 'accepted', 'declined', 'revision'].includes(quote.status),
    );
    const customerActions = [
        ...customer.quotations
            .filter((quote) =>
                ['accepted', 'declined', 'revision'].includes(quote.status),
            )
            .map((quote) => ({
                id: `quote-${quote.id}`,
                when: quote.decided_at || quote.shared_at || quote.issue_date,
                text:
                    quote.status === 'accepted'
                        ? `Accepted ${quote.number}${quote.decision_note ? `: ${quote.decision_note}` : ''}`
                        : quote.status === 'revision'
                          ? `Asked to revise ${quote.number}${quote.decision_note ? `: ${quote.decision_note}` : ''}`
                          : `Disapproved ${quote.number}${quote.decision_note ? `: ${quote.decision_note}` : ''}`,
            })),
        ...customer.document_requests.flatMap((request) =>
            (request.items ?? [])
                .filter((item) => item.received)
                .map((item) => ({
                    id: `doc-${item.id}`,
                    when: null,
                    text: `Provided ${item.name} on ${request.code}`,
                })),
        ),
        ...customer.samples
            .filter((sample) => sample.status !== 'awaited')
            .map((sample) => ({
                id: `sample-${sample.id}`,
                when: sample.expected_on ?? null,
                text: `${sample.code} · ${sample.description} · ${labelOf(catalog.sample_statuses, sample.status)}`,
            })),
    ];

    function changeStatus(status: string) {
        router.patch(
            `/customers/${customer.id}`,
            {
                legal_name: customer.legal_name,
                brand_name: customer.brand_name,
                gstin: customer.gstin,
                pan: customer.pan ?? null,
                industry: customer.industry,
                address_line: customer.address_line,
                city: customer.city,
                state: customer.state,
                pin: customer.pin,
                website: customer.website ?? null,
                status,
                owner_id: customer.owner_id ?? auth.user?.id ?? 1,
                since: customer.since?.slice(0, 10) ?? null,
                notes: customer.notes,
            },
            { preserveScroll: true },
        );
    }

    return (
        <>
            <Head title={customer.brand_name} />
            <Page
                eyebrow={`Customer 360 · ${customer.code}`}
                title={customer.brand_name}
                description={customer.legal_name}
                actions={
                    <>
                        <StatusCell
                            value={customer.status}
                            options={catalog.customer_statuses}
                            disabled={!can.write}
                            onChange={changeStatus}
                        />
                        {canFinance.write ? (
                            <Button asChild size="sm" className="gap-1.5">
                                <Link
                                    href={`/finance/quotations/create?customer=${customer.id}`}
                                >
                                    <FilePlus2 className="size-4" />
                                    New quotation
                                </Link>
                            </Button>
                        ) : null}
                        {canProjects.write ? (
                            <Button
                                asChild
                                size="sm"
                                variant="outline"
                                className="gap-1.5"
                            >
                                <Link
                                    href={`/projects?new=1&customer=${customer.id}`}
                                >
                                    <FolderKanban className="size-4" />
                                    Project
                                </Link>
                            </Button>
                        ) : null}
                        {canTesting.write ? (
                            <Button
                                asChild
                                size="sm"
                                variant="outline"
                                className="gap-1.5"
                            >
                                <Link
                                    href={`/testing?new=1&customer=${customer.id}`}
                                >
                                    <FlaskConical className="size-4" />
                                    Book test
                                </Link>
                            </Button>
                        ) : null}
                        {canCerts.write ? (
                            <Button
                                asChild
                                size="sm"
                                variant="outline"
                                className="gap-1.5"
                            >
                                <Link
                                    href={`/certifications?new=1&customer=${customer.id}`}
                                >
                                    <BadgeCheck className="size-4" />
                                    Certification
                                </Link>
                            </Button>
                        ) : null}
                    </>
                }
            >
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Metric
                        label="Active engagements"
                        value={String(customer.projects.length)}
                        hint={`${customer.certifications.length} certifications · ${customer.test_orders.length} tests`}
                        accent="#225175"
                    />
                    <Metric
                        label="Quotations"
                        value={inr(quotedTotal)}
                        hint={`${customer.quotations.length} proposals filed`}
                        accent="#ef6a24"
                    />
                    <Metric
                        label="Balance due"
                        value={inr(outstanding)}
                        hint={`${customer.invoices.length} tax invoices`}
                        accent={outstanding > 0 ? '#fdab3d' : '#00c875'}
                    />
                    <Metric
                        label="Compliance desk"
                        value={`${customer.document_requests.length} docs`}
                        hint={`${customer.samples.length} samples tracked`}
                        accent="#a25ddc"
                    />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                        className="flex flex-wrap gap-2"
                        role="group"
                        aria-label="Customer sections"
                    >
                        {(
                            [
                                ['overview', 'Overview'],
                                [
                                    'record',
                                    `With the customer (${sharedQuotes.length + customerActions.length})`,
                                ],
                                [
                                    'work',
                                    `Work (${customer.projects.length + customer.test_orders.length + customer.certifications.length})`,
                                ],
                                [
                                    'finance',
                                    `Finance (${customer.quotations.length + customer.invoices.length})`,
                                ],
                                [
                                    'drive',
                                    `Drive (${customer.drive_nodes.length})`,
                                ],
                            ] as const
                        ).map(([item, label]) => (
                            <Button
                                key={item}
                                type="button"
                                size="sm"
                                aria-pressed={tab === item}
                                variant={tab === item ? 'default' : 'outline'}
                                onClick={() => setTab(item)}
                            >
                                {label}
                            </Button>
                        ))}
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {can.write ? (
                            <Button
                                asChild
                                size="sm"
                                variant="ghost"
                                className="gap-1.5 text-xs text-[#225175]"
                            >
                                <Link
                                    href={`/documents?customer=${customer.id}`}
                                >
                                    <FileQuestion className="size-3.5" />
                                    Request documents
                                </Link>
                            </Button>
                        ) : null}
                        {canTesting.write ? (
                            <Button
                                asChild
                                size="sm"
                                variant="ghost"
                                className="gap-1.5 text-xs text-[#225175]"
                            >
                                <Link href={`/samples?customer=${customer.id}`}>
                                    <Package className="size-3.5" />
                                    Log sample
                                </Link>
                            </Button>
                        ) : null}
                    </div>
                </div>

                {tab === 'overview' ? (
                    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
                        <div className="space-y-4">
                            <div>
                                <p className="mb-2 text-sm font-semibold">
                                    What is on this customer
                                </p>
                                <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                                    {customer.test_orders.map((order) => (
                                        <ColorTile
                                            key={`test-${order.id}`}
                                            href="/testing"
                                            tone={order.status}
                                            kicker={order.code}
                                            title={
                                                order.standard?.code ?? 'Test'
                                            }
                                            meta={`${labelOf(catalog.test_statuses, order.status)}${order.lab ? ` · ${order.lab.name}` : ''}`}
                                        />
                                    ))}
                                    {customer.certifications.map((file) => (
                                        <ColorTile
                                            key={`cert-${file.id}`}
                                            href={`/certifications/${file.id}`}
                                            tone={file.stage}
                                            kicker={file.code}
                                            title={file.product}
                                            meta={`${file.scheme} · ${labelOf(catalog.cert_schemes?.[file.scheme]?.stages ?? {}, file.stage)}`}
                                        />
                                    ))}
                                    {customer.samples.map((sample) => (
                                        <ColorTile
                                            key={`sample-${sample.id}`}
                                            href="/samples"
                                            tone={sample.status}
                                            kicker={sample.code}
                                            title={sample.description}
                                            meta={labelOf(
                                                catalog.sample_statuses,
                                                sample.status,
                                            )}
                                        />
                                    ))}
                                </div>
                                {customer.test_orders.length +
                                    customer.certifications.length +
                                    customer.samples.length ===
                                0 ? (
                                    <p className="text-sm text-muted-foreground">
                                        No test, certification, or sample is on
                                        this customer yet.
                                    </p>
                                ) : null}
                            </div>
                            <div className="grid gap-4 md:grid-cols-2">
                                <WorkList
                                    title="Quotations"
                                    rows={customer.quotations.map((quote) => ({
                                        href: `/finance/quotations/${quote.id}`,
                                        title: `${quote.number}${quote.subject ? ` · ${quote.subject}` : ''}`,
                                        meta: inr(quote.total),
                                        status: quote.status,
                                    }))}
                                />
                                <WorkList
                                    title="Projects"
                                    rows={customer.projects.map((project) => ({
                                        href: `/projects/${project.id}`,
                                        title: project.name,
                                        meta: project.code,
                                        status: project.status,
                                    }))}
                                />
                            </div>

                            <Panel className="p-4">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-semibold">
                                        People
                                    </p>
                                </div>
                                <div className="mt-3 divide-y">
                                    {customer.contacts.map((person) => (
                                        <div
                                            key={person.id}
                                            className="flex flex-wrap items-start justify-between gap-2 py-2 text-sm"
                                        >
                                            <div>
                                                <p className="font-medium">
                                                    {person.name}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {person.role}
                                                </p>
                                            </div>
                                            <p className="text-xs break-all text-muted-foreground sm:text-right">
                                                {person.email}
                                                <br />
                                                {person.phone}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                                {can.write ? (
                                    <form
                                        className="mt-3 grid gap-2 sm:grid-cols-2"
                                        onSubmit={contact.handleSubmit(
                                            (values) =>
                                                router.post(
                                                    `/customers/${customer.id}/contacts`,
                                                    {
                                                        ...values,
                                                        email:
                                                            values.email ||
                                                            null,
                                                    },
                                                    {
                                                        onSuccess: () =>
                                                            contact.reset(),
                                                    },
                                                ),
                                        )}
                                    >
                                        <Input
                                            aria-label="Contact name"
                                            placeholder="Name"
                                            {...contact.register('name')}
                                        />
                                        <Input
                                            aria-label="Contact role"
                                            placeholder="Role"
                                            {...contact.register('role')}
                                        />
                                        <Input
                                            aria-label="Contact email"
                                            placeholder="Email"
                                            {...contact.register('email')}
                                        />
                                        <Button type="submit" size="sm">
                                            Add contact
                                        </Button>
                                    </form>
                                ) : null}
                            </Panel>

                            <Panel className="p-4">
                                <p className="text-sm font-semibold">
                                    Recent on this account
                                </p>
                                <div className="mt-3 space-y-2">
                                    {customer.activities
                                        .slice(0, 8)
                                        .map((activity) => (
                                            <p
                                                key={activity.id}
                                                className="border-l-2 border-[#225175]/30 pl-3 text-sm"
                                            >
                                                <span className="text-muted-foreground">
                                                    {formatDate(
                                                        activity.created_at,
                                                    )}{' '}
                                                    ·{' '}
                                                    {activity.user?.name ??
                                                        'Desk'}{' '}
                                                    ·{' '}
                                                </span>
                                                {activity.body}
                                            </p>
                                        ))}
                                </div>
                            </Panel>
                        </div>
                        <Panel className="space-y-2.5 p-4 text-sm">
                            <p className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                                Account record
                            </p>
                            <p className="font-medium">{customer.industry}</p>
                            <p className="text-xs text-muted-foreground">
                                {customer.address_line}
                                <br />
                                {[customer.city, customer.state, customer.pin]
                                    .filter(Boolean)
                                    .join(', ')}
                            </p>
                            <p className="rounded bg-[#f7fbfd] px-2.5 py-1.5 font-mono text-xs">
                                GSTIN {customer.gstin ?? '—'}
                            </p>
                            <p className="text-xs">
                                <span className="text-muted-foreground">
                                    Owner:{' '}
                                </span>
                                {customer.owner?.name ?? '—'}
                            </p>
                            <p className="text-xs">
                                <span className="text-muted-foreground">
                                    Since:{' '}
                                </span>
                                {formatDate(customer.since)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {customer.notes}
                            </p>
                        </Panel>
                    </div>
                ) : null}

                {tab === 'record' ? (
                    <div className="grid gap-4 lg:grid-cols-2">
                        <Panel className="p-4">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-sm font-semibold">
                                        Quotations shared
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Proposals this customer has been sent,
                                        and what they decided.
                                    </p>
                                </div>
                                {canFinance.write ? (
                                    <Button asChild size="sm" variant="outline">
                                        <Link
                                            href={`/finance/quotations/create?customer=${customer.id}`}
                                        >
                                            + New quotation
                                        </Link>
                                    </Button>
                                ) : null}
                            </div>
                            {sharedQuotes.length === 0 ? (
                                <p className="mt-4 text-sm text-muted-foreground">
                                    Nothing has been shared yet. Drafts stay on
                                    the finance tab until they are sent.
                                </p>
                            ) : (
                                <div className="mt-3 divide-y">
                                    {sharedQuotes.map((quote) => (
                                        <div
                                            key={quote.id}
                                            className="py-3 text-sm"
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <Link
                                                    href={`/finance/quotations/${quote.id}`}
                                                    className="font-mono text-xs font-semibold text-[#225175] hover:underline"
                                                >
                                                    {quote.number}
                                                </Link>
                                                <StatusPill
                                                    value={quote.status}
                                                    label={labelOf(
                                                        catalog.quote_statuses,
                                                        quote.status,
                                                    )}
                                                />
                                                <span className="font-mono font-semibold">
                                                    {inr(quote.total)}
                                                </span>
                                            </div>
                                            <p className="mt-1">
                                                {quote.subject}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {quote.shared_at
                                                    ? `Shared ${formatDate(quote.shared_at)}`
                                                    : `Issued ${formatDate(quote.issue_date ?? null)}`}
                                                {quote.decided_at
                                                    ? ` · Decided ${formatDate(quote.decided_at)}`
                                                    : ''}
                                            </p>
                                            {quote.decision_note ? (
                                                <p className="mt-1 text-xs">
                                                    {quote.decision_note}
                                                </p>
                                            ) : null}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Panel>
                        <Panel className="p-4">
                            <p className="text-sm font-semibold">
                                What this customer did
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Decisions, papers they provided, and samples
                                that moved past awaited.
                            </p>
                            {customerActions.length === 0 ? (
                                <p className="mt-4 text-sm text-muted-foreground">
                                    No customer action recorded yet.
                                </p>
                            ) : (
                                <div className="mt-3 space-y-2">
                                    {customerActions.map((action) => (
                                        <p
                                            key={action.id}
                                            className="border-l-2 border-[#00c875] pl-3 text-sm"
                                        >
                                            {action.when ? (
                                                <span className="text-muted-foreground">
                                                    {formatDate(action.when)}{' '}
                                                    ·{' '}
                                                </span>
                                            ) : null}
                                            {action.text}
                                        </p>
                                    ))}
                                </div>
                            )}
                            <p className="mt-5 text-sm font-semibold">
                                Desk activity
                            </p>
                            <div className="mt-3 space-y-2">
                                {customer.activities
                                    .slice(0, 12)
                                    .map((activity) => (
                                        <p
                                            key={activity.id}
                                            className="border-l-2 border-[#225175]/30 pl-3 text-sm"
                                        >
                                            <span className="text-muted-foreground">
                                                {formatDate(
                                                    activity.created_at,
                                                )}{' '}
                                                ·{' '}
                                                {activity.user?.name ?? 'Desk'}{' '}
                                                ·{' '}
                                            </span>
                                            {activity.body}
                                        </p>
                                    ))}
                            </div>
                        </Panel>
                    </div>
                ) : null}

                {tab === 'drive' ? (
                    <Panel className="grid min-h-96 md:grid-cols-[240px_1fr]">
                        <div className="border-b p-3 md:border-r md:border-b-0">
                            <p className="px-2 pb-2 text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                                Drive
                            </p>
                            {folders.map((folder) => (
                                <button
                                    key={folder.id}
                                    type="button"
                                    onClick={() => setFolderId(folder.id)}
                                    className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm ${folder.id === folderId ? 'bg-[#225175]/10 font-medium text-[#225175]' : ''}`}
                                >
                                    <Folder className="size-4" /> {folder.name}
                                </button>
                            ))}
                            {can.write ? (
                                <form
                                    className="mt-3 flex gap-2 px-1"
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        router.post(
                                            `/customers/${customer.id}/drive/folders`,
                                            {
                                                name: folderName,
                                                parent_id: folderId || null,
                                            },
                                        );
                                        setFolderName('');
                                    }}
                                >
                                    <Input
                                        value={folderName}
                                        onChange={(event) =>
                                            setFolderName(event.target.value)
                                        }
                                        placeholder="New folder"
                                    />
                                </form>
                            ) : null}
                        </div>
                        <div className="p-4">
                            <div className="mb-4 flex items-center justify-between">
                                <p className="text-sm font-medium">
                                    {
                                        folders.find(
                                            (folder) => folder.id === folderId,
                                        )?.name
                                    }
                                </p>
                                {can.write ? (
                                    <form>
                                        <Input
                                            type="file"
                                            className="max-w-56"
                                            onChange={(event) => {
                                                const file =
                                                    event.target.files?.[0];
                                                if (file) {
                                                    router.post(
                                                        `/customers/${customer.id}/drive/files`,
                                                        {
                                                            folder_id: folderId,
                                                            file,
                                                        },
                                                        { forceFormData: true },
                                                    );
                                                }
                                            }}
                                        />
                                    </form>
                                ) : null}
                            </div>
                            <div className="divide-y">
                                {files.map((file) => (
                                    <div
                                        key={file.id}
                                        className="flex items-center justify-between py-2 text-sm"
                                    >
                                        <div className="flex items-center gap-2">
                                            {file.kind === 'folder' ? (
                                                <Folder className="size-4" />
                                            ) : (
                                                <FileText className="size-4" />
                                            )}
                                            {file.kind === 'file' ? (
                                                <a
                                                    className="font-medium"
                                                    href={`/drive/${file.id}/download`}
                                                >
                                                    {file.name}
                                                </a>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setFolderId(file.id)
                                                    }
                                                >
                                                    {file.name}
                                                </button>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                            <span>
                                                {file.kind === 'file'
                                                    ? `${Math.ceil(file.size / 1024)} KB`
                                                    : ''}
                                            </span>
                                            <span>
                                                {formatDate(file.created_at)}
                                            </span>
                                            {can.write && !file.locked ? (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.delete(
                                                            `/drive/${file.id}`,
                                                        )
                                                    }
                                                >
                                                    Remove
                                                </button>
                                            ) : null}
                                        </div>
                                    </div>
                                ))}
                                {files.length === 0 ? (
                                    <p className="py-8 text-sm text-muted-foreground">
                                        This folder is empty. Drop a report,
                                        artwork file or the signed quotation
                                        here.
                                    </p>
                                ) : null}
                            </div>
                        </div>
                    </Panel>
                ) : null}

                {tab === 'work' ? (
                    <div className="grid gap-4 lg:grid-cols-2">
                        <WorkList
                            title="Projects"
                            rows={customer.projects.map((project) => ({
                                href: `/projects/${project.id}`,
                                title: project.name,
                                meta: project.code,
                                status: project.status,
                            }))}
                        />
                        <WorkList
                            title="Testing"
                            rows={customer.test_orders.map((order) => ({
                                href: '/testing',
                                title: `${order.code} · ${order.standard?.code ?? ''}`,
                                meta: order.lab?.name ?? '',
                                status: order.status,
                            }))}
                        />
                        <WorkList
                            title="Reports"
                            rows={customer.test_orders
                                .filter(
                                    (order) =>
                                        order.report_on ||
                                        order.status === 'issued' ||
                                        order.status === 'closed',
                                )
                                .map((order) => {
                                    const filed = customer.drive_nodes.find(
                                        (node) =>
                                            node.kind === 'file' &&
                                            node.name ===
                                                `${order.code}-report.pdf`,
                                    );
                                    return {
                                        href: filed
                                            ? `/drive/${filed.id}/download`
                                            : '/testing',
                                        title: order.code,
                                        meta: order.report_on
                                            ? `Issued ${formatDate(order.report_on)}`
                                            : (order.standard?.code ?? ''),
                                        status: order.status,
                                    };
                                })}
                        />
                        <WorkList
                            title="Samples"
                            rows={customer.samples.map((sample) => ({
                                href: '/samples',
                                title: sample.code,
                                meta: sample.description,
                                status: sample.status,
                            }))}
                        />
                        <WorkList
                            title="Document requests"
                            rows={customer.document_requests.map((request) => ({
                                href: request.certification_id
                                    ? `/certifications/${request.certification_id}`
                                    : '/documents',
                                title: request.title,
                                meta: request.items
                                    ? `${request.items.filter((item) => item.received).length} of ${request.items.length} on the customer`
                                    : (request.category ?? request.code),
                                status: request.status,
                            }))}
                        />
                        <WorkList
                            title="Certifications"
                            rows={customer.certifications.map((file) => ({
                                href: `/certifications/${file.id}`,
                                title: file.product,
                                meta: `${file.scheme} · ${file.code}`,
                                status: file.stage,
                            }))}
                        />
                    </div>
                ) : null}

                {tab === 'finance' ? (
                    <div className="grid gap-4 lg:grid-cols-2">
                        <Panel className="p-4">
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-semibold">
                                    Quotations
                                </p>
                                {canFinance.write ? (
                                    <Button asChild size="sm" variant="outline">
                                        <Link
                                            href={`/finance/quotations/create?customer=${customer.id}`}
                                        >
                                            + New quotation
                                        </Link>
                                    </Button>
                                ) : null}
                            </div>
                            {customer.quotations.length === 0 ? (
                                <p className="mt-3 text-sm text-muted-foreground">
                                    No quotation on file yet.
                                </p>
                            ) : null}
                            {customer.quotations.map((quote) => {
                                const filed = customer.drive_nodes.find(
                                    (node) =>
                                        node.kind === 'file' &&
                                        node.name === `${quote.number}.pdf`,
                                );
                                return (
                                    <div key={quote.id} className="mt-3">
                                        <Link
                                            href={`/finance/quotations/${quote.id}`}
                                            className="flex items-center justify-between text-sm"
                                        >
                                            <span className="font-mono font-medium text-[#225175]">
                                                {quote.number}
                                            </span>
                                            <StatusPill
                                                value={quote.status}
                                                label={labelOf(
                                                    catalog.quote_statuses,
                                                    quote.status,
                                                )}
                                            />
                                            <span className="font-mono font-semibold">
                                                {inr(quote.total)}
                                            </span>
                                        </Link>
                                        {filed ? (
                                            <a
                                                href={`/drive/${filed.id}/download`}
                                                className="text-xs text-[#225175] hover:underline"
                                            >
                                                On this customer&apos;s drive
                                            </a>
                                        ) : null}
                                    </div>
                                );
                            })}
                        </Panel>
                        <Panel className="p-4">
                            <p className="text-sm font-semibold">Invoices</p>
                            {customer.invoices.length === 0 ? (
                                <p className="mt-3 text-sm text-muted-foreground">
                                    Nothing issued yet.
                                </p>
                            ) : null}
                            {customer.invoices.map((invoice) => (
                                <div
                                    key={invoice.id}
                                    className="mt-3 flex items-center justify-between text-sm"
                                >
                                    <span className="font-mono">
                                        {invoice.number}
                                    </span>
                                    <StatusPill
                                        value={invoice.display_status}
                                        label={labelOf(
                                            catalog.invoice_statuses,
                                            invoice.display_status,
                                        )}
                                    />
                                    <span className="font-mono">
                                        {inr(
                                            Number(invoice.total) -
                                                Number(invoice.amount_paid),
                                        )}
                                    </span>
                                </div>
                            ))}
                        </Panel>
                    </div>
                ) : null}
            </Page>
        </>
    );
}

function WorkList({
    title,
    rows,
}: {
    title: string;
    rows: { href: string; title: string; meta: string; status: string }[];
}) {
    const { catalog } = usePage().props;
    const maps = {
        ...catalog.project_statuses,
        ...catalog.test_statuses,
        ...catalog.quote_statuses,
        ...catalog.document_statuses,
        ...catalog.sample_statuses,
        ...catalog.cert_schemes.BIS.stages,
    };

    return (
        <Panel className="p-4">
            <p className="text-sm font-semibold">{title}</p>
            <div className="mt-3 space-y-3">
                {rows.map((row) => (
                    <Link
                        key={row.href + row.title}
                        href={row.href}
                        className="block rounded-lg p-1.5 transition hover:bg-[#f7fbfd]"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-medium">{row.title}</p>
                            <StatusPill
                                value={row.status}
                                label={labelOf(maps, row.status)}
                            />
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {row.meta}
                        </p>
                    </Link>
                ))}
                {rows.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        Nothing filed yet.
                    </p>
                ) : null}
            </div>
        </Panel>
    );
}

CustomerShow.layout = {
    breadcrumbs: [
        { title: 'Customers', href: '/customers' },
        { title: 'Customer 360', href: '/customers' },
    ],
};
