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
import { controlClass, inr, labelOf, useCan } from '@/lib/crm';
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
    work_category?: { id: number; name: string } | null;
};
type WorkCategory = {
    id: number;
    name: string;
    hourly_rate?: number;
};

const schema = z.object({
    customer_id: z.coerce.number().int().positive(),
    name: z.string().min(2),
    summary: z.string().optional(),
    status: z.string().min(1),
    priority: z.string().min(1),
    health: z.string().min(1),
    owner_id: z.coerce.number().int().positive(),
    work_category_id: z.string().optional(),
    target_date: z.string().optional(),
});

export default function ProjectsIndex({
    projects,
    customers,
    people,
    categories,
    director,
}: {
    projects: Project[];
    customers: { id: number; brand_name: string }[];
    people: Person[];
    categories: WorkCategory[];
    director: boolean;
}) {
    const { catalog, auth } = usePage().props;
    const can = useCan('projects');
    const [open, setOpen] = useState(false);
    const [categoryName, setCategoryName] = useState('');
    const [categoryRate, setCategoryRate] = useState('');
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
            work_category_id: '',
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
                {director ? (
                    <Panel className="space-y-3 p-4">
                        <div>
                            <h2 className="text-sm font-semibold">
                                Categories of work
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                The hourly price is the admin rate. Only you can
                                see it, and it prices the hours logged on a
                                project.
                            </p>
                        </div>
                        <form
                            className="grid gap-3 sm:grid-cols-[1fr_160px_auto]"
                            onSubmit={(event) => {
                                event.preventDefault();
                                router.post(
                                    '/work-categories',
                                    {
                                        name: categoryName,
                                        hourly_rate: categoryRate,
                                    },
                                    {
                                        preserveScroll: true,
                                        onSuccess: () => {
                                            setCategoryName('');
                                            setCategoryRate('');
                                        },
                                    },
                                );
                            }}
                        >
                            <Input
                                value={categoryName}
                                placeholder="Category name"
                                onChange={(event) =>
                                    setCategoryName(event.target.value)
                                }
                            />
                            <Input
                                type="number"
                                min="0"
                                step="0.01"
                                value={categoryRate}
                                placeholder="Price per hour"
                                onChange={(event) =>
                                    setCategoryRate(event.target.value)
                                }
                            />
                            <Button type="submit">Add category</Button>
                        </form>
                        <div className="space-y-2">
                            {categories.map((category) => (
                                <form
                                    key={category.id}
                                    className="flex items-center justify-between gap-3 text-sm"
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        const rate = new FormData(
                                            event.currentTarget,
                                        ).get('hourly_rate');
                                        router.patch(
                                            `/work-categories/${category.id}`,
                                            { hourly_rate: rate },
                                            { preserveScroll: true },
                                        );
                                    }}
                                >
                                    <span>{category.name}</span>
                                    <span className="flex items-center gap-2">
                                        <Input
                                            name="hourly_rate"
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            className="h-8 w-28"
                                            defaultValue={category.hourly_rate}
                                            aria-label={`${category.name} price per hour`}
                                        />
                                        <span className="text-xs text-muted-foreground">
                                            {inr(category.hourly_rate ?? 0)} /
                                            hour
                                        </span>
                                        <Button
                                            type="submit"
                                            variant="outline"
                                            size="sm"
                                        >
                                            Save price
                                        </Button>
                                    </span>
                                </form>
                            ))}
                        </div>
                    </Panel>
                ) : null}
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
                                                    {project.work_category
                                                        ? ` · ${project.work_category.name}`
                                                        : ''}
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
                                work_category_id:
                                    values.work_category_id || null,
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
                        <Field label="Category of work">
                            <select
                                className={controlClass}
                                {...form.register('work_category_id')}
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
