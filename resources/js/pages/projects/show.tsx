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
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { controlClass, formatDate, labelOf, useCan } from '@/lib/crm';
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
    target_date: string | null;
    requires_renewal: boolean;
    renewal_months: number;
    renewal_on: string | null;
    renewal_until: string | null;
    customer?: { id: number; brand_name: string; code: string } | null;
    owner?: { name: string } | null;
    tasks: Task[];
};

const schema = z.object({
    title: z.string().min(2),
    priority: z.string().min(1),
    assignee_id: z.string().optional(),
    due_date: z.string().optional(),
});

export default function ProjectShow({
    project,
    people,
}: {
    project: Project;
    people: Person[];
}) {
    const { catalog } = usePage().props;
    const can = useCan('projects');
    const form = useForm({
        resolver: zodResolver(schema),
        defaultValues: {
            title: '',
            priority: 'medium',
            assignee_id: '',
            due_date: '',
        },
    });
    const cycle: Record<string, string> = {
        todo: 'doing',
        doing: 'done',
        done: 'todo',
    };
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

    return (
        <>
            <Head title={project.code} />
            <Page
                eyebrow={project.code}
                title={project.name}
                description={project.summary ?? ''}
                actions={
                    project.customer ? (
                        <Button asChild variant="outline">
                            <Link href={`/customers/${project.customer.id}`}>
                                {project.customer.brand_name}
                            </Link>
                        </Button>
                    ) : null
                }
            >
                <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
                    <Panel>
                        {project.tasks.map((task) => (
                            <div
                                key={task.id}
                                className="flex items-center gap-3 border-b px-4 py-3 text-sm last:border-b-0"
                            >
                                <button
                                    type="button"
                                    className="text-xs"
                                    disabled={!can.write}
                                    onClick={() =>
                                        router.patch(`/tasks/${task.id}`, {
                                            status:
                                                cycle[task.status] ?? 'todo',
                                        })
                                    }
                                >
                                    <StatusPill
                                        value={task.status}
                                        label={labelOf(
                                            catalog.task_statuses,
                                            task.status,
                                        )}
                                    />
                                </button>
                                <div className="flex-1">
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
                                        {task.assignee?.name ?? 'Unassigned'} ·{' '}
                                        {formatDate(task.due_date)}
                                    </p>
                                </div>
                                <StatusPill
                                    value={task.priority}
                                    label={labelOf(
                                        catalog.priorities,
                                        task.priority,
                                    )}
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
                                            due_date: values.due_date || null,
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
                    <Panel className="space-y-3 p-4 text-sm">
                        <Field label="Status">
                            <select
                                className={controlClass}
                                disabled={!can.write}
                                value={project.status}
                                onChange={(event) => {
                                    if (event.target.value === 'delivered') {
                                        askRenewal();
                                        return;
                                    }
                                    save({
                                        status: event.target.value,
                                        requires_renewal: false,
                                    });
                                }}
                            >
                                {Object.entries(catalog.project_statuses).map(
                                    ([key, label]) => (
                                        <option key={key} value={key}>
                                            {label}
                                        </option>
                                    ),
                                )}
                            </select>
                        </Field>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">
                                Priority
                            </span>
                            <StatusPill
                                value={project.priority}
                                label={labelOf(
                                    catalog.priorities,
                                    project.priority,
                                )}
                            />
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">
                                Health
                            </span>
                            <StatusPill
                                value={project.health}
                                label={labelOf(catalog.health, project.health)}
                            />
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Owner</span>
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
                                        Renews every {project.renewal_months}{' '}
                                        months. Next due{' '}
                                        {formatDate(project.renewal_on)}. A lead
                                        opens one month before
                                        {project.renewal_until
                                            ? `, through ${formatDate(project.renewal_until)}`
                                            : ''}
                                        .
                                    </p>
                                ) : (
                                    <p>No renewal is scheduled.</p>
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
                    <Dialog open={renewalOpen} onOpenChange={setRenewalOpen}>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>
                                    Does this need a renewal?
                                </DialogTitle>
                                <DialogDescription>
                                    If it does, a lead is opened on the customer
                                    one month before each renewal, for as long
                                    as you keep the schedule.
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
                                    No renewal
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
                                    Yes, open a lead a month ahead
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
        { title: 'Project', href: '/projects' },
    ],
};
