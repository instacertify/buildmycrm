import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { FilePlus2, FlaskConical, Package } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
    ProgressBar,
    StageChevronBar,
    StatusBattery,
    StatusCell,
} from '@/components/meridian/board-ui';
import { Field, Page, Panel, StatusPill } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { controlClass, formatDate, inr, labelOf, useCan } from '@/lib/crm';
import type { Person } from '@/types/crm';

type Task = {
    id: number;
    title: string;
    status: string;
    priority: string;
    due_date: string | null;
    assignee?: { name: string } | null;
};
type Project = {
    id: number;
    code: string;
    name: string;
    summary: string | null;
    status: string;
    priority: string;
    health: string;
    owner_id: number;
    work_category_id: number | null;
    target_date: string | null;
    requires_renewal: boolean;
    renewal_months: number;
    renewal_on: string | null;
    renewal_until: string | null;
    customer?: { id: number; brand_name: string; code: string } | null;
    owner?: { name: string } | null;
    renewal_owner?: { name: string; title: string | null } | null;
    tasks: Task[];
    work_category?: { id: number; name: string } | null;
    quotations?: {
        id: number;
        number: string;
        subject: string;
        status: string;
        total: string;
        issue_date: string | null;
    }[];
    test_orders?: {
        id: number;
        code: string;
        status: string;
        standard?: { code: string } | null;
        lab?: { name: string } | null;
    }[];
    samples?: {
        id: number;
        code: string;
        description: string;
        status: string;
    }[];
};
type WorkCategory = { id: number; name: string };
type TimeEntry = {
    id: number;
    hours: number;
    note: string | null;
    worked_on: string | null;
    user: string | null;
};
type ProjectTime = {
    hours: number;
    rate: number | null;
    value: number | null;
    entries: TimeEntry[];
};

const schema = z.object({
    title: z.string().min(2),
    priority: z.string().min(1),
    assignee_id: z.string().optional(),
    due_date: z.string().optional(),
});

const stageTrack: Record<string, string> = {
    initiated: 'Initiated',
    documents: 'Documents',
    planned: 'Planned',
    active: 'In progress',
    sample: 'Sample',
    testing: 'Testing',
    review: 'Review',
    report: 'Report',
    done: 'Completed',
    delivered: 'Delivered',
};

export default function ProjectShow({
    project,
    people,
    categories,
    director,
    time,
    renewalFlag,
}: {
    project: Project;
    people: Person[];
    categories: WorkCategory[];
    director: boolean;
    time: ProjectTime;
    renewalFlag: { name: string; title: string | null } | null;
}) {
    const { catalog } = usePage().props;
    const can = useCan('projects');
    const canFinance = useCan('finance');
    const canTesting = useCan('testing');
    const [hours, setHours] = useState('');
    const [note, setNote] = useState('');
    const form = useForm({
        resolver: zodResolver(schema),
        defaultValues: {
            title: '',
            priority: 'medium',
            assignee_id: '',
            due_date: '',
        },
    });
    const [renewalOpen, setRenewalOpen] = useState(false);
    const [months, setMonths] = useState(project.renewal_months || 12);
    const [renewalOn, setRenewalOn] = useState(project.renewal_on ?? '');
    const [renewalUntil, setRenewalUntil] = useState(
        project.renewal_until ?? '',
    );

    const save = (values: Record<string, unknown>) =>
        router.patch(`/projects/${project.id}`, {
            status: project.status,
            priority: project.priority,
            health: project.health,
            owner_id: project.owner_id,
            target_date: project.target_date,
            summary: project.summary,
            ...values,
        });

    const askRenewal = () => {
        const due = new Date();
        due.setMonth(due.getMonth() + (project.renewal_months || 12));
        setMonths(project.renewal_months || 12);
        setRenewalOn(project.renewal_on ?? due.toISOString().slice(0, 10));
        setRenewalUntil(project.renewal_until ?? '');
        setRenewalOpen(true);
    };

    const handleStatusChange = (nextStatus: string) => {
        if (nextStatus === 'delivered') {
            askRenewal();
            return;
        }
        save({ status: nextStatus, requires_renewal: false });
    };

    const doneTasks = project.tasks.filter(
        (task) => task.status === 'done',
    ).length;

    return (
        <>
            <Head title={project.code} />
            <Page
                eyebrow={`Project 360 · ${project.code}`}
                title={project.name}
                description={project.summary ?? ''}
                actions={
                    <>
                        {project.customer ? (
                            <Button asChild variant="outline" size="sm">
                                <Link
                                    href={`/customers/${project.customer.id}`}
                                >
                                    {project.customer.brand_name}
                                </Link>
                            </Button>
                        ) : null}
                        {project.customer && canFinance.write ? (
                            <Button asChild size="sm" className="gap-1.5">
                                <Link
                                    href={`/finance/quotations/create?customer=${project.customer.id}&project=${project.id}`}
                                >
                                    <FilePlus2 className="size-4" />
                                    New quotation
                                </Link>
                            </Button>
                        ) : null}
                        {project.customer && canTesting.write ? (
                            <Button
                                asChild
                                size="sm"
                                variant="outline"
                                className="gap-1.5"
                            >
                                <Link
                                    href={`/testing?new=1&customer=${project.customer.id}&project=${project.id}`}
                                >
                                    <FlaskConical className="size-4" />
                                    Book test
                                </Link>
                            </Button>
                        ) : null}
                        {project.customer && canTesting.write ? (
                            <Button
                                asChild
                                size="sm"
                                variant="outline"
                                className="gap-1.5"
                            >
                                <Link
                                    href={`/samples?customer=${project.customer.id}&project=${project.id}`}
                                >
                                    <Package className="size-4" />
                                    Log sample
                                </Link>
                            </Button>
                        ) : null}
                    </>
                }
            >
                <Panel className="p-3">
                    <p className="mb-2 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                        Delivery stages (click any stage to update)
                    </p>
                    <StageChevronBar
                        stages={stageTrack}
                        current={project.status}
                        disabled={!can.write}
                        onSelect={handleStatusChange}
                    />
                </Panel>

                <div className="grid gap-4 lg:grid-cols-[1fr_310px]">
                    <div className="space-y-4">
                        <Panel className="overflow-hidden">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-[#f7fbfd] px-4 py-3">
                                <div className="flex items-center gap-3">
                                    <h2 className="text-sm font-semibold">
                                        Tasks ({doneTasks}/
                                        {project.tasks.length})
                                    </h2>
                                    <div className="w-32">
                                        <ProgressBar
                                            done={doneTasks}
                                            total={project.tasks.length}
                                        />
                                    </div>
                                </div>
                                <div className="w-32">
                                    <StatusBattery
                                        values={project.tasks.map(
                                            (t) => t.status,
                                        )}
                                        labels={catalog.task_statuses}
                                    />
                                </div>
                            </div>
                            {project.tasks.map((task) => (
                                <div
                                    key={task.id}
                                    className="flex flex-wrap items-center gap-3 border-b px-4 py-3 text-sm last:border-b-0 hover:bg-[#f7fbfd]"
                                >
                                    <StatusCell
                                        value={task.status}
                                        options={catalog.task_statuses}
                                        disabled={!can.write}
                                        className="h-7 min-w-[92px]"
                                        onChange={(status) =>
                                            router.patch(
                                                `/tasks/${task.id}`,
                                                { status },
                                                { preserveScroll: true },
                                            )
                                        }
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p
                                            className={
                                                task.status === 'done'
                                                    ? 'text-muted-foreground line-through'
                                                    : 'font-medium'
                                            }
                                        >
                                            {task.title}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {task.assignee?.name ??
                                                'Unassigned'}{' '}
                                            · {formatDate(task.due_date)}
                                        </p>
                                    </div>
                                    <StatusCell
                                        value={task.priority}
                                        options={catalog.priorities}
                                        disabled={!can.write}
                                        className="h-7 min-w-[92px]"
                                        onChange={(priority) =>
                                            router.patch(
                                                `/tasks/${task.id}`,
                                                { priority },
                                                { preserveScroll: true },
                                            )
                                        }
                                    />
                                </div>
                            ))}
                            {can.write ? (
                                <form
                                    className="grid gap-2 p-4 sm:grid-cols-[1fr_140px_140px_auto]"
                                    onSubmit={form.handleSubmit((values) =>
                                        router.post(
                                            `/projects/${project.id}/tasks`,
                                            {
                                                ...values,
                                                status: 'todo',
                                                assignee_id: values.assignee_id
                                                    ? Number(values.assignee_id)
                                                    : null,
                                                due_date:
                                                    values.due_date || null,
                                            },
                                            { onSuccess: () => form.reset() },
                                        ),
                                    )}
                                >
                                    <Input
                                        placeholder="Add a task"
                                        {...form.register('title')}
                                    />
                                    <select
                                        className={controlClass}
                                        {...form.register('priority')}
                                    >
                                        {Object.entries(catalog.priorities).map(
                                            ([key, label]) => (
                                                <option key={key} value={key}>
                                                    {label}
                                                </option>
                                            ),
                                        )}
                                    </select>
                                    <select
                                        className={controlClass}
                                        {...form.register('assignee_id')}
                                    >
                                        <option value="">Unassigned</option>
                                        {people.map((person) => (
                                            <option
                                                key={person.id}
                                                value={person.id}
                                            >
                                                {person.name}
                                            </option>
                                        ))}
                                    </select>
                                    <Button type="submit">Add</Button>
                                </form>
                            ) : null}
                        </Panel>

                        <div className="grid gap-4 md:grid-cols-2">
                            <Panel className="p-4">
                                <p className="text-sm font-semibold">
                                    Linked quotations
                                </p>
                                {(project.quotations ?? []).length === 0 ? (
                                    <p className="mt-2 text-xs text-muted-foreground">
                                        No quotation linked to this project yet.
                                    </p>
                                ) : (
                                    <div className="mt-2 divide-y">
                                        {(project.quotations ?? []).map(
                                            (quote) => (
                                                <Link
                                                    key={quote.id}
                                                    href={`/finance/quotations/${quote.id}`}
                                                    className="flex items-center justify-between py-2 text-sm hover:text-[#225175]"
                                                >
                                                    <span>
                                                        <span className="font-mono text-xs font-semibold">
                                                            {quote.number}
                                                        </span>
                                                        <span className="block text-xs text-muted-foreground">
                                                            {inr(quote.total)}
                                                        </span>
                                                    </span>
                                                    <StatusPill
                                                        value={quote.status}
                                                        label={labelOf(
                                                            catalog.quote_statuses,
                                                            quote.status,
                                                        )}
                                                    />
                                                </Link>
                                            ),
                                        )}
                                    </div>
                                )}
                            </Panel>

                            <Panel className="p-4">
                                <p className="text-sm font-semibold">
                                    Lab tests & samples
                                </p>
                                {(project.test_orders ?? []).length === 0 &&
                                (project.samples ?? []).length === 0 ? (
                                    <p className="mt-2 text-xs text-muted-foreground">
                                        No lab tests or samples linked yet.
                                    </p>
                                ) : (
                                    <div className="mt-2 divide-y">
                                        {(project.test_orders ?? []).map(
                                            (order) => (
                                                <Link
                                                    key={`t-${order.id}`}
                                                    href="/testing"
                                                    className="flex items-center justify-between py-2 text-sm"
                                                >
                                                    <span>
                                                        <span className="font-mono text-xs font-semibold">
                                                            {order.code}
                                                        </span>
                                                        <span className="block text-xs text-muted-foreground">
                                                            {order.standard
                                                                ?.code ??
                                                                ''}{' '}
                                                            {order.lab?.name
                                                                ? `· ${order.lab.name}`
                                                                : ''}
                                                        </span>
                                                    </span>
                                                    <StatusPill
                                                        value={order.status}
                                                        label={labelOf(
                                                            catalog.test_statuses,
                                                            order.status,
                                                        )}
                                                    />
                                                </Link>
                                            ),
                                        )}
                                        {(project.samples ?? []).map(
                                            (sample) => (
                                                <Link
                                                    key={`s-${sample.id}`}
                                                    href="/samples"
                                                    className="flex items-center justify-between py-2 text-sm"
                                                >
                                                    <span>
                                                        <span className="font-mono text-xs font-semibold">
                                                            {sample.code}
                                                        </span>
                                                        <span className="block text-xs text-muted-foreground">
                                                            {sample.description}
                                                        </span>
                                                    </span>
                                                    <StatusPill
                                                        value={sample.status}
                                                        label={labelOf(
                                                            catalog.sample_statuses,
                                                            sample.status,
                                                        )}
                                                    />
                                                </Link>
                                            ),
                                        )}
                                    </div>
                                )}
                            </Panel>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <Panel className="space-y-3 p-4">
                            <div className="flex items-end justify-between gap-3">
                                <div>
                                    <h2 className="text-sm font-semibold">
                                        Time on this project
                                    </h2>
                                    <p className="text-xs text-muted-foreground">
                                        {time.hours} hours logged
                                        {project.work_category
                                            ? ` · ${project.work_category.name}`
                                            : ''}
                                    </p>
                                </div>
                                {director &&
                                time.rate !== null &&
                                time.value !== null ? (
                                    <p className="text-right text-sm">
                                        <span className="block font-semibold">
                                            {inr(time.value)}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            {inr(time.rate)} an hour
                                        </span>
                                    </p>
                                ) : null}
                            </div>
                            {director && time.rate === null ? (
                                <p className="text-xs text-muted-foreground">
                                    Choose a category of work to price these
                                    hours at the admin rate.
                                </p>
                            ) : null}
                            {director &&
                            project.work_category_id &&
                            time.rate !== null ? (
                                <form
                                    className="flex items-end gap-2"
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        const price = new FormData(
                                            event.currentTarget,
                                        ).get('hourly_rate');
                                        router.patch(
                                            `/work-categories/${project.work_category_id}`,
                                            { hourly_rate: price },
                                            { preserveScroll: true },
                                        );
                                    }}
                                >
                                    <Field label="Admin price per hour">
                                        <Input
                                            key={`${project.work_category_id}-${time.rate}`}
                                            name="hourly_rate"
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            defaultValue={time.rate ?? ''}
                                        />
                                    </Field>
                                    <Button type="submit" variant="outline">
                                        Set price
                                    </Button>
                                </form>
                            ) : null}
                            {can.write ? (
                                <form
                                    className="grid gap-2"
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        router.post(
                                            `/projects/${project.id}/time`,
                                            { hours, note },
                                            {
                                                preserveScroll: true,
                                                onSuccess: () => {
                                                    setHours('');
                                                    setNote('');
                                                },
                                            },
                                        );
                                    }}
                                >
                                    <Input
                                        type="number"
                                        min="0.25"
                                        max="24"
                                        step="0.25"
                                        placeholder="Hours"
                                        value={hours}
                                        aria-label="Hours on this update"
                                        onChange={(event) =>
                                            setHours(event.target.value)
                                        }
                                    />
                                    <Input
                                        placeholder="What this update covered"
                                        value={note}
                                        aria-label="Note for this update"
                                        onChange={(event) =>
                                            setNote(event.target.value)
                                        }
                                    />
                                    <Button type="submit">Log time</Button>
                                </form>
                            ) : null}
                            <div className="space-y-1 text-sm">
                                {time.entries.map((entry) => (
                                    <div
                                        key={entry.id}
                                        className="flex justify-between gap-3 border-b py-1 last:border-b-0"
                                    >
                                        <span>
                                            <span className="font-medium">
                                                {entry.user}
                                            </span>
                                            {entry.note ? (
                                                <span className="text-muted-foreground">
                                                    {' '}
                                                    · {entry.note}
                                                </span>
                                            ) : null}
                                        </span>
                                        <span className="shrink-0 text-muted-foreground">
                                            {entry.hours} h
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </Panel>

                        <Panel className="space-y-3 p-4 text-sm">
                            <Field label="Category of work">
                                <select
                                    className={controlClass}
                                    disabled={!can.write}
                                    value={
                                        project.work_category_id
                                            ? String(project.work_category_id)
                                            : ''
                                    }
                                    onChange={(event) =>
                                        save({
                                            work_category_id:
                                                event.target.value || null,
                                        })
                                    }
                                >
                                    <option value="">None</option>
                                    {categories.map((category) => (
                                        <option
                                            key={category.id}
                                            value={category.id}
                                        >
                                            {category.name}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                    Status
                                </span>
                                <StatusCell
                                    value={project.status}
                                    options={catalog.project_statuses}
                                    disabled={!can.write}
                                    onChange={handleStatusChange}
                                />
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                    Priority
                                </span>
                                <StatusCell
                                    value={project.priority}
                                    options={catalog.priorities}
                                    disabled={!can.write}
                                    onChange={(priority) => save({ priority })}
                                />
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                    Health
                                </span>
                                <StatusCell
                                    value={project.health}
                                    options={catalog.health}
                                    disabled={!can.write}
                                    onChange={(health) => save({ health })}
                                />
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    Owner
                                </span>
                                <span>{project.owner?.name}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    Target
                                </span>
                                <span>{formatDate(project.target_date)}</span>
                            </div>
                            {project.status === 'delivered' ? (
                                <div className="rounded-md bg-[#eef7fb] p-3 text-xs text-[#225175]">
                                    {project.requires_renewal ? (
                                        <p>
                                            Renewal follow-up is flagged to{' '}
                                            {project.renewal_owner?.name ??
                                                'the account owner'}
                                            . Next due{' '}
                                            {formatDate(project.renewal_on)}.
                                        </p>
                                    ) : (
                                        <p>Closed with no renewal follow-up.</p>
                                    )}
                                    {can.write ? (
                                        <button
                                            type="button"
                                            className="mt-2 underline"
                                            onClick={askRenewal}
                                        >
                                            Change renewal
                                        </button>
                                    ) : null}
                                </div>
                            ) : null}
                        </Panel>
                    </div>
                    <Dialog open={renewalOpen} onOpenChange={setRenewalOpen}>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>
                                    Does this customer need a renewal follow-up?
                                </DialogTitle>
                                <DialogDescription>
                                    {renewalFlag
                                        ? `If yes, the follow-up is flagged to ${renewalFlag.name}${renewalFlag.title ? `, ${renewalFlag.title}` : ''}, the senior person on this account.`
                                        : 'If yes, the follow-up is flagged to the person marked on this customer.'}
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-3">
                                <Field label="Renew every (months)">
                                    <Input
                                        type="number"
                                        min={1}
                                        max={60}
                                        value={months}
                                        onChange={(event) =>
                                            setMonths(
                                                Number(event.target.value) ||
                                                    12,
                                            )
                                        }
                                    />
                                </Field>
                                <Field label="First renewal due">
                                    <Input
                                        type="date"
                                        value={renewalOn}
                                        onChange={(event) =>
                                            setRenewalOn(event.target.value)
                                        }
                                    />
                                </Field>
                                <Field label="Keep renewing until (optional)">
                                    <Input
                                        type="date"
                                        value={renewalUntil}
                                        onChange={(event) =>
                                            setRenewalUntil(event.target.value)
                                        }
                                    />
                                </Field>
                            </div>
                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                        setRenewalOpen(false);
                                        save({
                                            status: 'delivered',
                                            requires_renewal: false,
                                        });
                                    }}
                                >
                                    No, close without follow-up
                                </Button>
                                <Button
                                    type="button"
                                    disabled={!renewalOn}
                                    onClick={() => {
                                        setRenewalOpen(false);
                                        save({
                                            status: 'delivered',
                                            requires_renewal: true,
                                            renewal_months: months,
                                            renewal_on: renewalOn,
                                            renewal_until: renewalUntil || null,
                                        });
                                    }}
                                >
                                    Yes, flag the follow-up
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
            </Page>
        </>
    );
}

ProjectShow.layout = {
    breadcrumbs: [
        { title: 'Projects', href: '/projects' },
        { title: 'Project 360', href: '/projects' },
    ],
};
