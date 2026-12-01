import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Field, Page, Panel, StatusPill } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { controlClass, formatDate, useCan } from '@/lib/crm';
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
    scheme: z.string().min(1),
    subtype: z.string().optional(),
    product: z.string().min(2),
    stage: z.string().min(1),
    owner_id: z.coerce.number().int().positive(),
});

export default function CertificationsIndex({
    certifications,
    customers,
    people,
}: {
    certifications: Cert[];
    customers: { id: number; brand_name: string }[];
    people: Person[];
}) {
    const { catalog, auth } = usePage().props;
    const can = useCan('certifications');
    const [scheme, setScheme] = useState('BIS');
    const [open, setOpen] = useState(false);
    const stages = catalog.cert_schemes[scheme]?.stages ?? {};
    const form = useForm<
        z.input<typeof schema>,
        unknown,
        z.output<typeof schema>
    >({
        resolver: zodResolver(schema),
        defaultValues: {
            customer_id: customers[0]?.id ?? 0,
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
                description="BIS, WPC, EPR and LMPC, each with the stage it is actually in."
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
                <div className="flex gap-3 overflow-x-auto pb-2">
                    {Object.entries(stages).map(([stage, label]) => (
                        <div key={stage} className="w-72 shrink-0">
                            <div className="mb-2">
                                <StatusPill value={stage} label={label} />
                            </div>
                            <div className="space-y-2">
                                {certifications
                                    .filter(
                                        (file) =>
                                            file.scheme === scheme &&
                                            file.stage === stage,
                                    )
                                    .map((file) => (
                                        <Panel key={file.id} className="p-3">
                                            <Link
                                                href={`/certifications/${file.id}`}
                                                className="font-medium"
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
                    ))}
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
                            router.post('/certifications', values),
                        )}
                    >
                        <Field label="Customer">
                            <select
                                className={controlClass}
                                {...form.register('customer_id')}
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
                        <Field label="Scheme">
                            <select
                                className={controlClass}
                                value={chosen}
                                onChange={(event) => {
                                    const next = event.target.value;
                                    const lists =
                                        catalog.service_documents[next] ?? {};
                                    const nextSubtype =
                                        Object.keys(lists).find(
                                            (key) => key !== '*',
                                        ) ?? '';
                                    const nextStages =
                                        catalog.cert_schemes[next]?.stages ??
                                        {};
                                    form.setValue('scheme', next);
                                    form.setValue('subtype', nextSubtype);
                                    form.setValue(
                                        'stage',
                                        Object.keys(nextStages)[0] ??
                                            'documents',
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
                        <Field label="Service">
                            <select
                                className={controlClass}
                                value={subtype}
                                onChange={(event) =>
                                    form.setValue('subtype', event.target.value)
                                }
                            >
                                {subtypes.map((key) => (
                                    <option key={key} value={key}>
                                        {key}
                                    </option>
                                ))}
                            </select>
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
                            <select
                                className={controlClass}
                                {...form.register('stage')}
                            >
                                {Object.entries(
                                    catalog.cert_schemes[chosen]?.stages ?? {},
                                ).map(([key, label]) => (
                                    <option key={key} value={key}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Owner">
                            <select
                                className={controlClass}
                                {...form.register('owner_id')}
                            >
                                {people.map((person) => (
                                    <option key={person.id} value={person.id}>
                                        {person.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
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
