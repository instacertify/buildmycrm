import { Head, router, usePage } from '@inertiajs/react';
import { Fragment, type FormEvent, useState } from 'react';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { labelOf } from '@/lib/crm';

type Levels = Record<string, 'none' | 'read' | 'write'>;
type Person = {
    id: number;
    name: string;
    email: string;
    role: string;
    title: string | null;
    manager_id: number | null;
    permissions: Levels | null;
};

const choices = [
    ['none', 'No access'],
    ['read', 'View'],
    ['write', 'Edit'],
] as const;

type Section = {
    label: string;
    items: { key: string; label: string }[];
};

export default function PeopleSettings({
    sections,
    presets,
    people,
    adminEmail,
}: {
    sections: Section[];
    modules: Record<string, string>;
    presets: Record<string, Levels>;
    people: Person[];
    adminEmail: string;
}) {
    const { catalog, auth } = usePage().props;
    const [editing, setEditing] = useState<Person | null>(null);
    const [removing, setRemoving] = useState<number | null>(null);
    const [role, setRole] = useState('consultant');
    const [access, setAccess] = useState<Levels>(presets.consultant ?? {});

    function startNew() {
        setEditing(null);
        setRole('consultant');
        setAccess({ ...presets.consultant });
    }

    function startEdit(person: Person) {
        setEditing(person);
        setRole(person.role);
        setAccess(person.permissions ?? { ...presets[person.role] });
    }

    function changeRole(next: string) {
        setRole(next);
        setAccess({ ...presets[next] });
    }

    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const payload = {
            name: data.get('name'),
            email: data.get('email'),
            password: data.get('password') || null,
            password_confirmation: data.get('password_confirmation') || null,
            role,
            title: data.get('title') || null,
            manager_id: data.get('manager_id') || null,
            permissions: access,
        };
        if (editing) {
            router.patch(`/settings/people/${editing.id}`, payload, {
                preserveScroll: true,
            });

            return;
        }
        router.post('/settings/people', payload, {
            preserveScroll: true,
            onSuccess: () => startNew(),
        });
    }

    function remove(person: Person) {
        router.delete(`/settings/people/${person.id}`, {
            preserveScroll: true,
            onFinish: () => setRemoving(null),
        });
    }

    function setSection(section: Section, level: Levels[string]) {
        setAccess((current) => {
            const next = { ...current };

            for (const item of section.items) {
                next[item.key] = level;
            }

            return next;
        });
    }

    return (
        <>
            <Head title="People" />
            <div className="space-y-8">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <Heading
                        variant="small"
                        title="Accounts"
                        description="Open a sign-in, choose each section and subsection, or remove an account. The desk admin keeps full control."
                    />
                    <a
                        href="/settings/export"
                        className="inline-flex h-8 items-center rounded-md border border-[#e6e8ec] bg-white px-3 text-sm font-medium"
                    >
                        Download all data (Excel)
                    </a>
                </div>
                <ul className="divide-y rounded-xl border">
                    {people.map((person) => (
                        <li
                            key={person.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm"
                        >
                            <div className="min-w-0">
                                <p className="font-medium">{person.name}</p>
                                <p className="truncate text-xs text-muted-foreground">
                                    {person.email} ·{' '}
                                    {labelOf(catalog.roles, person.role)}
                                </p>
                            </div>
                            {person.id === auth.user?.id ||
                            person.email.toLowerCase() ===
                                adminEmail.toLowerCase() ? (
                                <span className="text-xs text-muted-foreground">
                                    {person.email.toLowerCase() ===
                                    adminEmail.toLowerCase()
                                        ? 'Desk admin'
                                        : 'You'}
                                </span>
                            ) : (
                                <div className="flex flex-wrap gap-2">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => startEdit(person)}
                                    >
                                        Access
                                    </Button>
                                    {removing === person.id ? (
                                        <>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="destructive"
                                                onClick={() => remove(person)}
                                            >
                                                Remove account
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="ghost"
                                                onClick={() =>
                                                    setRemoving(null)
                                                }
                                            >
                                                Keep
                                            </Button>
                                        </>
                                    ) : (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            onClick={() =>
                                                setRemoving(person.id)
                                            }
                                        >
                                            Remove
                                        </Button>
                                    )}
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
                <form className="grid gap-4" onSubmit={save}>
                    <div className="flex items-center justify-between gap-3">
                        <h2 className="text-sm font-semibold">
                            {editing
                                ? `Access for ${editing.name}`
                                : 'New person'}
                        </h2>
                        {editing ? (
                            <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={startNew}
                            >
                                New person
                            </Button>
                        ) : null}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="grid gap-1.5">
                            <Label htmlFor="person-name">Name</Label>
                            <Input
                                id="person-name"
                                name="name"
                                key={editing?.id ?? 'new'}
                                defaultValue={editing?.name ?? ''}
                                required
                            />
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="person-email">Email</Label>
                            <Input
                                id="person-email"
                                name="email"
                                type="email"
                                key={`email-${editing?.id ?? 'new'}`}
                                defaultValue={editing?.email ?? ''}
                                required
                            />
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="person-password">
                                {editing
                                    ? 'New password (optional)'
                                    : 'Password'}
                            </Label>
                            <Input
                                id="person-password"
                                name="password"
                                type="password"
                                autoComplete="new-password"
                                required={!editing}
                                minLength={8}
                            />
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="person-password-confirm">
                                Confirm password
                            </Label>
                            <Input
                                id="person-password-confirm"
                                name="password_confirmation"
                                type="password"
                                autoComplete="new-password"
                                required={!editing}
                                minLength={8}
                            />
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="person-role">Role</Label>
                            <select
                                id="person-role"
                                className="h-9 rounded-md border bg-white px-3 text-sm"
                                value={role}
                                onChange={(event) =>
                                    changeRole(event.target.value)
                                }
                            >
                                {Object.entries(catalog.roles).map(
                                    ([value, label]) => (
                                        <option key={value} value={value}>
                                            {label}
                                        </option>
                                    ),
                                )}
                            </select>
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="person-title">Title</Label>
                            <Input
                                id="person-title"
                                name="title"
                                key={`title-${editing?.id ?? 'new'}`}
                                defaultValue={editing?.title ?? ''}
                            />
                        </div>
                        <div className="grid gap-1.5 sm:col-span-2">
                            <Label htmlFor="person-manager">Reports to</Label>
                            <select
                                id="person-manager"
                                name="manager_id"
                                key={`manager-${editing?.id ?? 'new'}`}
                                defaultValue={editing?.manager_id ?? ''}
                                className="h-9 rounded-md border bg-white px-3 text-sm"
                            >
                                <option value="">No manager</option>
                                {people
                                    .filter(
                                        (person) => person.id !== editing?.id,
                                    )
                                    .map((person) => (
                                        <option
                                            key={person.id}
                                            value={person.id}
                                        >
                                            {person.name}
                                        </option>
                                    ))}
                            </select>
                        </div>
                    </div>
                    <div className="overflow-x-auto rounded-xl border">
                        <table className="w-full min-w-[520px] text-sm">
                            <thead className="border-b text-left text-xs text-muted-foreground">
                                <tr>
                                    <th className="px-3 py-2 font-medium">
                                        Area
                                    </th>
                                    {choices.map(([, label]) => (
                                        <th
                                            key={label}
                                            className="px-3 py-2 font-medium"
                                        >
                                            {label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {sections.map((section) => (
                                    <Fragment key={section.label}>
                                        <tr className="border-b bg-[#f7f8fa]">
                                            <td className="px-3 py-2 font-semibold">
                                                {section.label}
                                            </td>
                                            {choices.map(([value, label]) => (
                                                <td
                                                    key={value}
                                                    className="px-3 py-2"
                                                >
                                                    <button
                                                        type="button"
                                                        className="text-xs font-semibold text-[#0c2340] underline-offset-2 hover:underline"
                                                        onClick={() =>
                                                            setSection(
                                                                section,
                                                                value,
                                                            )
                                                        }
                                                    >
                                                        All{' '}
                                                        {label.toLowerCase()}
                                                    </button>
                                                </td>
                                            ))}
                                        </tr>
                                        {section.items.map((item) => (
                                            <tr
                                                key={item.key}
                                                className="border-b last:border-0"
                                            >
                                                <td className="px-3 py-2 pl-6">
                                                    {item.label}
                                                </td>
                                                {choices.map(([value]) => (
                                                    <td
                                                        key={value}
                                                        className="px-3 py-2"
                                                    >
                                                        <input
                                                            type="radio"
                                                            name={`access-${item.key}`}
                                                            checked={
                                                                (access[
                                                                    item.key
                                                                ] ?? 'none') ===
                                                                value
                                                            }
                                                            onChange={() =>
                                                                setAccess(
                                                                    (
                                                                        current,
                                                                    ) => ({
                                                                        ...current,
                                                                        [item.key]:
                                                                            value,
                                                                    }),
                                                                )
                                                            }
                                                            aria-label={`${item.label} ${value}`}
                                                        />
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </Fragment>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <Button type="submit" className="w-fit">
                        {editing ? 'Save access' : 'Create person'}
                    </Button>
                </form>
            </div>
        </>
    );
}

PeopleSettings.layout = {
    breadcrumbs: [{ title: 'People', href: '/settings/people' }],
};
