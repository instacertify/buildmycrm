import { Head, Link, router, usePage } from '@inertiajs/react';
import { Page, Panel, StatusPill } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import { controlClass, formatDate, inr, labelOf, useCan } from '@/lib/crm';
import type { Person } from '@/types/crm';

type Step = { id: number; title: string; done: boolean; stage_key: string };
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
                <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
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
                                                { done: event.target.checked },
                                            )
                                        }
                                    />
                                </label>
                            ))}
                        </div>
                    </Panel>
                    <Panel className="space-y-3 p-4 text-sm">
                        <StatusPill
                            value={certification.stage}
                            label={labelOf(stages, certification.stage)}
                        />
                        {can.write ? (
                            <select
                                className={controlClass}
                                value={certification.stage}
                                onChange={(event) =>
                                    router.patch(
                                        `/certifications/${certification.id}`,
                                        {
                                            stage: event.target.value,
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
                            >
                                {Object.entries(stages).map(([key, label]) => (
                                    <option key={key} value={key}>
                                        {label}
                                    </option>
                                ))}
                            </select>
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
