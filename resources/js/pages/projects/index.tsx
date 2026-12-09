import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
    BoardGroup,
    ProgressBar,
    StatusBattery,
    StatusCell,
    statusColor,
} from '@/components/meridian/board-ui';
import { fieldValue, SearchSelect } from '@/components/meridian/search-select';
import {
    CaptureBlock,
    Field,
    Metric,
    Page,
    Panel,
} from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { formatDate, inr, useCan } from '@/lib/crm';
import type { Person } from '@/types/crm';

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
    tasks_count: number;
    done_tasks_count: number;
    customer?: { id?: number; brand_name: string } | null;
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
    const params =
        typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search)
            : new URLSearchParams();
    const initialCustomer = Number(params.get('customer') || 0);

    const [open, setOpen] = useState(params.get('new') === '1');
    const [parts, setParts] = useState<string[]>(['testing', 'certification']);
    const [otherTitle, setOtherTitle] = useState('');
    const [otherError, setOtherError] = useState('');
    const [view, setView] = useState<'groups' | 'kanban'>('groups');
    const [showCategories, setShowCategories] = useState(false);
    const [search, setSearch] = useState('');
    const [categoryName, setCategoryName] = useState('');
    const [categoryRate, setCategoryRate] = useState('');

    const form = useForm<
        z.input<typeof schema>,
        unknown,
        z.output<typeof schema>
    >({
        resolver: zodResolver(schema),
        defaultValues: {
            customer_id: initialCustomer || customers[0]?.id || 0,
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

    const filtered = projects.filter((project) => {
        const needle = search.trim().toLowerCase();
        if (!needle) return true;
        return [
            project.code,
            project.name,
            project.customer?.brand_name ?? '',
            project.owner?.name ?? '',
            project.work_category?.name ?? '',
        ]
            .join(' ')
            .toLowerCase()
            .includes(needle);
    });

    function patchProject(project: Project, updates: Record<string, unknown>) {
        router.patch(
            `/projects/${project.id}`,
            {
                status: project.status,
                priority: project.priority,
                health: project.health,
                owner_id: project.owner_id,
                target_date: project.target_date?.slice(0, 10) ?? null,
                summary: project.summary,
                ...updates,
            },
            { preserveScroll: true },
        );
    }

    const activeCount = filtered.filter(
        (p) => !['done', 'delivered', 'cancelled'].includes(p.status),
    ).length;
    const atRiskCount = filtered.filter(
        (p) => p.health === 'at_risk' || p.health === 'off_track',
    ).length;
    const deliveredCount = filtered.filter(
        (p) => p.status === 'delivered' || p.status === 'done',
    ).length;

    return (
        <>
            <Head title="Projects" />
            <Page
                eyebrow="Monday-style execution"
                title="Projects"
                description="A project is the client's engagement. Testing, certification, renewal, AMC, and other work sit on it."
                actions={
                    <>
                        <div className="flex rounded-lg border bg-card p-0.5">
                            <Button
                                type="button"
                                size="sm"
                                variant={
                                    view === 'groups' ? 'default' : 'ghost'
                                }
                                onClick={() => setView('groups')}
                            >
                                Color board
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant={
                                    view === 'kanban' ? 'default' : 'ghost'
                                }
                                onClick={() => setView('kanban')}
                            >
                                Kanban
                            </Button>
                        </div>
                        {can.write ? (
                            <Button type="button" onClick={() => setOpen(true)}>
                                New project
                            </Button>
                        ) : null}
                    </>
                }
            >
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Metric
                        label="Active projects"
                        value={String(activeCount)}
                        hint={`${filtered.length} total on board`}
                        accent="#225175"
                    />
                    <Metric
                        label="Needs attention"
                        value={String(atRiskCount)}
                        hint="At risk or off track"
                        accent={atRiskCount > 0 ? '#e2445c' : '#00c875'}
                    />
                    <Metric
                        label="Completed / Delivered"
                        value={String(deliveredCount)}
                        hint="Ready for renewals & billing"
                        accent="#00c875"
                    />
                    <Panel className="flex h-full min-h-36 flex-col justify-between p-5">
                        <p className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                            Health overview
                        </p>
                        <div className="my-2">
                            <StatusBattery
                                values={filtered.map((p) => p.health)}
                                labels={catalog.health}
                                className="h-3.5"
                            />
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Color breakdown across all projects
                        </p>
                    </Panel>
                </div>

                {director ? (
                    <Panel className="p-4">
                        <button
                            type="button"
                            onClick={() => setShowCategories((prev) => !prev)}
                            className="flex w-full items-center justify-between text-left"
                        >
                            <div className="flex items-center gap-2">
                                {showCategories ? (
                                    <ChevronDown className="size-4 text-[#225175]" />
                                ) : (
                                    <ChevronRight className="size-4 text-[#225175]" />
                                )}
                                <div>
                                    <h2 className="text-sm font-semibold">
                                        Categories of work ({categories.length})
                                    </h2>
                                    <p className="text-xs text-muted-foreground">
                                        The hourly price is the admin rate. Only
                                        you can see it, and it prices the hours
                                        logged on a project.
                                    </p>
                                </div>
                            </div>
                        </button>
                        {showCategories ? (
                            <div className="mt-3 space-y-3 border-t pt-3">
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
                                                    defaultValue={
                                                        category.hourly_rate
                                                    }
                                                    aria-label={`${category.name} price per hour`}
                                                />
                                                <span className="text-xs text-muted-foreground">
                                                    {inr(
                                                        category.hourly_rate ??
                                                            0,
                                                    )}{' '}
                                                    / hour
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
                            </div>
                        ) : null}
                    </Panel>
                ) : null}

                <Input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Filter projects by code, name, customer or owner..."
                    className="max-w-sm bg-white"
                />

                {view === 'kanban' ? (
                    <div className="flex gap-4 overflow-x-auto pb-3">
                        {Object.entries(catalog.project_statuses).map(
                            ([status, label]) => {
                                const rows = filtered.filter(
                                    (project) => project.status === status,
                                );
                                if (rows.length === 0) {
                                    return null;
                                }
                                const tone = statusColor(status);
                                return (
                                    <div
                                        key={status}
                                        className="flex w-96 shrink-0 flex-col rounded-xl border border-[#e6e8ec] bg-[#f7f8fa]"
                                    >
                                        <div
                                            className={`flex items-center justify-between gap-3 rounded-t-xl px-4 py-3 ${tone.bg} ${tone.text}`}
                                        >
                                            <span className="text-xs font-bold tracking-wide uppercase">
                                                {label}
                                            </span>
                                            <span className="rounded-full bg-black/15 px-1.5 py-0.5 text-[10px] font-semibold">
                                                {rows.length}
                                            </span>
                                        </div>
                                        <div className="space-y-3 p-3">
                                            {rows.map((project) => (
                                                <div
                                                    key={project.id}
                                                    className="space-y-3 rounded-xl border border-[#e6e8ec] bg-white p-4 shadow-[0_1px_2px_rgba(12,35,64,0.04)]"
                                                    style={{
                                                        borderLeftWidth: '3px',
                                                        borderLeftColor:
                                                            tone.hex,
                                                    }}
                                                >
                                                    <Link
                                                        href={`/projects/${project.id}`}
                                                        className="block font-semibold hover:text-[#225175]"
                                                    >
                                                        {project.name}
                                                    </Link>
                                                    <p className="text-xs text-muted-foreground">
                                                        {project.code} ·{' '}
                                                        {
                                                            project.customer
                                                                ?.brand_name
                                                        }
                                                    </p>
                                                    <ProgressBar
                                                        done={
                                                            project.done_tasks_count
                                                        }
                                                        total={
                                                            project.tasks_count
                                                        }
                                                    />
                                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                                        <StatusCell
                                                            value={
                                                                project.priority
                                                            }
                                                            options={
                                                                catalog.priorities
                                                            }
                                                            disabled={
                                                                !can.write
                                                            }
                                                            onChange={(
                                                                priority,
                                                            ) =>
                                                                patchProject(
                                                                    project,
                                                                    {
                                                                        priority,
                                                                    },
                                                                )
                                                            }
                                                        />
                                                        <StatusCell
                                                            value={
                                                                project.health
                                                            }
                                                            options={
                                                                catalog.health
                                                            }
                                                            disabled={
                                                                !can.write
                                                            }
                                                            onChange={(
                                                                health,
                                                            ) =>
                                                                patchProject(
                                                                    project,
                                                                    { health },
                                                                )
                                                            }
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                );
                            },
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {Object.entries(catalog.project_statuses).map(
                            ([status, label]) => {
                                const rows = filtered.filter(
                                    (project) => project.status === status,
                                );
                                if (rows.length === 0) return null;
                                return (
                                    <BoardGroup
                                        key={status}
                                        title={label}
                                        statusKey={status}
                                        count={rows.length}
                                        batteryValues={rows.map(
                                            (r) => r.priority,
                                        )}
                                        batteryLabels={catalog.priorities}
                                    >
                                        <div className="hidden grid-cols-[88px_1fr_132px_124px_124px_130px_110px] gap-3 border-b bg-[#f7fbfd] px-4 py-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase lg:grid">
                                            <span>Code</span>
                                            <span>Project & customer</span>
                                            <span>Status</span>
                                            <span>Priority</span>
                                            <span>Health</span>
                                            <span>Tasks</span>
                                            <span>Owner</span>
                                        </div>
                                        {rows.map((project) => (
                                            <div
                                                key={project.id}
                                                className="grid gap-3 border-b px-4 py-3 text-sm transition last:border-b-0 hover:bg-[#f7fbfd] lg:grid-cols-[88px_1fr_132px_124px_124px_130px_110px] lg:items-center"
                                            >
                                                <Link
                                                    href={`/projects/${project.id}`}
                                                    className="font-mono text-xs font-semibold text-[#225175] hover:underline"
                                                >
                                                    {project.code}
                                                </Link>
                                                <div className="min-w-0">
                                                    <Link
                                                        href={`/projects/${project.id}`}
                                                        className="font-medium hover:text-[#225175] hover:underline"
                                                    >
                                                        {project.name}
                                                    </Link>
                                                    <p className="text-xs text-muted-foreground">
                                                        {
                                                            project.customer
                                                                ?.brand_name
                                                        }
                                                        {project.work_category
                                                            ? ` · ${project.work_category.name}`
                                                            : ''}
                                                        {project.target_date
                                                            ? ` · Due ${formatDate(project.target_date)}`
                                                            : ''}
                                                    </p>
                                                </div>
                                                <StatusCell
                                                    value={project.status}
                                                    options={
                                                        catalog.project_statuses
                                                    }
                                                    disabled={!can.write}
                                                    onChange={(next) =>
                                                        patchProject(project, {
                                                            status: next,
                                                        })
                                                    }
                                                />
                                                <StatusCell
                                                    value={project.priority}
                                                    options={catalog.priorities}
                                                    disabled={!can.write}
                                                    onChange={(priority) =>
                                                        patchProject(project, {
                                                            priority,
                                                        })
                                                    }
                                                />
                                                <StatusCell
                                                    value={project.health}
                                                    options={catalog.health}
                                                    disabled={!can.write}
                                                    onChange={(health) =>
                                                        patchProject(project, {
                                                            health,
                                                        })
                                                    }
                                                />
                                                <ProgressBar
                                                    done={
                                                        project.done_tasks_count
                                                    }
                                                    total={project.tasks_count}
                                                />
                                                <span className="truncate text-xs text-muted-foreground">
                                                    {project.owner?.name}
                                                </span>
                                            </div>
                                        ))}
                                    </BoardGroup>
                                );
                            },
                        )}
                    </div>
                )}
            </Page>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>New project</DialogTitle>
                    </DialogHeader>
                    <form
                        className="grid gap-3"
                        onSubmit={form.handleSubmit((values) => {
                            if (
                                parts.includes('other') &&
                                otherTitle.trim() === ''
                            ) {
                                setOtherError('Name the other work.');

                                return;
                            }
                            setOtherError('');
                            router.post('/projects', {
                                ...values,
                                target_date: values.target_date || null,
                                work_category_id:
                                    values.work_category_id || null,
                                parts,
                                other_title: otherTitle.trim() || null,
                            });
                        })}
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
                            <Field
                                label="Name"
                                error={form.formState.errors.name?.message}
                            >
                                <Input {...form.register('name')} />
                            </Field>
                            <Field label="Summary">
                                <Input {...form.register('summary')} />
                            </Field>
                        </CaptureBlock>
                        <fieldset className="grid gap-2 rounded-lg border border-l-4 border-[#e4e0d6] border-l-[#00c875] bg-white p-3">
                            <legend className="px-1 text-[11px] font-semibold tracking-[0.12em] text-[#676879] uppercase">
                                Work on this project
                            </legend>
                            <div className="grid gap-2 sm:grid-cols-2">
                                {(
                                    [
                                        ['testing', 'Testing'],
                                        ['certification', 'Certification'],
                                        ['renewal', 'Renewal'],
                                        ['amc', 'AMC'],
                                        ['other', 'Other'],
                                    ] as const
                                ).map(([key, label]) => (
                                    <label
                                        key={key}
                                        className="flex items-center gap-2 text-sm"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={parts.includes(key)}
                                            onChange={(event) =>
                                                setParts((current) =>
                                                    event.target.checked
                                                        ? [...current, key]
                                                        : current.filter(
                                                              (item) =>
                                                                  item !== key,
                                                          ),
                                                )
                                            }
                                        />
                                        {label}
                                    </label>
                                ))}
                            </div>
                            {parts.includes('other') ? (
                                <>
                                    <Input
                                        value={otherTitle}
                                        aria-label="Name of the other work"
                                        placeholder="Name the other work"
                                        onChange={(event) => {
                                            setOtherTitle(event.target.value);
                                            setOtherError('');
                                        }}
                                    />
                                    {otherError ? (
                                        <p className="text-xs text-destructive">
                                            {otherError}
                                        </p>
                                    ) : null}
                                </>
                            ) : null}
                        </fieldset>
                        <Field label="Category of work">
                            <SearchSelect
                                placeholder="Search categories"
                                emptyLabel="None"
                                value={fieldValue(
                                    form.watch('work_category_id'),
                                )}
                                options={categories.map((category) => ({
                                    value: String(category.id),
                                    label: category.name,
                                }))}
                                onChange={(next) =>
                                    form.setValue('work_category_id', next)
                                }
                            />
                        </Field>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field label="Status">
                                <SearchSelect
                                    placeholder="Search status"
                                    value={form.watch('status')}
                                    options={Object.entries(
                                        catalog.project_statuses,
                                    ).map(([value, label]) => ({
                                        value,
                                        label,
                                    }))}
                                    onChange={(next) =>
                                        form.setValue('status', next)
                                    }
                                />
                            </Field>
                            <Field label="Priority">
                                <SearchSelect
                                    placeholder="Search priority"
                                    value={form.watch('priority')}
                                    options={Object.entries(
                                        catalog.priorities,
                                    ).map(([value, label]) => ({
                                        value,
                                        label,
                                    }))}
                                    onChange={(next) =>
                                        form.setValue('priority', next)
                                    }
                                />
                            </Field>
                            <Field label="Health">
                                <SearchSelect
                                    placeholder="Search health"
                                    value={form.watch('health')}
                                    options={Object.entries(catalog.health).map(
                                        ([value, label]) => ({
                                            value,
                                            label,
                                        }),
                                    )}
                                    onChange={(next) =>
                                        form.setValue('health', next)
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
