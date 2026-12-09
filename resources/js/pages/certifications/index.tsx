import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { statusColor } from '@/components/meridian/board-ui';
import { fieldValue, SearchSelect } from '@/components/meridian/search-select';
import { CaptureBlock, Field, Page, Panel } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { formatDate, useCan } from '@/lib/crm';
import type { Person } from '@/types/crm';

type Cert = {
    id: number;
    code: string;
    scheme: string;
    subtype: string | null;
    product: string;
    stage: string;
    application_no: string | null;
    expires_on: string | null;
    customer?: { brand_name: string } | null;
    owner?: { name: string } | null;
};

const schema = z.object({
    customer_id: z.coerce.number().int().positive(),
    project_id: z.string().optional(),
    scheme: z.string().min(1),
    subtype: z.string().optional(),
    product: z.string().min(2),
    stage: z.string().min(1),
    owner_id: z.coerce.number().int().positive(),
});

export default function CertificationsIndex({
    certifications,
    customers,
    projects,
    people,
}: {
    certifications: Cert[];
    customers: { id: number; brand_name: string }[];
    projects: { id: number; code: string; name: string; customer_id: number }[];
    people: Person[];
}) {
    const { catalog, auth } = usePage().props;
    const can = useCan('certifications');
    const params =
        typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search)
            : new URLSearchParams();
    const initialCustomer = Number(params.get('customer') || 0);
    const initialProject = params.get('project') ?? '';
    const [scheme, setScheme] = useState('BIS');
    const [open, setOpen] = useState(params.get('new') === '1');
    const stages = catalog.cert_schemes[scheme]?.stages ?? {};
    const form = useForm<
        z.input<typeof schema>,
        unknown,
        z.output<typeof schema>
    >({
        resolver: zodResolver(schema),
        defaultValues: {
            customer_id: initialCustomer || customers[0]?.id || 0,
            project_id: initialProject,
            scheme: 'BIS',
            subtype: 'CRS',
            product: '',
            stage: 'documents',
            owner_id: auth.user?.id ?? people[0]?.id ?? 1,
        },
    });
    const chosen = form.watch('scheme');
    const subtype = form.watch('subtype') ?? '';
    const serviceLists = catalog.service_documents[chosen] ?? {};
    const subtypes = Object.keys(serviceLists).filter((key) => key !== '*');
    const documentList = serviceLists[subtype] ?? serviceLists['*'] ?? [];

    return (
        <>
            <Head title="Certifications" />
            <Page
                eyebrow="Laboratory"
                title="Certification files"
                description="A certification file belongs to the client's project. BIS, WPC, EPR and LMPC each keep the stage they are actually in."
                actions={
                    can.write ? (
                        <Button type="button" onClick={() => setOpen(true)}>
                            Open a file
                        </Button>
                    ) : null
                }
            >
                <div className="flex gap-2">
                    {Object.keys(catalog.cert_schemes).map((key) => (
                        <Button
                            key={key}
                            type="button"
                            size="sm"
                            variant={scheme === key ? 'default' : 'outline'}
                            onClick={() => setScheme(key)}
                        >
                            {catalog.cert_schemes[key].label}
                        </Button>
                    ))}
                </div>
                <div className="flex gap-4 overflow-x-auto pb-3">
                    {Object.entries(stages).map(([stage, label]) => {
                        const tone = statusColor(stage);
                        const files = certifications.filter(
                            (file) =>
                                file.scheme === scheme && file.stage === stage,
                        );
                        return (
                            <div
                                key={stage}
                                className="flex w-96 shrink-0 flex-col rounded-xl border border-[#e6e8ec] bg-[#f7f8fa]"
                            >
                                <div
                                    className={`flex items-center justify-between gap-3 rounded-t-xl px-4 py-3 ${tone.bg} ${tone.text}`}
                                >
                                    <span className="text-xs font-bold tracking-wide uppercase">
                                        {label}
                                    </span>
                                    <span className="rounded-full bg-black/15 px-1.5 py-0.5 text-[10px] font-semibold">
                                        {files.length}
                                    </span>
                                </div>
                                <div className="space-y-3 p-3">
                                    {files.map((file) => (
                                        <Panel
                                            key={file.id}
                                            className="space-y-2 p-4"
                                            style={{
                                                borderLeftWidth: '3px',
                                                borderLeftColor: tone.hex,
                                            }}
                                        >
                                            <Link
                                                href={`/certifications/${file.id}`}
                                                className="font-medium hover:text-[#225175]"
                                            >
                                                {file.product}
                                            </Link>
                                            <p className="text-xs text-muted-foreground">
                                                {file.customer?.brand_name} ·{' '}
                                                {file.code}
                                            </p>
                                            <p className="mt-2 text-xs">
                                                {file.application_no ??
                                                    'No application number'}{' '}
                                                · {formatDate(file.expires_on)}
                                            </p>
                                        </Panel>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </Page>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>New certification file</DialogTitle>
                    </DialogHeader>
                    <form
                        className="grid gap-3"
                        onSubmit={form.handleSubmit((values) =>
                            router.post('/certifications', {
                                ...values,
                                project_id: values.project_id || null,
                            }),
                        )}
                    >
                        <CaptureBlock
                            tone="blue"
                            title="Client"
                            columns={false}
                        >
                            <Field label="Customer">
                                <SearchSelect
                                    searchUrl="/customers/lookup"
                                    placeholder="Search the customer record"
                                    value={fieldValue(
                                        form.watch('customer_id'),
                                    )}
                                    options={customers
                                        .filter(
                                            (item) =>
                                                String(item.id) ===
                                                String(
                                                    form.watch('customer_id'),
                                                ),
                                        )
                                        .map((item) => ({
                                            value: String(item.id),
                                            label: item.brand_name,
                                        }))}
                                    onChange={(next) =>
                                        form.setValue('customer_id', next)
                                    }
                                />
                            </Field>
                            <Field label="Project for this client">
                                <SearchSelect
                                    placeholder="Search projects"
                                    emptyLabel="None yet"
                                    value={fieldValue(form.watch('project_id'))}
                                    options={projects
                                        .filter(
                                            (project) =>
                                                project.customer_id ===
                                                Number(
                                                    form.watch('customer_id'),
                                                ),
                                        )
                                        .map((project) => ({
                                            value: String(project.id),
                                            label: `${project.code} · ${project.name}`,
                                        }))}
                                    onChange={(next) =>
                                        form.setValue('project_id', next)
                                    }
                                />
                            </Field>
                        </CaptureBlock>
                        <CaptureBlock
                            tone="green"
                            title="Certification"
                            columns={false}
                        >
                            <Field label="Scheme">
                                <SearchSelect
                                    placeholder="Search schemes"
                                    value={chosen}
                                    options={Object.entries(
                                        catalog.cert_schemes,
                                    ).map(([value, item]) => ({
                                        value,
                                        label: item.label,
                                    }))}
                                    onChange={(next) => {
                                        const lists =
                                            catalog.service_documents[next] ??
                                            {};
                                        const nextSubtype =
                                            Object.keys(lists).find(
                                                (key) => key !== '*',
                                            ) ?? '';
                                        const nextStages =
                                            catalog.cert_schemes[next]
                                                ?.stages ?? {};
                                        form.setValue('scheme', next);
                                        form.setValue('subtype', nextSubtype);
                                        form.setValue(
                                            'stage',
                                            Object.keys(nextStages)[0] ??
                                                'documents',
                                        );
                                    }}
                                />
                            </Field>
                            <Field label="Service">
                                <SearchSelect
                                    placeholder="Search services"
                                    value={subtype}
                                    options={subtypes.map((key) => ({
                                        value: key,
                                        label: key,
                                    }))}
                                    onChange={(next) =>
                                        form.setValue('subtype', next)
                                    }
                                />
                                <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                                    {documentList.map((name) => (
                                        <li key={name}>{name}</li>
                                    ))}
                                </ul>
                            </Field>
                            <Field
                                label="Product"
                                error={form.formState.errors.product?.message}
                            >
                                <Input {...form.register('product')} />
                            </Field>
                            <Field label="Stage">
                                <SearchSelect
                                    placeholder="Search stage"
                                    value={form.watch('stage')}
                                    options={Object.entries(
                                        catalog.cert_schemes[chosen]?.stages ??
                                            {},
                                    ).map(([value, label]) => ({
                                        value,
                                        label,
                                    }))}
                                    onChange={(next) =>
                                        form.setValue('stage', next)
                                    }
                                />
                            </Field>
                            <Field label="Owner">
                                <SearchSelect
                                    placeholder="Search owner"
                                    value={fieldValue(form.watch('owner_id'))}
                                    options={people.map((person) => ({
                                        value: String(person.id),
                                        label: person.name,
                                    }))}
                                    onChange={(next) =>
                                        form.setValue('owner_id', next)
                                    }
                                />
                            </Field>
                        </CaptureBlock>
                        <Button type="submit">Open file</Button>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

CertificationsIndex.layout = {
    breadcrumbs: [{ title: 'Certifications', href: '/certifications' }],
};
