import { Head, router, usePage } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';
import { StatusCell } from '@/components/meridian/board-ui';
import { Field, Page, Panel } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import { controlClass, formatDate, useCan } from '@/lib/crm';

type Entry = {
    id: number;
    kind: string;
    title: string;
    channel: string | null;
    url: string | null;
    status: string;
    worked_on: string;
    notes: string | null;
    user?: { id: number; name: string } | null;
};

function todayKey(): string {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return `${now.getFullYear()}-${month}-${day}`;
}

export default function SeoIndex({
    entries,
    ownOnly,
}: {
    entries: Entry[];
    ownOnly: boolean;
}) {
    const { catalog } = usePage().props;
    const can = useCan('seo');
    const [filter, setFilter] = useState<'today' | 'all'>('today');
    const today = todayKey();
    const visible =
        filter === 'today'
            ? entries.filter((entry) => entry.worked_on.slice(0, 10) === today)
            : entries;

    function create(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        router.post('/seo', {
            kind: data.get('kind'),
            title: data.get('title'),
            channel: data.get('channel') || null,
            url: data.get('url') || null,
            status: data.get('status'),
            worked_on: data.get('worked_on'),
            notes: data.get('notes') || null,
        });
        event.currentTarget.reset();
    }

    return (
        <>
            <Head title="SEO" />
            <Page
                eyebrow="Company"
                title="SEO desk"
                description={
                    ownOnly
                        ? 'Log the posts and tasks you finish. HR and the director read the same list each day.'
                        : 'What the SEO team planned, started, and finished. Filter to today to measure the day.'
                }
                actions={
                    <div className="flex rounded-lg border bg-card p-0.5">
                        <Button
                            type="button"
                            size="sm"
                            variant={filter === 'today' ? 'default' : 'ghost'}
                            onClick={() => setFilter('today')}
                        >
                            Today
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant={filter === 'all' ? 'default' : 'ghost'}
                            onClick={() => setFilter('all')}
                        >
                            All days
                        </Button>
                    </div>
                }
            >
                <div className="grid gap-3">
                    {visible.map((entry) => (
                        <Panel key={entry.id} className="p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                                        {entry.kind}
                                        {entry.channel
                                            ? ` · ${entry.channel}`
                                            : ''}
                                        {entry.user
                                            ? ` · ${entry.user.name}`
                                            : ''}
                                    </p>
                                    <p className="font-medium">{entry.title}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {formatDate(entry.worked_on)}
                                        {entry.url ? (
                                            <>
                                                {' '}
                                                ·{' '}
                                                <a
                                                    href={entry.url}
                                                    className="text-[#225175] hover:underline"
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    Open
                                                </a>
                                            </>
                                        ) : null}
                                    </p>
                                    {entry.notes ? (
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {entry.notes}
                                        </p>
                                    ) : null}
                                </div>
                                <StatusCell
                                    value={entry.status}
                                    options={catalog.seo_statuses}
                                    disabled={!can.write}
                                    onChange={(status) =>
                                        router.patch(`/seo/${entry.id}`, {
                                            kind: entry.kind,
                                            title: entry.title,
                                            channel: entry.channel,
                                            url: entry.url,
                                            status,
                                            worked_on: entry.worked_on.slice(
                                                0,
                                                10,
                                            ),
                                            notes: entry.notes,
                                        })
                                    }
                                />
                            </div>
                        </Panel>
                    ))}
                    {visible.length === 0 ? (
                        <Panel className="p-6 text-sm text-muted-foreground">
                            Nothing logged for this view.
                        </Panel>
                    ) : null}
                </div>

                {can.write ? (
                    <Panel className="p-4">
                        <h2 className="text-sm font-medium">Log work</h2>
                        <form
                            className="mt-3 grid gap-3 md:grid-cols-2"
                            onSubmit={create}
                        >
                            <Field label="Kind">
                                <select
                                    name="kind"
                                    className={controlClass}
                                    defaultValue="post"
                                >
                                    <option value="post">Post</option>
                                    <option value="task">Task</option>
                                </select>
                            </Field>
                            <Field label="Status">
                                <select
                                    name="status"
                                    className={controlClass}
                                    defaultValue="done"
                                >
                                    {Object.entries(catalog.seo_statuses).map(
                                        ([value, label]) => (
                                            <option key={value} value={value}>
                                                {label}
                                            </option>
                                        ),
                                    )}
                                </select>
                            </Field>
                            <Field label="Title">
                                <input
                                    name="title"
                                    className={controlClass}
                                    required
                                />
                            </Field>
                            <Field label="Channel">
                                <input
                                    name="channel"
                                    className={controlClass}
                                    placeholder="Blog, LinkedIn, site page"
                                />
                            </Field>
                            <Field label="Link">
                                <input
                                    name="url"
                                    type="url"
                                    className={controlClass}
                                    placeholder="https://"
                                />
                            </Field>
                            <Field label="Day">
                                <input
                                    name="worked_on"
                                    type="date"
                                    className={controlClass}
                                    required
                                    defaultValue={today}
                                />
                            </Field>
                            <div className="md:col-span-2">
                                <Field label="Note">
                                    <input
                                        name="notes"
                                        className={controlClass}
                                    />
                                </Field>
                            </div>
                            <Button type="submit">Save</Button>
                        </form>
                    </Panel>
                ) : null}
            </Page>
        </>
    );
}

SeoIndex.layout = { breadcrumbs: [{ title: 'SEO', href: '/seo' }] };
