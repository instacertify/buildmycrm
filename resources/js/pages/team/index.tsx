import { Head, Link, usePage } from '@inertiajs/react';
import { Page, Panel, StatusPill } from '@/components/meridian/ui';
import { labelOf } from '@/lib/crm';

type Item = {
    id: number;
    title: string;
    meta?: string;
    status?: string;
    stage?: string;
    href: string;
    project?: string;
};
type Person = {
    id: number;
    name: string;
    title: string | null;
    role: string;
    accent: string;
    capacity_hours: number;
    load_hours: number;
    load: number;
    tasks: Item[];
    tests: Item[];
    certifications: Item[];
    leads: Item[];
};

export default function TeamIndex({ people }: { people: Person[] }) {
    const { catalog } = usePage().props;

    return (
        <>
            <Head title="Team" />
            <Page
                eyebrow="Company"
                title="Who is carrying the work"
                description="Open tasks, tests, certification files and leads against each person's week."
            >
                <div className="grid gap-4 xl:grid-cols-2">
                    {people.map((person) => (
                        <Panel key={person.id} className="p-4">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <span
                                        className="flex size-9 items-center justify-center rounded-full text-xs font-semibold text-white"
                                        style={{ background: person.accent }}
                                    >
                                        {person.name
                                            .split(' ')
                                            .map((part) => part[0])
                                            .slice(0, 2)
                                            .join('')}
                                    </span>
                                    <div>
                                        <p className="font-medium">
                                            {person.name}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {person.title &&
                                            person.title !==
                                                labelOf(
                                                    catalog.roles,
                                                    person.role,
                                                )
                                                ? `${person.title} · ${labelOf(catalog.roles, person.role)}`
                                                : person.title ||
                                                  labelOf(
                                                      catalog.roles,
                                                      person.role,
                                                  )}
                                        </p>
                                    </div>
                                </div>
                                <p className="font-mono text-xs">
                                    {person.load_hours}h /{' '}
                                    {person.capacity_hours}h
                                </p>
                            </div>
                            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                                <div
                                    className="h-2 rounded-full"
                                    style={{
                                        width: `${Math.min(person.load, 1.4) * 70}%`,
                                        background:
                                            person.load > 1
                                                ? '#c8490f'
                                                : person.accent,
                                    }}
                                />
                            </div>
                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                <Pile title="Tasks" items={person.tasks} />
                                <Pile title="Tests" items={person.tests} />
                                <Pile
                                    title="Certifications"
                                    items={person.certifications}
                                />
                                <Pile
                                    title="Leads"
                                    items={person.leads.map((lead) => ({
                                        ...lead,
                                        status: lead.stage,
                                    }))}
                                />
                            </div>
                        </Panel>
                    ))}
                </div>
            </Page>
        </>
    );
}

function Pile({ title, items }: { title: string; items: Item[] }) {
    return (
        <div>
            <p className="text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
                {title}
            </p>
            <div className="mt-1 space-y-1">
                {items.slice(0, 4).map((item) => (
                    <Link
                        key={`${title}-${item.id}`}
                        href={item.href}
                        className="block text-sm"
                    >
                        <span className="font-medium">{item.title}</span>
                        {item.meta || item.project ? (
                            <span className="block text-xs text-muted-foreground">
                                {item.meta ?? item.project}
                            </span>
                        ) : null}
                        {item.status ? (
                            <StatusPill value={item.status} />
                        ) : null}
                    </Link>
                ))}
                {items.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Clear</p>
                ) : null}
            </div>
        </div>
    );
}

TeamIndex.layout = { breadcrumbs: [{ title: 'Team', href: '/team' }] };
