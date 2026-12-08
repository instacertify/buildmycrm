import { Head, router, usePage } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';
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

export default function PeopleSettings({
    modules,
    presets,
    people,
}: {
    modules: Record<string, string>;
    presets: Record<string, Levels>;
    people: Person[];
}) {
    const { catalog, auth } = usePage().props;
    const [editing, setEditing] = useState<Person | null>(null);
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

    return (
        <>
            <Head title="People" />
            <div className="space-y-8">
                <Heading
                    variant="small"
                    title="People"
                    description="Only an admin can open an account. Choose what that person can view or edit."
                />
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
                            {person.id === auth.user?.id ? (
                                <span className="text-xs text-muted-foreground">
                                    You
                                </span>
                            ) : (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => startEdit(person)}
                                >
                                    Access
                                </Button>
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
                                {Object.entries(modules).map(([key, label]) => (
                                    <tr
                                        key={key}
                                        className="border-b last:border-0"
                                    >
                                        <td className="px-3 py-2">{label}</td>
                                        {choices.map(([value]) => (
                                            <td
                                                key={value}
                                                className="px-3 py-2"
                                            >
                                                <input
                                                    type="radio"
                                                    name={`access-${key}`}
                                                    checked={
                                                        (access[key] ??
                                                            'none') === value
                                                    }
                                                    onChange={() =>
                                                        setAccess(
                                                            (current) => ({
                                                                ...current,
                                                                [key]: value,
                                                            }),
                                                        )
                                                    }
                                                    aria-label={`${label} ${value}`}
                                                />
                                            </td>
                                        ))}
                                    </tr>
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
