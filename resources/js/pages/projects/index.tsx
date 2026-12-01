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
import { controlClass, labelOf, useCan } from '@/lib/crm';
import type { Person } from '@/types/crm';

type Project = {
    id: number;
    code: string;
    name: string;
    summary: string | null;
    status: string;
    priority: string;
    health: string;
    target_date: string | null;
    tasks_count: number;
    done_tasks_count: number;
    customer?: { brand_name: string } | null;
    owner?: { name: string } | null;
};

const schema = z.object({
    customer_id: z.coerce.number().int().positive(),
    name: z.string().min(2),
    summary: z.string().optional(),
    status: z.string().min(1),
    priority: z.string().min(1),
    health: z.string().min(1),
    owner_id: z.coerce.number().int().positive(),
    target_date: z.string().optional(),
});

export default function ProjectsIndex({
    projects,
    customers,
    people,
}: {
    projects: Project[];
    customers: { id: number; brand_name: string }[];
    people: Person[];
}) {
    const { catalog, auth } = usePage().props;
    const can = useCan('projects');
    const [open, setOpen] = useState(false);
    const form = useForm<
        z.input<typeof schema>,
        unknown,
        z.output<typeof schema>
    >({
        resolver: zodResolver(schema),
        defaultValues: {
            customer_id: customers[0]?.id ?? 0,
            name: '',
            summary: '',
            status: 'planned',
            priority: 'medium',
            health: 'on_track',
            owner_id: auth.user?.id ?? people[0]?.id ?? 1,
            target_date: '',
        },
    });

    return (
        <>
            <Head title="Projects" />
            <Page
                eyebrow="Execution"
                title="Projects"
                description="One customer engagement, its owner, and the tasks still open."
                actions={
                    can.write ? (
                        <Button type="button" onClick={() => setOpen(true)}>
                            New project
                        </Button>
                    ) : null
                }
            >
                {Object.entries(catalog.project_statuses).map(
                    ([status, label]) => {
                        const rows = projects.filter(
                            (project) => project.status === status,
                        );
                        if (rows.length === 0) return null;
                        return (
                            <section key={status}>
                                <div className="mb-2 flex items-center gap-2">
                                    <StatusPill value={status} label={label} />
                                    <span className="text-xs text-muted-foreground">
                                        {rows.length}
                                    </span>
                                </div>
                                <Panel>
                                    {rows.map((project) => (
                                        <Link
                                            key={project.id}
                                            href={`/projects/${project.id}`}
                                            className="grid grid-cols-[88px_1fr_140px_120px_90px] items-center gap-3 border-b px-4 py-3 text-sm last:border-b-0 hover:bg-muted/30"
                                        >
                                            <span className="font-mono text-xs">
                                                {project.code}
                                            </span>
                                            <span>
                                                <span className="font-medium">
                                                    {project.name}
                                                </span>
                                                <span className="block text-xs text-muted-foreground">
                                                    {
                                                        project.customer
                                                            ?.brand_name
                                                    }
                                                </span>
                                            </span>
                                            <StatusPill
                                                value={project.priority}
                                                label={labelOf(
                                                    catalog.priorities,
                                                    project.priority,
                                                )}
                                            />
                                            <span className="text-xs text-muted-foreground">
                                                {project.owner?.name}
                                            </span>
                                            <span className="text-xs">
                                                {project.done_tasks_count}/
                                                {project.tasks_count} tasks
                                            </span>
                                        </Link>
                                    ))}
                                </Panel>
                            </section>
                        );
                    },
                )}
            </Page>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>New project</DialogTitle>
                    </DialogHeader>
                    <form
                        className="grid gap-3"
                        onSubmit={form.handleSubmit((values) =>
                            router.post('/projects', {
                                ...values,
                                target_date: values.target_date || null,
                            }),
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
                        <Field
                            label="Name"
                            error={form.formState.errors.name?.message}
                        >
                            <Input {...form.register('name')} />
                        </Field>
                        <Field label="Summary">
                            <Input {...form.register('summary')} />
                        </Field>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field label="Status">
                                <select
                                    className={controlClass}
                                    {...form.register('status')}
                                >
                                    {Object.entries(
                                        catalog.project_statuses,
                                    ).map(([key, label]) => (
                                        <option key={key} value={key}>
                                            {label}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field label="Priority">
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
                            </Field>
                            <Field label="Health">
                                <select
                                    className={controlClass}
                                    {...form.register('health')}
                                >
                                    {Object.entries(catalog.health).map(
                                        ([key, label]) => (
                                            <option key={key} value={key}>
                                                {label}
                                            </option>
                                        ),
                                    )}
                                </select>
                            </Field>
                            <Field label="Owner">
                                <select
                                    className={controlClass}
                                    {...form.register('owner_id')}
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
                            <Field label="Target">
                                <Input
                                    type="date"
                                    {...form.register('target_date')}
                                />
                            </Field>
                        </div>
                        <Button type="submit">Open project</Button>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

ProjectsIndex.layout = {
    breadcrumbs: [{ title: 'Projects', href: '/projects' }],
};
