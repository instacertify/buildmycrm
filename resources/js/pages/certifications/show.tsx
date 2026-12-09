import { Head, Link, router, usePage } from '@inertiajs/react';
import { StageChevronBar } from '@/components/meridian/board-ui';
import { SearchSelect } from '@/components/meridian/search-select';
import { Page, Panel, StatusPill } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import { formatDate, inr, labelOf, useCan } from '@/lib/crm';
import type { Person } from '@/types/crm';

type Step = { id: number; title: string; done: boolean; stage_key: string };
type DocumentItem = {
    id: number;
    name: string;
    received: boolean;
    file_name?: string | null;
    drive_node_id?: number | null;
};
type DocumentList = {
    id: number;
    code: string;
    status: string;
    share_url?: string | null;
    items: DocumentItem[];
};
type Cert = {
    id: number;
    code: string;
    scheme: string;
    subtype: string | null;
    product: string;
    stage: string;
    application_no: string | null;
    authority: string | null;
    filed_on: string | null;
    granted_on: string | null;
    expires_on: string | null;
    fee: string;
    notes: string | null;
    owner_id: number;
    customer?: { id: number; brand_name: string } | null;
    owner?: { name: string } | null;
    steps: Step[];
    document_request?: DocumentList | null;
};

export default function CertificationShow({
    certification,
}: {
    certification: Cert;
    people: Person[];
}) {
    const { catalog } = usePage().props;
    const can = useCan('certifications');
    const stages = catalog.cert_schemes[certification.scheme]?.stages ?? {};
    const documents = certification.document_request;

    return (
        <>
            <Head title={certification.code} />
            <Page
                eyebrow={`${certification.scheme} · ${certification.code}`}
                title={certification.product}
                description={certification.subtype ?? ''}
                actions={
                    certification.customer ? (
                        <Button asChild variant="outline">
                            <Link
                                href={`/customers/${certification.customer.id}`}
                            >
                                {certification.customer.brand_name}
                            </Link>
                        </Button>
                    ) : null
                }
            >
                <Panel className="p-3">
                    <p className="mb-2 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                        Certification stages (click to update)
                    </p>
                    <StageChevronBar
                        stages={stages}
                        current={certification.stage}
                        disabled={!can.write}
                        onSelect={(stage) =>
                            router.patch(
                                `/certifications/${certification.id}`,
                                {
                                    stage,
                                    application_no:
                                        certification.application_no,
                                    authority: certification.authority,
                                    filed_on: certification.filed_on,
                                    granted_on: certification.granted_on,
                                    expires_on: certification.expires_on,
                                    fee: Number(certification.fee || 0),
                                    owner_id: certification.owner_id,
                                    notes: certification.notes,
                                },
                            )
                        }
                    />
                </Panel>
                <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
                    <div className="space-y-4">
                        <Panel className="p-4">
                            <p className="text-sm font-medium">Workflow</p>
                            <div className="mt-4 space-y-2">
                                {certification.steps.map((step) => (
                                    <label
                                        key={step.id}
                                        className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                                    >
                                        <span
                                            className={
                                                step.done
                                                    ? 'text-muted-foreground line-through'
                                                    : ''
                                            }
                                        >
                                            {step.title}
                                        </span>
                                        <input
                                            type="checkbox"
                                            checked={step.done}
                                            disabled={!can.write}
                                            onChange={(event) =>
                                                router.patch(
                                                    `/certification-steps/${step.id}`,
                                                    {
                                                        done: event.target
                                                            .checked,
                                                    },
                                                )
                                            }
                                        />
                                    </label>
                                ))}
                            </div>
                        </Panel>
                        <Panel className="p-4">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-sm font-medium">
                                        Documents for this service
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {certification.scheme}
                                        {certification.subtype
                                            ? ` ${certification.subtype}`
                                            : ''}{' '}
                                        has its own list
                                        {documents
                                            ? `, filed on the customer as ${documents.code}`
                                            : ''}
                                        . The customer uploads through the share
                                        link, and the files stay on the customer
                                        record.
                                    </p>
                                </div>
                                {documents ? (
                                    <StatusPill
                                        value={documents.status}
                                        label={`${documents.items.filter((item) => item.received).length}/${documents.items.length}`}
                                    />
                                ) : null}
                            </div>
                            {documents?.share_url ? (
                                <p className="mt-3 text-sm">
                                    <a
                                        href={documents.share_url}
                                        className="font-medium text-[#0c2340] underline"
                                    >
                                        Customer upload link
                                    </a>
                                </p>
                            ) : null}
                            <ul className="mt-3 grid gap-2">
                                {documents?.items.map((item) => (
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
                                            {item.drive_node_id &&
                                            item.file_name ? (
                                                <a
                                                    href={`/drive/${item.drive_node_id}/download`}
                                                    className="text-xs text-[#0c2340] underline"
                                                >
                                                    {item.file_name}
                                                </a>
                                            ) : null}
                                        </label>
                                    </li>
                                ))}
                            </ul>
                        </Panel>
                    </div>
                    <Panel className="space-y-3 p-4 text-sm">
                        <StatusPill
                            value={certification.stage}
                            label={labelOf(stages, certification.stage)}
                        />
                        {can.write ? (
                            <SearchSelect
                                placeholder="Search stage"
                                value={certification.stage}
                                options={Object.entries(stages).map(
                                    ([value, label]) => ({
                                        value,
                                        label,
                                    }),
                                )}
                                onChange={(next) =>
                                    router.patch(
                                        `/certifications/${certification.id}`,
                                        {
                                            stage: next,
                                            application_no:
                                                certification.application_no,
                                            authority: certification.authority,
                                            filed_on: certification.filed_on,
                                            granted_on:
                                                certification.granted_on,
                                            expires_on:
                                                certification.expires_on,
                                            fee: certification.fee,
                                            notes: certification.notes,
                                            owner_id: certification.owner_id,
                                        },
                                    )
                                }
                            />
                        ) : null}
                        <p>Application {certification.application_no ?? '—'}</p>
                        <p>Authority {certification.authority ?? '—'}</p>
                        <p>Filed {formatDate(certification.filed_on)}</p>
                        <p>Granted {formatDate(certification.granted_on)}</p>
                        <p>Expires {formatDate(certification.expires_on)}</p>
                        <p className="font-mono">
                            Fee {inr(certification.fee)}
                        </p>
                        <p>Owner {certification.owner?.name}</p>
                        <p className="text-xs text-muted-foreground">
                            {certification.notes}
                        </p>
                    </Panel>
                </div>
            </Page>
        </>
    );
}

CertificationShow.layout = {
    breadcrumbs: [
        { title: 'Certifications', href: '/certifications' },
        { title: 'File', href: '/certifications' },
    ],
};
