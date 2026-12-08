import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, FilePlus2, FolderKanban } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { StageChevronBar, StatusCell } from '@/components/meridian/board-ui';
import { Field, Page, Panel, StatusPill } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { controlClass, formatDate, inr, labelOf, useCan } from '@/lib/crm';
import type { Person } from '@/types/crm';

type MiniQuote = {
    id: number;
    number: string;
    subject: string;
    status: string;
    total: string;
    issue_date: string | null;
    project_id: number | null;
};

type MiniProject = {
    id: number;
    code: string;
    name: string;
    status: string;
    priority: string;
};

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
    request_category: string | null;
    project_type: string | null;
    whatsapp: string | null;
    source_detail: string | null;
    notes: string | null;
    lost_reason: string | null;
    owner?: { name: string; title?: string | null } | null;
    customer?: {
        id: number;
        brand_name: string;
        code: string;
        status: string;
        projects?: MiniProject[];
        quotations?: MiniQuote[];
    } | null;
    quotations?: MiniQuote[];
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
    const canFinance = useCan('finance');
    const canProjects = useCan('projects');
    const note = useForm<z.infer<typeof noteSchema>>({
        resolver: zodResolver(noteSchema),
        defaultValues: { body: '' },
    });

    function patch(updates: Record<string, unknown>) {
        router.patch(
            `/leads/${lead.id}`,
            {
                company: lead.company,
                contact_name: lead.contact_name,
                email: lead.email,
                phone: lead.phone,
                source: lead.source,
                stage: lead.stage,
                estimated_value: Number(lead.estimated_value),
                owner_id: lead.owner_id,
                next_follow_up: lead.next_follow_up?.slice(0, 10) ?? null,
                city: lead.city,
                product_interest: lead.product_interest,
                notes: lead.notes,
                lost_reason: lead.lost_reason,
                ...updates,
            },
            { preserveScroll: true },
        );
    }

    const linkedQuotesMap = new Map<number, MiniQuote>();
    for (const quote of [
        ...(lead.quotations ?? []),
        ...(lead.customer?.quotations ?? []),
    ]) {
        linkedQuotesMap.set(quote.id, quote);
    }
    const linkedQuotes = Array.from(linkedQuotesMap.values());
    const linkedProjects = lead.customer?.projects ?? [];

    return (
        <>
            <Head title={lead.company} />
            <Page
                eyebrow={lead.city ?? 'Lead 360'}
                title={lead.company}
                description={lead.product_interest ?? 'No product noted yet.'}
                actions={
                    <>
                        {can.write && canFinance.write ? (
                            <Button
                                type="button"
                                className="gap-1.5"
                                onClick={() =>
                                    router.post(`/leads/${lead.id}/quote`)
                                }
                            >
                                <FilePlus2 className="size-4" />
                                Create quotation
                            </Button>
                        ) : null}
                        {can.write && !lead.customer_id ? (
                            <Button
                                type="button"
                                variant="outline"
                                className="gap-1.5"
                                onClick={() =>
                                    router.post(`/leads/${lead.id}/convert`)
                                }
                            >
                                <Building2 className="size-4" />
                                Convert to customer
                            </Button>
                        ) : null}
                        {lead.customer ? (
                            <Button
                                asChild
                                variant="outline"
                                className="gap-1.5"
                            >
                                <Link href={`/customers/${lead.customer.id}`}>
                                    <Building2 className="size-4" />
                                    {lead.customer.code}
                                </Link>
                            </Button>
                        ) : null}
                        {lead.customer && canProjects.write ? (
                            <Button
                                asChild
                                variant="outline"
                                className="gap-1.5"
                            >
                                <Link
                                    href={`/projects?new=1&customer=${lead.customer.id}`}
                                >
                                    <FolderKanban className="size-4" />
                                    New project
                                </Link>
                            </Button>
                        ) : null}
                    </>
                }
            >
                <Panel className="p-3">
                    <p className="mb-2 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                        Pipeline stage (click to advance)
                    </p>
                    <StageChevronBar
                        stages={catalog.lead_stages}
                        current={lead.stage}
                        disabled={!can.write}
                        onSelect={(stage) => patch({ stage })}
                    />
                </Panel>

                <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
                    <div className="space-y-4">
                        <Panel className="p-5">
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-semibold">
                                    Quotations linked to this deal
                                </p>
                                {can.write && canFinance.write ? (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() =>
                                            router.post(
                                                `/leads/${lead.id}/quote`,
                                            )
                                        }
                                    >
                                        + New quotation
                                    </Button>
                                ) : null}
                            </div>
                            {linkedQuotes.length === 0 ? (
                                <p className="mt-3 text-xs text-muted-foreground">
                                    No quotation prepared yet. Click Create
                                    quotation to launch the Instacertify format
                                    builder for this lead.
                                </p>
                            ) : (
                                <div className="mt-3 divide-y">
                                    {linkedQuotes.map((quote) => (
                                        <div
                                            key={quote.id}
                                            className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                                        >
                                            <div>
                                                <Link
                                                    href={`/finance/quotations/${quote.id}`}
                                                    className="font-mono text-xs font-semibold text-[#225175] hover:underline"
                                                >
                                                    {quote.number}
                                                </Link>
                                                <p className="font-medium">
                                                    {quote.subject}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className="font-mono text-xs font-semibold">
                                                    {inr(quote.total)}
                                                </span>
                                                <StatusPill
                                                    value={quote.status}
                                                    label={labelOf(
                                                        catalog.quote_statuses,
                                                        quote.status,
                                                    )}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Panel>

                        {linkedProjects.length > 0 ? (
                            <Panel className="p-5">
                                <p className="text-sm font-semibold">
                                    Customer projects
                                </p>
                                <div className="mt-3 divide-y">
                                    {linkedProjects.map((project) => (
                                        <Link
                                            key={project.id}
                                            href={`/projects/${project.id}`}
                                            className="flex items-center justify-between py-2.5 text-sm hover:text-[#225175]"
                                        >
                                            <div>
                                                <span className="font-mono text-xs text-muted-foreground">
                                                    {project.code}
                                                </span>
                                                <p className="font-medium">
                                                    {project.name}
                                                </p>
                                            </div>
                                            <StatusPill
                                                value={project.status}
                                                label={labelOf(
                                                    catalog.project_statuses,
                                                    project.status,
                                                )}
                                            />
                                        </Link>
                                    ))}
                                </div>
                            </Panel>
                        ) : null}

                        <Panel className="p-5">
                            <p className="text-sm font-semibold">
                                Activity timeline
                            </p>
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
                                        <p className="text-sm">
                                            {activity.body}
                                        </p>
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
                                        label="Log a call, meeting or follow-up note"
                                        error={
                                            note.formState.errors.body?.message
                                        }
                                    >
                                        <textarea
                                            className={`${controlClass} h-20 py-2`}
                                            placeholder="What happened on the call?"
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
                    </div>

                    <div className="space-y-3">
                        <Panel className="space-y-3 p-4 text-sm">
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                    Stage
                                </span>
                                <StatusCell
                                    value={lead.stage}
                                    options={catalog.lead_stages}
                                    disabled={!can.write}
                                    onChange={(stage) => patch({ stage })}
                                />
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    Deal value
                                </span>
                                <span className="font-mono font-semibold">
                                    {inr(lead.estimated_value)}
                                </span>
                            </div>
                            <div className="flex justify-between gap-3">
                                <span className="text-muted-foreground">
                                    Needs
                                </span>
                                <span className="text-right">
                                    {lead.request_category || '—'}
                                </span>
                            </div>
                            <div className="flex justify-between gap-3">
                                <span className="text-muted-foreground">
                                    Service
                                </span>
                                <span className="text-right">
                                    {lead.project_type ||
                                        lead.product_interest ||
                                        '—'}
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
                            {lead.source_detail ? (
                                <p className="text-xs text-muted-foreground">
                                    {lead.source_detail}
                                </p>
                            ) : null}
                            <div className="rounded-lg bg-[#f7fbfd] p-3 text-xs">
                                <p className="font-semibold text-foreground">
                                    {lead.contact_name}
                                </p>
                                {lead.email ? (
                                    <p className="text-muted-foreground">
                                        {lead.email}
                                    </p>
                                ) : null}
                                {lead.phone ? (
                                    <p className="text-muted-foreground">
                                        {lead.phone}
                                    </p>
                                ) : null}
                                {lead.whatsapp || lead.phone ? (
                                    <a
                                        className="mt-1 inline-block font-semibold text-[#007a47] hover:underline"
                                        href={`https://wa.me/${(lead.whatsapp || lead.phone || '').replace(/\D/g, '')}`}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        Open WhatsApp
                                    </a>
                                ) : null}
                            </div>
                            {can.write ? (
                                <>
                                    <Field label="Owner">
                                        <select
                                            className={controlClass}
                                            value={lead.owner_id}
                                            onChange={(event) =>
                                                patch({
                                                    owner_id: Number(
                                                        event.target.value,
                                                    ),
                                                })
                                            }
                                        >
                                            {people.map((person) => (
                                                <option
                                                    key={person.id}
                                                    value={person.id}
                                                >
                                                    {person.name}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>
                                    <Field label="Next follow-up">
                                        <Input
                                            type="date"
                                            defaultValue={
                                                lead.next_follow_up?.slice(
                                                    0,
                                                    10,
                                                ) ?? ''
                                            }
                                            onBlur={(event) =>
                                                patch({
                                                    next_follow_up:
                                                        event.target.value ||
                                                        null,
                                                })
                                            }
                                        />
                                    </Field>
                                </>
                            ) : (
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">
                                        Owner
                                    </span>
                                    <span>{lead.owner?.name}</span>
                                </div>
                            )}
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
        { title: 'Lead 360', href: '/leads' },
    ],
};
