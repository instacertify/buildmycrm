import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Field, Page, Panel, StatusPill } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import { controlClass, formatDate, inr, labelOf, useCan } from '@/lib/crm';
import type { Person } from '@/types/crm';

type Lead = {
    id: number;
    company: string;
    contact_name: string;
    email: string | null;
    phone: string | null;
    source: string;
    stage: string;
    estimated_value: string;
    owner_id: number;
    customer_id: number | null;
    next_follow_up: string | null;
    city: string | null;
    product_interest: string | null;
    notes: string | null;
    lost_reason: string | null;
    owner?: { name: string; title?: string | null } | null;
    customer?: { id: number; brand_name: string; code: string } | null;
    activities: {
        id: number;
        type: string;
        body: string;
        created_at: string;
        user?: { name: string } | null;
    }[];
};

const noteSchema = z.object({ body: z.string().min(2) });

export default function LeadShow({
    lead,
    people,
}: {
    lead: Lead;
    people: Person[];
}) {
    const { catalog } = usePage().props;
    const can = useCan('leads');
    const note = useForm<z.infer<typeof noteSchema>>({
        resolver: zodResolver(noteSchema),
        defaultValues: { body: '' },
    });

    function patch(stage: string) {
        router.patch(`/leads/${lead.id}`, {
            company: lead.company,
            contact_name: lead.contact_name,
            email: lead.email,
            phone: lead.phone,
            source: lead.source,
            stage,
            estimated_value: Number(lead.estimated_value),
            owner_id: lead.owner_id,
            next_follow_up: lead.next_follow_up,
            city: lead.city,
            product_interest: lead.product_interest,
            notes: lead.notes,
            lost_reason: lead.lost_reason,
        });
    }

    return (
        <>
            <Head title={lead.company} />
            <Page
                eyebrow={lead.city ?? 'Lead'}
                title={lead.company}
                description={lead.product_interest ?? 'No product noted yet.'}
                actions={
                    can.write && !lead.customer_id ? (
                        <Button
                            type="button"
                            onClick={() =>
                                router.post(`/leads/${lead.id}/convert`)
                            }
                        >
                            Convert to customer
                        </Button>
                    ) : lead.customer ? (
                        <Button asChild variant="outline">
                            <Link href={`/customers/${lead.customer.id}`}>
                                Open {lead.customer.code}
                            </Link>
                        </Button>
                    ) : null
                }
            >
                <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
                    <Panel className="p-5">
                        <p className="text-sm font-medium">Conversation</p>
                        <div className="mt-4 space-y-4">
                            {lead.activities.map((activity) => (
                                <div
                                    key={activity.id}
                                    className="border-l-2 border-[#225175]/40 pl-3"
                                >
                                    <p className="text-xs text-muted-foreground">
                                        {activity.user?.name} ·{' '}
                                        {formatDate(activity.created_at)} ·{' '}
                                        {activity.type}
                                    </p>
                                    <p className="text-sm">{activity.body}</p>
                                </div>
                            ))}
                        </div>
                        {can.write ? (
                            <form
                                className="mt-5 grid gap-2"
                                onSubmit={note.handleSubmit((values) => {
                                    router.post(
                                        `/leads/${lead.id}/notes`,
                                        values,
                                        { onSuccess: () => note.reset() },
                                    );
                                })}
                            >
                                <Field
                                    label="Add a note"
                                    error={note.formState.errors.body?.message}
                                >
                                    <textarea
                                        className={`${controlClass} h-20 py-2`}
                                        {...note.register('body')}
                                    />
                                </Field>
                                <Button
                                    type="submit"
                                    size="sm"
                                    className="w-fit"
                                >
                                    Add note
                                </Button>
                            </form>
                        ) : null}
                    </Panel>
                    <div className="space-y-3">
                        <Panel className="space-y-3 p-4 text-sm">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    Stage
                                </span>
                                <StatusPill
                                    value={lead.stage}
                                    label={labelOf(
                                        catalog.lead_stages,
                                        lead.stage,
                                    )}
                                />
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    Value
                                </span>
                                <span className="font-mono">
                                    {inr(lead.estimated_value)}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    Source
                                </span>
                                <span>
                                    {labelOf(catalog.lead_sources, lead.source)}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    Follow-up
                                </span>
                                <span>{formatDate(lead.next_follow_up)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    Owner
                                </span>
                                <span>{lead.owner?.name}</span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {lead.contact_name}
                                <br />
                                {lead.email}
                                <br />
                                {lead.phone}
                            </p>
                            {can.write ? (
                                <Field label="Move stage">
                                    <select
                                        className={controlClass}
                                        value={lead.stage}
                                        onChange={(event) =>
                                            patch(event.target.value)
                                        }
                                    >
                                        {Object.entries(
                                            catalog.lead_stages,
                                        ).map(([key, label]) => (
                                            <option key={key} value={key}>
                                                {label}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                            ) : null}
                            <p className="text-xs text-muted-foreground">
                                Owners on the desk:{' '}
                                {people
                                    .map((person) => person.name)
                                    .slice(0, 3)
                                    .join(', ')}
                            </p>
                        </Panel>
                    </div>
                </div>
            </Page>
        </>
    );
}

LeadShow.layout = {
    breadcrumbs: [
        { title: 'Leads', href: '/leads' },
        { title: 'Record', href: '/leads' },
    ],
};
