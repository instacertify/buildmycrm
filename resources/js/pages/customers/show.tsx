import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { FileText, Folder } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Page, Panel, StatusPill } from '@/components/meridian/ui';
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
    industry: string | null;
    address_line: string | null;
    city: string | null;
    state: string | null;
    pin: string | null;
    status: string;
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
        standard?: { code: string } | null;
        lab?: { name: string } | null;
    }[];
    samples: {
        id: number;
        code: string;
        status: string;
        description: string;
    }[];
    document_requests: {
        id: number;
        code: string;
        title: string;
        status: string;
        category: string | null;
        certification_id: number | null;
    }[];
    certifications: {
        id: number;
        code: string;
        scheme: string;
        product: string;
        stage: string;
    }[];
    quotations: { id: number; number: string; status: string; total: string }[];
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
    const { catalog } = usePage().props;
    const can = useCan('customers');
    const [tab, setTab] = useState<'overview' | 'drive' | 'work' | 'finance'>(
        'overview',
    );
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

    return (
        <>
            <Head title={customer.brand_name} />
            <Page
                eyebrow={customer.code}
                title={customer.brand_name}
                description={customer.legal_name}
                actions={
                    <StatusPill
                        value={customer.status}
                        label={labelOf(
                            catalog.customer_statuses,
                            customer.status,
                        )}
                    />
                }
            >
                <div className="flex flex-wrap gap-2">
                    {(['overview', 'drive', 'work', 'finance'] as const).map(
                        (item) => (
                            <Button
                                key={item}
                                type="button"
                                size="sm"
                                variant={tab === item ? 'default' : 'outline'}
                                onClick={() => setTab(item)}
                                className="capitalize"
                            >
                                {item}
                            </Button>
                        ),
                    )}
                </div>

                {tab === 'overview' ? (
                    <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
                        <div className="space-y-4">
                            <Panel className="p-4">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-medium">
                                        People
                                    </p>
                                </div>
                                <div className="mt-3 divide-y">
                                    {customer.contacts.map((person) => (
                                        <div
                                            key={person.id}
                                            className="flex justify-between py-2 text-sm"
                                        >
                                            <div>
                                                <p className="font-medium">
                                                    {person.name}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {person.role}
                                                </p>
                                            </div>
                                            <p className="text-xs text-muted-foreground">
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
                                            placeholder="Name"
                                            {...contact.register('name')}
                                        />
                                        <Input
                                            placeholder="Role"
                                            {...contact.register('role')}
                                        />
                                        <Input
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
                                <p className="text-sm font-medium">
                                    Recent on this account
                                </p>
                                <div className="mt-3 space-y-2">
                                    {customer.activities
                                        .slice(0, 8)
                                        .map((activity) => (
                                            <p
                                                key={activity.id}
                                                className="text-sm"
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
                        <Panel className="space-y-2 p-4 text-sm">
                            <p className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                                Record
                            </p>
                            <p>{customer.industry}</p>
                            <p>
                                {customer.address_line}
                                <br />
                                {[customer.city, customer.state, customer.pin]
                                    .filter(Boolean)
                                    .join(', ')}
                            </p>
                            <p className="font-mono text-xs">
                                GSTIN {customer.gstin ?? '—'}
                            </p>
                            <p>Owner {customer.owner?.name}</p>
                            <p>Since {formatDate(customer.since)}</p>
                            <p className="text-xs text-muted-foreground">
                                {customer.notes}
                            </p>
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
                                    className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm ${folder.id === folderId ? 'bg-[#225175]/10 text-[#225175]' : ''}`}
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
                                meta: request.category ?? request.code,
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
                            <p className="text-sm font-medium">Quotations</p>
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
                                            <span className="font-mono">
                                                {quote.number}
                                            </span>
                                            <StatusPill
                                                value={quote.status}
                                                label={labelOf(
                                                    catalog.quote_statuses,
                                                    quote.status,
                                                )}
                                            />
                                            <span className="font-mono">
                                                {inr(quote.total)}
                                            </span>
                                        </Link>
                                        {filed ? (
                                            <a
                                                href={`/drive/${filed.id}/download`}
                                                className="text-xs text-[#225175]"
                                            >
                                                On this customer's drive
                                            </a>
                                        ) : null}
                                    </div>
                                );
                            })}
                        </Panel>
                        <Panel className="p-4">
                            <p className="text-sm font-medium">Invoices</p>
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
        ...catalog.cert_schemes.BIS.stages,
    };

    return (
        <Panel className="p-4">
            <p className="text-sm font-medium">{title}</p>
            <div className="mt-3 space-y-3">
                {rows.map((row) => (
                    <Link
                        key={row.href + row.title}
                        href={row.href}
                        className="block"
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
        { title: 'Record', href: '/customers' },
    ],
};
