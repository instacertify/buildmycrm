import { Head, router, usePage } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';
import { Page, Panel } from '@/components/meridian/ui';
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

export default function AdminPeople({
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
    const [removing, setRemoving] = useState<number | null>(null);
    const [formKey, setFormKey] = useState(0);
    const [role, setRole] = useState('consultant');
    const [access, setAccess] = useState<Levels>(presets.consultant ?? {});
    const directors = people.filter(
        (person) => person.role === 'director',
    ).length;

    function startNew() {
        setEditing(null);
        setRole('consultant');
        setAccess({ ...presets.consultant });
        setFormKey((current) => current + 1);
    }

    function startEdit(person: Person) {
        setEditing(person);
        setRemoving(null);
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

    return (
        <>
            <Head title="Accounts" />
            <Page
                eyebrow="Admin"
                title="Accounts"
                description="Open a sign-in for a new person, change what they can do, or remove an account. Only an admin can do this."
            >
                <Panel className="p-4">
                    <ul className="divide-y divide-[#e6e8ec]">
                        {people.map((person) => {
                            const own = person.id === auth.user?.id;
                            const lastAdmin =
                                person.role === 'director' && directors < 2;

                            return (
                                <li
                                    key={person.id}
                                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                                >
                                    <div className="min-w-0">
                                        <p className="font-medium">
                                            {person.name}
                                        </p>
                                        <p className="truncate text-xs text-[#5c6570]">
                                            {person.email} ·{' '}
                                            {labelOf(
                                                catalog.roles,
                                                person.role,
                                            )}
                                        </p>
                                    </div>
                                    {own || lastAdmin ? (
                                        <span className="text-xs text-[#5c6570]">
                                            {own
                                                ? 'Your account'
                                                : 'Last admin'}
                                        </span>
                                    ) : (
                                        <div className="flex flex-wrap gap-2">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    startEdit(person)
                                                }
                                            >
                                                Manage account
                                            </Button>
                                            {removing === person.id ? (
                                                <>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="destructive"
                                                        onClick={() =>
                                                            remove(person)
                                                        }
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
                            );
                        })}
                    </ul>
                </Panel>
                <Panel className="p-4">
                    <form className="grid gap-4" onSubmit={save}>
                        <div className="flex items-center justify-between gap-3">
                            <h2 className="text-sm font-semibold">
                                {editing
                                    ? `Manage ${editing.name}`
                                    : 'Create an account'}
                            </h2>
                            {editing ? (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={startNew}
                                >
                                    New account
                                </Button>
                            ) : null}
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="grid gap-1.5">
                                <Label htmlFor="person-name">Name</Label>
                                <Input
                                    id="person-name"
                                    name="name"
                                    key={`${formKey}-${editing?.id ?? 'new'}`}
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
                                    key={`email-${formKey}-${editing?.id ?? 'new'}`}
                                    defaultValue={editing?.email ?? ''}
                                    required
                                />
                            </div>
                            <div className="grid gap-1.5">
                                <Label htmlFor="person-password">
                                    {editing
                                        ? 'New password, if it should change'
                                        : 'Password'}
                                </Label>
                                <Input
                                    id="person-password"
                                    name="password"
                                    type="password"
                                    key={`password-${formKey}-${editing?.id ?? 'new'}`}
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
                                    key={`confirm-${formKey}-${editing?.id ?? 'new'}`}
                                    autoComplete="new-password"
                                    required={!editing}
                                    minLength={8}
                                />
                            </div>
                            <div className="grid gap-1.5">
                                <Label htmlFor="person-role">Role</Label>
                                <select
                                    id="person-role"
                                    className="h-9 rounded-md border border-[#e6e8ec] bg-white px-3 text-sm"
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
                                    key={`title-${formKey}-${editing?.id ?? 'new'}`}
                                    defaultValue={editing?.title ?? ''}
                                />
                            </div>
                            <div className="grid gap-1.5 sm:col-span-2">
                                <Label htmlFor="person-manager">
                                    Reports to
                                </Label>
                                <select
                                    id="person-manager"
                                    name="manager_id"
                                    key={`manager-${formKey}-${editing?.id ?? 'new'}`}
                                    defaultValue={editing?.manager_id ?? ''}
                                    className="h-9 rounded-md border border-[#e6e8ec] bg-white px-3 text-sm"
                                >
                                    <option value="">No manager</option>
                                    {people
                                        .filter(
                                            (person) =>
                                                person.id !== editing?.id,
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
                        <div className="overflow-x-auto rounded-xl border border-[#e6e8ec]">
                            <table className="w-full min-w-[520px] text-sm">
                                <thead className="border-b border-[#e6e8ec] text-left text-xs text-[#5c6570]">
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
                                    {Object.entries(modules).map(
                                        ([key, label]) => (
                                            <tr
                                                key={key}
                                                className="border-b border-[#e6e8ec] last:border-0"
                                            >
                                                <td className="px-3 py-2">
                                                    {label}
                                                </td>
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
                                                                    'none') ===
                                                                value
                                                            }
                                                            onChange={() =>
                                                                setAccess(
                                                                    (
                                                                        current,
                                                                    ) => ({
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
                                        ),
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <Button type="submit" className="w-fit">
                            {editing ? 'Save account' : 'Create account'}
                        </Button>
                    </form>
                </Panel>
            </Page>
        </>
    );
}
