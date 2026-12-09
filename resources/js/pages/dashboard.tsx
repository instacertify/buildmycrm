import { Head, Link, router, usePage } from '@inertiajs/react';
import { type ReactNode } from 'react';
import {
    BadgeCheck,
    FilePlus2,
    FlaskConical,
    FolderKanban,
    Sparkles,
} from 'lucide-react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { statusColor } from '@/components/meridian/board-ui';
import { Metric, Page, Panel, StatusPill } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import { formatDate, inr, labelOf, useCan } from '@/lib/crm';

type Attention = {
    kind: string;
    title: string;
    meta: string;
    href: string;
    tone: string;
};
type Rate = {
    key: string;
    label: string;
    part: number;
    whole: number;
    percent: number | null;
    detail: string;
    href: string;
    money: boolean;
};
type Month = { month: string; invoiced: number; collected: number };
type Pipeline = { stage: string; total: number; value: number };
type LabLoad = {
    id: number;
    name: string;
    city: string;
    open_tests_count: number;
};
type Reminder = {
    id: number;
    title: string;
    kind: string;
    href: string | null;
    due_on: string;
};
type Activity = {
    id: number;
    body: string;
    created_at: string;
    user?: { name: string } | null;
    customer?: { brand_name: string } | null;
};
type BenchItem = {
    id: number;
    title: string;
    meta: string;
    status: string;
    due: string | null;
    href?: string;
};
type BenchPerson = {
    id: number;
    name: string;
    title: string | null;
    accent: string;
    tests: BenchItem[];
    tasks: BenchItem[];
};

export default function Dashboard({
    metrics,
    rates,
    months,
    pipeline,
    attention,
    labs,
    reminders,
    activity,
    bench,
    canDispatch,
}: {
    metrics: {
        pipeline: number;
        open_leads: number;
        open_tests: number;
        outstanding: number;
        overdue_invoices: number;
        expiring_certs: number;
        formats: number;
        open_samples: number;
        open_documents: number;
        website_leads: number;
    };
    rates: Rate[];
    months: Month[];
    pipeline: Pipeline[];
    attention: Attention[];
    labs: LabLoad[];
    reminders: Reminder[];
    activity: Activity[];
    bench: BenchPerson[];
    canDispatch: boolean;
}) {
    const { auth, catalog } = usePage().props;
    const canLeads = useCan('leads');
    const canFinance = useCan('finance');
    const canProjects = useCan('projects');
    const canTesting = useCan('testing');
    const canCerts = useCan('certifications');
    const maxLab = Math.max(...labs.map((lab) => lab.open_tests_count), 1);
    const leadTotal = pipeline.reduce((sum, row) => sum + row.total, 0);

    return (
        <>
            <Head title="Dashboard" />
            <Page
                eyebrow="Desk"
                title={`${auth.user?.name?.split(' ')[0] ?? 'Hello'}, here is the desk.`}
                description="What needs a person today, then the book, the money, and who is carrying the work."
            >
                <section className="flex flex-wrap items-center gap-2">
                    {canFinance.write ? (
                        <Button asChild size="sm" className="gap-1.5">
                            <Link href="/finance/quotations/create">
                                <FilePlus2 className="size-4" />
                                New quotation
                            </Link>
                        </Button>
                    ) : null}
                    {canLeads.write ? (
                        <Button
                            asChild
                            size="sm"
                            variant="outline"
                            className="gap-1.5"
                        >
                            <Link href="/leads?new=1">
                                <Sparkles className="size-4" />
                                New lead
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
                            <Link href="/projects?new=1">
                                <FolderKanban className="size-4" />
                                New project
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
                            <Link href="/testing?new=1">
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
                            <Link href="/certifications?new=1">
                                <BadgeCheck className="size-4" />
                                Certification
                            </Link>
                        </Button>
                    ) : null}
                    {canDispatch ? (
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => router.post('/reminders/dispatch')}
                        >
                            Run reminder sweep
                        </Button>
                    ) : null}
                </section>

                <Band
                    title="Today"
                    hint="Follow-ups, reports, certificates, and collections that need someone now."
                >
                    <Panel className="p-4">
                        {attention.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Nothing is late. The board is clear.
                            </p>
                        ) : (
                            <ul className="grid gap-2 md:grid-cols-2">
                                {attention.map((item) => (
                                    <li
                                        key={`${item.kind}-${item.title}-${item.meta}`}
                                    >
                                        <Link
                                            href={item.href}
                                            className="flex h-full items-start justify-between gap-3 rounded-lg border border-[#e6e8ec] bg-white p-3 hover:text-[#225175]"
                                        >
                                            <div className="min-w-0">
                                                <p className="text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
                                                    {item.kind}
                                                </p>
                                                <p className="truncate text-sm font-medium">
                                                    {item.title}
                                                </p>
                                            </div>
                                            <StatusPill
                                                value={item.tone}
                                                label={item.meta}
                                            />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Panel>
                </Band>

                <Band
                    title="The book"
                    hint="Pipeline, laboratory work, money still out, and certificates closing in."
                >
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <Link href="/leads" className="block h-full">
                            <Metric
                                label="Open pipeline"
                                value={inr(metrics.pipeline)}
                                hint={`${metrics.open_leads} leads still in play`}
                                accent="#579bfc"
                            />
                        </Link>
                        <Link href="/testing" className="block h-full">
                            <Metric
                                label="Tests in motion"
                                value={String(metrics.open_tests)}
                                hint="Allocated to partner laboratories"
                                accent="#a25ddc"
                            />
                        </Link>
                        <Link href="/finance" className="block h-full">
                            <Metric
                                label="To collect"
                                value={inr(metrics.outstanding)}
                                hint={`${metrics.overdue_invoices} invoices overdue`}
                                accent={
                                    metrics.overdue_invoices > 0
                                        ? '#e2445c'
                                        : '#00c875'
                                }
                            />
                        </Link>
                        <Link href="/certifications" className="block h-full">
                            <Metric
                                label="Certificates closing in"
                                value={String(metrics.expiring_certs)}
                                hint="Expiring inside 45 days"
                                accent="#fdab3d"
                            />
                        </Link>
                    </div>
                </Band>

                <Band
                    title="In the works"
                    hint="Formats ready to price, samples, documents, and enquiries from the site."
                >
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <Link href="/library" className="block h-full">
                            <Metric
                                label="Quote formats"
                                value={String(metrics.formats)}
                                hint="Library ready to price"
                                accent="#ef6a24"
                            />
                        </Link>
                        <Link href="/samples" className="block h-full">
                            <Metric
                                label="Open samples"
                                value={String(metrics.open_samples)}
                                hint="Not yet reported or discarded"
                                accent="#0086c0"
                            />
                        </Link>
                        <Link href="/documents" className="block h-full">
                            <Metric
                                label="Document requests"
                                value={String(metrics.open_documents)}
                                hint="Still waiting on a customer"
                                accent="#00a0b0"
                            />
                        </Link>
                        <Link href="/leads" className="block h-full">
                            <Metric
                                label="Website leads"
                                value={String(metrics.website_leads)}
                                hint="Open enquiries from the site"
                                accent="#00c875"
                            />
                        </Link>
                    </div>
                </Band>

                <Band
                    title="How the desk is converting"
                    hint="Each figure is the share of the records it comes from. A dash means there is nothing to measure yet."
                >
                    <Panel className="p-5">
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            {rates.map((rate) => (
                                <Link
                                    key={rate.key}
                                    href={rate.href}
                                    className="flex h-full min-h-32 flex-col rounded-xl border border-[#e6e8ec] bg-white p-4 focus-visible:ring-2 focus-visible:ring-[#0c2340]/20 focus-visible:outline-none"
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <p className="min-w-0 text-sm leading-5 font-medium">
                                            {rate.label}
                                        </p>
                                        <p className="shrink-0 text-2xl leading-none font-semibold tabular-nums">
                                            {rate.percent === null
                                                ? '—'
                                                : `${rate.percent}%`}
                                        </p>
                                    </div>
                                    <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#f4f6f8]">
                                        <div
                                            className="h-full rounded-full bg-[#225175]"
                                            style={{
                                                width: `${rate.percent ?? 0}%`,
                                            }}
                                        />
                                    </div>
                                    <p className="mt-auto pt-3 text-sm leading-5 text-muted-foreground">
                                        {rate.whole === 0
                                            ? 'Nothing recorded yet'
                                            : rate.money
                                              ? `${inr(rate.part)} of ${inr(rate.whole)} ${rate.detail}`
                                              : `${rate.part} of ${rate.whole} ${rate.detail}`}
                                    </p>
                                </Link>
                            ))}
                        </div>
                    </Panel>
                </Band>

                <Band
                    title="Money and the pipeline"
                    hint="What was billed, what was collected, and where the leads sit."
                >
                    <div className="grid items-start gap-4 xl:grid-cols-2">
                        <Panel className="p-4">
                            <div className="mb-3">
                                <p className="text-sm font-semibold">
                                    Invoiced and collected
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    Six months, Indian rupees
                                </p>
                            </div>
                            <div className="h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={months}>
                                        <CartesianGrid
                                            vertical={false}
                                            stroke="#e7ebf0"
                                        />
                                        <XAxis
                                            dataKey="month"
                                            tickLine={false}
                                            axisLine={false}
                                            fontSize={12}
                                        />
                                        <YAxis
                                            tickLine={false}
                                            axisLine={false}
                                            fontSize={12}
                                            tickFormatter={(value: number) =>
                                                `${Math.round(value / 1000)}k`
                                            }
                                        />
                                        <Tooltip
                                            formatter={(value) =>
                                                inr(Number(value ?? 0))
                                            }
                                        />
                                        <Bar
                                            dataKey="invoiced"
                                            fill="#225175"
                                            radius={[4, 4, 0, 0]}
                                        />
                                        <Bar
                                            dataKey="collected"
                                            fill="#ef6a24"
                                            radius={[4, 4, 0, 0]}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </Panel>
                        <Panel className="p-4">
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-semibold">
                                    Lead pipeline
                                </p>
                                <Link
                                    href="/leads"
                                    className="text-xs font-medium text-[#225175] hover:underline"
                                >
                                    Open board
                                </Link>
                            </div>
                            <div className="mt-3 space-y-2.5">
                                {Object.keys(catalog.lead_stages).map(
                                    (stage) => {
                                        const row = pipeline.find(
                                            (item) => item.stage === stage,
                                        );
                                        const color = statusColor(stage);
                                        const pct =
                                            leadTotal > 0
                                                ? Math.round(
                                                      ((row?.total ?? 0) /
                                                          leadTotal) *
                                                          100,
                                                  )
                                                : 0;

                                        return (
                                            <Link
                                                key={stage}
                                                href={`/leads?stage=${stage}`}
                                                className="block rounded-lg p-1.5 transition hover:bg-[#f7f8fa]"
                                            >
                                                <div className="flex items-center justify-between gap-3 text-sm">
                                                    <StatusPill
                                                        value={stage}
                                                        solid
                                                        label={`${labelOf(catalog.lead_stages, stage)} (${row?.total ?? 0})`}
                                                    />
                                                    <span className="text-xs font-semibold tabular-nums">
                                                        {pct}% ·{' '}
                                                        {inr(row?.value ?? 0)}
                                                    </span>
                                                </div>
                                                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#f4f6f8]">
                                                    <div
                                                        className="h-full rounded-full"
                                                        style={{
                                                            width: `${pct}%`,
                                                            background:
                                                                color.hex,
                                                        }}
                                                    />
                                                </div>
                                            </Link>
                                        );
                                    },
                                )}
                            </div>
                        </Panel>
                    </div>
                </Band>

                <Band
                    title="Who is carrying the work"
                    hint="The laboratory runs the test. These are the people handling the file, and how full each laboratory is."
                >
                    <div className="grid items-start gap-4 xl:grid-cols-[1.4fr_0.8fr]">
                        <Panel className="p-4">
                            <div className="flex flex-wrap items-end justify-between gap-3">
                                <div>
                                    <p className="text-sm font-semibold">
                                        Who is on a test
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Open laboratory work and tasks, by the
                                        person carrying them.
                                    </p>
                                </div>
                                <Button asChild variant="outline" size="sm">
                                    <Link href="/calendar">
                                        Testing calendar
                                    </Link>
                                </Button>
                            </div>
                            {bench.length === 0 ? (
                                <p className="mt-4 text-sm text-muted-foreground">
                                    Nobody has an open test or task.
                                </p>
                            ) : (
                                <div className="mt-5 grid gap-4 lg:grid-cols-2">
                                    {bench.map((person) => (
                                        <div
                                            key={person.id}
                                            className="rounded-xl border border-[#e6e8ec] bg-white p-4"
                                            style={{
                                                borderLeftWidth: '4px',
                                                borderLeftColor: person.accent,
                                            }}
                                        >
                                            <div className="flex items-center justify-between gap-3">
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className="flex size-8 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                                                        style={{
                                                            background:
                                                                person.accent,
                                                        }}
                                                    >
                                                        {person.name
                                                            .split(' ')
                                                            .slice(0, 2)
                                                            .map(
                                                                (part) =>
                                                                    part[0],
                                                            )
                                                            .join('')}
                                                    </span>
                                                    <div>
                                                        <p className="text-sm font-medium">
                                                            {person.name}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {person.title}
                                                        </p>
                                                    </div>
                                                </div>
                                                <Link
                                                    href={`/calendar?person=${person.id}`}
                                                    className="text-xs font-medium text-[#225175] hover:underline"
                                                >
                                                    Calendar
                                                </Link>
                                            </div>
                                            <div className="mt-3 space-y-2">
                                                {person.tests.map((test) => (
                                                    <Link
                                                        key={test.id}
                                                        href="/testing"
                                                        className="flex items-center justify-between gap-2 text-sm hover:text-[#225175]"
                                                    >
                                                        <span className="truncate">
                                                            {test.title}
                                                        </span>
                                                        <StatusPill
                                                            value={test.status}
                                                            label={
                                                                test.due
                                                                    ? formatDate(
                                                                          test.due,
                                                                      )
                                                                    : test.status
                                                            }
                                                        />
                                                    </Link>
                                                ))}
                                                {person.tasks.map((task) => (
                                                    <Link
                                                        key={`task-${task.id}`}
                                                        href={
                                                            task.href ??
                                                            '/projects'
                                                        }
                                                        className="flex items-center justify-between gap-2 text-sm hover:text-[#225175]"
                                                    >
                                                        <span className="truncate">
                                                            {task.title}
                                                        </span>
                                                        <StatusPill
                                                            value={task.status}
                                                            label={task.meta}
                                                        />
                                                    </Link>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Panel>
                        <Panel className="p-4">
                            <div className="mb-3 flex items-center justify-between">
                                <p className="text-sm font-semibold">
                                    Laboratory load
                                </p>
                                <Link
                                    href="/labs"
                                    className="text-xs font-medium text-[#225175] hover:underline"
                                >
                                    Lab library
                                </Link>
                            </div>
                            <div className="space-y-3">
                                {labs.map((lab) => (
                                    <div key={lab.id}>
                                        <div className="mb-1 flex justify-between gap-3 text-xs">
                                            <span className="min-w-0 truncate">
                                                {lab.name}
                                            </span>
                                            <span className="font-semibold tabular-nums">
                                                {lab.open_tests_count}
                                            </span>
                                        </div>
                                        <div className="h-2 rounded-full bg-[#f4f6f8]">
                                            <div
                                                className="h-2 rounded-full bg-[#a25ddc]"
                                                style={{
                                                    width: `${(lab.open_tests_count / maxLab) * 100}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Panel>
                    </div>
                </Band>

                <Band
                    title="Reminders and the log"
                    hint="What is due, and what just happened on the desk."
                >
                    <div className="grid gap-4 lg:grid-cols-2">
                        <Panel className="p-4">
                            <p className="text-sm font-semibold">Reminders</p>
                            <div className="mt-3 space-y-3">
                                {reminders.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">
                                        No reminders on this desk.
                                    </p>
                                ) : (
                                    reminders.slice(0, 5).map((reminder) => (
                                        <Link
                                            key={reminder.id}
                                            href={reminder.href ?? '/dashboard'}
                                            className="block rounded-md border-l-2 border-[#ef6a24] pl-2.5"
                                        >
                                            <p className="text-sm font-medium">
                                                {reminder.title}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {formatDate(reminder.due_on)}
                                            </p>
                                        </Link>
                                    ))
                                )}
                            </div>
                        </Panel>
                        <Panel className="p-4">
                            <p className="text-sm font-semibold">Recent log</p>
                            <div className="mt-3 space-y-3">
                                {activity.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">
                                        Nothing has been logged yet.
                                    </p>
                                ) : (
                                    activity.slice(0, 6).map((item) => (
                                        <p
                                            key={item.id}
                                            className="text-sm text-muted-foreground"
                                        >
                                            <span className="font-medium text-foreground">
                                                {item.user?.name ?? 'Desk'}
                                            </span>{' '}
                                            · {item.body}
                                            {item.customer
                                                ? ` · ${item.customer.brand_name}`
                                                : ''}
                                        </p>
                                    ))
                                )}
                            </div>
                        </Panel>
                    </div>
                </Band>
            </Page>
        </>
    );
}

function Band({
    title,
    hint,
    children,
}: {
    title: string;
    hint: string;
    children: ReactNode;
}) {
    return (
        <section className="grid gap-3">
            <div>
                <h2 className="text-sm font-semibold tracking-tight">
                    {title}
                </h2>
                <p className="text-xs text-muted-foreground">{hint}</p>
            </div>
            {children}
        </section>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: '/dashboard' }],
};
