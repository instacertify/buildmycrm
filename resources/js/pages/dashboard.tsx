import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Metric, Page, Panel, StatusPill } from '@/components/meridian/ui';
import { formatDate, inr, labelOf } from '@/lib/crm';

type Attention = {
    kind: string;
    title: string;
    meta: string;
    href: string;
    tone: string;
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
    const maxLab = Math.max(...labs.map((lab) => lab.open_tests_count), 1);

    return (
        <>
            <Head title="Dashboard" />
            <Page
                eyebrow="Desk"
                title={`${auth.user?.name?.split(' ')[0] ?? 'Hello'}, here is the desk.`}
                description="Pipeline, laboratory work, collections and the files that need a person today."
                actions={
                    canDispatch ? (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => router.post('/reminders/dispatch')}
                        >
                            Run reminder sweep
                        </Button>
                    ) : null
                }
            >
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                    <Metric
                        label="Open pipeline"
                        value={inr(metrics.pipeline)}
                        hint={`${metrics.open_leads} leads still in play`}
                    />
                    <Metric
                        label="Tests in motion"
                        value={String(metrics.open_tests)}
                        hint="Allocated to partner laboratories"
                    />
                    <Metric
                        label="To collect"
                        value={inr(metrics.outstanding)}
                        hint={`${metrics.overdue_invoices} invoices overdue`}
                    />
                    <Metric
                        label="Certificates closing in"
                        value={String(metrics.expiring_certs)}
                        hint="Expiring inside 45 days"
                    />
                </div>

                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                    <Link href="/library">
                        <Metric
                            label="Quote formats"
                            value={String(metrics.formats)}
                            hint="Library ready to price"
                        />
                    </Link>
                    <Link href="/samples">
                        <Metric
                            label="Open samples"
                            value={String(metrics.open_samples)}
                            hint="Not yet reported or discarded"
                        />
                    </Link>
                    <Link href="/documents">
                        <Metric
                            label="Document requests"
                            value={String(metrics.open_documents)}
                            hint="Still waiting on a customer"
                        />
                    </Link>
                    <Link href="/leads">
                        <Metric
                            label="Website leads"
                            value={String(metrics.website_leads)}
                            hint="Open enquiries from the site"
                        />
                    </Link>
                </div>

                <Panel className="p-4">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <p className="text-sm font-medium">
                                Who is on a test
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Open laboratory work and tasks, by the person
                                carrying them.
                            </p>
                        </div>
                        <Button asChild variant="outline" size="sm">
                            <Link href="/calendar">Testing calendar</Link>
                        </Button>
                    </div>
                    {bench.length === 0 ? (
                        <p className="mt-4 text-sm text-muted-foreground">
                            Nobody has an open test or task.
                        </p>
                    ) : (
                        <div className="mt-4 grid gap-3 lg:grid-cols-2">
                            {bench.map((person) => (
                                <div
                                    key={person.id}
                                    className="rounded-lg border border-[#d3e2ec] p-3"
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-2">
                                            <span
                                                className="flex size-8 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                                                style={{
                                                    background: person.accent,
                                                }}
                                            >
                                                {person.name
                                                    .split(' ')
                                                    .slice(0, 2)
                                                    .map((part) => part[0])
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
                                            className="text-xs text-[#225175]"
                                        >
                                            Calendar
                                        </Link>
                                    </div>
                                    <div className="mt-3 space-y-2">
                                        {person.tests.map((test) => (
                                            <Link
                                                key={test.id}
                                                href="/testing"
                                                className="flex items-center justify-between gap-2 text-sm"
                                            >
                                                <span>{test.title}</span>
                                                <span className="text-xs text-muted-foreground">
                                                    {test.meta}
                                                    {test.due
                                                        ? ` · ${formatDate(test.due)}`
                                                        : ''}
                                                </span>
                                            </Link>
                                        ))}
                                        {person.tasks.map((task) => (
                                            <Link
                                                key={`task-${task.id}`}
                                                href={task.href ?? '/projects'}
                                                className="flex items-center justify-between gap-2 text-sm"
                                            >
                                                <span>{task.title}</span>
                                                <span className="text-xs text-muted-foreground">
                                                    {task.meta}
                                                </span>
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </Panel>

                <div className="grid gap-4 xl:grid-cols-[1.4fr_0.8fr]">
                    <Panel className="p-4">
                        <div className="mb-3 flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium">
                                    Invoiced and collected
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    Six months, Indian rupees
                                </p>
                            </div>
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
                        <p className="text-sm font-medium">Needs a person</p>
                        <div className="mt-3 divide-y">
                            {attention.length === 0 ? (
                                <p className="py-6 text-sm text-muted-foreground">
                                    Nothing is late. The board is clear.
                                </p>
                            ) : null}
                            {attention.map((item) => (
                                <Link
                                    key={`${item.kind}-${item.title}-${item.meta}`}
                                    href={item.href}
                                    className="flex items-start justify-between gap-3 py-2.5"
                                >
                                    <div>
                                        <p className="text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
                                            {item.kind}
                                        </p>
                                        <p className="text-sm font-medium">
                                            {item.title}
                                        </p>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        {item.meta}
                                    </p>
                                </Link>
                            ))}
                        </div>
                    </Panel>
                </div>

                <div className="grid gap-4 lg:grid-cols-3">
                    <Panel className="p-4">
                        <p className="text-sm font-medium">Pipeline</p>
                        <div className="mt-3 space-y-2">
                            {Object.keys(catalog.lead_stages).map((stage) => {
                                const row = pipeline.find(
                                    (item) => item.stage === stage,
                                );
                                return (
                                    <div
                                        key={stage}
                                        className="flex items-center justify-between text-sm"
                                    >
                                        <StatusPill
                                            value={stage}
                                            label={labelOf(
                                                catalog.lead_stages,
                                                stage,
                                            )}
                                        />
                                        <span className="font-mono text-xs tabular-nums">
                                            {inr(row?.value ?? 0)}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </Panel>
                    <Panel className="p-4">
                        <p className="text-sm font-medium">Laboratory load</p>
                        <div className="mt-3 space-y-3">
                            {labs.map((lab) => (
                                <div key={lab.id}>
                                    <div className="mb-1 flex justify-between text-xs">
                                        <span>{lab.name}</span>
                                        <span className="font-mono">
                                            {lab.open_tests_count}
                                        </span>
                                    </div>
                                    <div className="h-1.5 rounded-full bg-muted">
                                        <div
                                            className="h-1.5 rounded-full bg-[#225175]"
                                            style={{
                                                width: `${(lab.open_tests_count / maxLab) * 100}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Panel>
                    <Panel className="p-4">
                        <p className="text-sm font-medium">
                            Reminders and the log
                        </p>
                        <div className="mt-3 space-y-3">
                            {reminders.slice(0, 3).map((reminder) => (
                                <Link
                                    key={reminder.id}
                                    href={reminder.href ?? '/dashboard'}
                                    className="block"
                                >
                                    <p className="text-sm">{reminder.title}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {formatDate(reminder.due_on)}
                                    </p>
                                </Link>
                            ))}
                            {activity.slice(0, 4).map((item) => (
                                <p
                                    key={item.id}
                                    className="text-xs text-muted-foreground"
                                >
                                    <span className="text-foreground">
                                        {item.user?.name ?? 'Desk'}
                                    </span>{' '}
                                    · {item.body}
                                    {item.customer
                                        ? ` · ${item.customer.brand_name}`
                                        : ''}
                                </p>
                            ))}
                        </div>
                    </Panel>
                </div>
            </Page>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: '/dashboard' }],
};
