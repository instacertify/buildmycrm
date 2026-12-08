import { Head, Link, router, usePage } from '@inertiajs/react';
import { Page, Panel, StatusPill } from '@/components/meridian/ui';
import { controlClass, labelOf } from '@/lib/crm';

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
    manager_id: number | null;
    manager_name: string | null;
    abilities: Record<string, { view: boolean; write: boolean }>;
};

const moduleLabels: Record<string, string> = {
    dashboard: 'Dashboard',
    leads: 'Leads',
    customers: 'Customers',
    projects: 'Projects',
    testing: 'Testing',
    labs: 'Labs',
    certifications: 'Certifications',
    team: 'Team',
    finance: 'Finance',
    knowledge: 'Knowledge',
    seo: 'SEO',
    operations: 'Operations',
};

export default function TeamIndex({ people }: { people: Person[] }) {
    const { catalog, auth } = usePage().props;
    const director = auth.user?.role === 'director';

    return (
        <>
            <Head title="Team" />
            <Page
                eyebrow="Company"
                title="Who is carrying the work"
                description="Each profile shows the role, what that person may open or change, and the team they report to."
            >
                <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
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
                            <p className="mt-3 text-xs text-muted-foreground">
                                Reports to {person.manager_name ?? 'nobody'}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1">
                                {Object.entries(person.abilities)
                                    .filter(([, access]) => access.view)
                                    .map(([module, access]) => (
                                        <span
                                            key={module}
                                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${access.write ? 'bg-[#e3f9ef] text-[#007a47]' : 'bg-[#eaf2ff] text-[#2563c9]'}`}
                                        >
                                            {moduleLabels[module] ?? module}{' '}
                                            {access.write ? 'edit' : 'view'}
                                        </span>
                                    ))}
                            </div>
                            {director ? (
                                <form
                                    className="mt-3 grid gap-2 sm:grid-cols-2"
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        const data = new FormData(
                                            event.currentTarget,
                                        );
                                        router.patch(`/team/${person.id}`, {
                                            role: data.get('role'),
                                            title: data.get('title') || null,
                                            manager_id:
                                                data.get('manager_id') || null,
                                        });
                                    }}
                                >
                                    <select
                                        name="role"
                                        defaultValue={person.role}
                                        className={controlClass}
                                    >
                                        {Object.entries(catalog.roles).map(
                                            ([value, label]) => (
                                                <option
                                                    key={value}
                                                    value={value}
                                                >
                                                    {label}
                                                </option>
                                            ),
                                        )}
                                    </select>
                                    <select
                                        name="manager_id"
                                        defaultValue={person.manager_id ?? ''}
                                        className={controlClass}
                                    >
                                        <option value="">No manager</option>
                                        {people
                                            .filter(
                                                (other) =>
                                                    other.id !== person.id,
                                            )
                                            .map((other) => (
                                                <option
                                                    key={other.id}
                                                    value={other.id}
                                                >
                                                    {other.name}
                                                </option>
                                            ))}
                                    </select>
                                    <button
                                        type="submit"
                                        className="rounded-md bg-[#225175] px-3 py-2 text-xs font-semibold text-white sm:col-span-2"
                                    >
                                        Save profile
                                    </button>
                                </form>
                            ) : null}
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
