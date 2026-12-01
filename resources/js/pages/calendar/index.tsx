import { Head, Link, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Page, Panel, StatusPill } from '@/components/meridian/ui';
import { formatDate } from '@/lib/crm';

type Event = {
    date: string;
    kind: string;
    title: string;
    meta: string;
    href: string;
};

export default function CalendarIndex({
    month,
    label,
    previous,
    next,
    events,
}: {
    month: string;
    label: string;
    previous: string;
    next: string;
    events: Event[];
}) {
    const dates = Array.from(new Set(events.map((event) => event.date))).sort();

    return (
        <>
            <Head title={`Calendar ${label}`} />
            <Page
                eyebrow="Team"
                title={label}
                description="Tasks, lead follow-ups, samples due in, and certificates expiring this month, so the desk stays aligned."
                actions={
                    <>
                        <Button
                            variant="outline"
                            type="button"
                            onClick={() =>
                                router.get(
                                    '/calendar',
                                    { month: previous },
                                    { preserveState: true },
                                )
                            }
                        >
                            Previous
                        </Button>
                        <Button
                            variant="outline"
                            type="button"
                            onClick={() =>
                                router.get(
                                    '/calendar',
                                    { month: next },
                                    { preserveState: true },
                                )
                            }
                        >
                            Next
                        </Button>
                    </>
                }
            >
                <p className="sr-only">{month}</p>
                {dates.length === 0 ? (
                    <Panel className="p-6 text-sm text-muted-foreground">
                        Nothing is dated in {label}.
                    </Panel>
                ) : (
                    <div className="grid gap-3">
                        {dates.map((date) => (
                            <Panel key={date} className="p-4">
                                <p className="text-sm font-medium">
                                    {formatDate(date)}
                                </p>
                                <ul className="mt-3 grid gap-2">
                                    {events
                                        .filter((event) => event.date === date)
                                        .map((event) => (
                                            <li
                                                key={`${event.kind}-${event.href}-${event.title}`}
                                            >
                                                <Link
                                                    href={event.href}
                                                    className="flex flex-wrap items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted/50"
                                                >
                                                    <StatusPill
                                                        value={event.kind.toLowerCase()}
                                                        label={event.kind}
                                                    />
                                                    <span className="text-sm">
                                                        {event.title}
                                                    </span>
                                                    <span className="text-xs text-muted-foreground">
                                                        {event.meta}
                                                    </span>
                                                </Link>
                                            </li>
                                        ))}
                                </ul>
                            </Panel>
                        ))}
                    </div>
                )}
            </Page>
        </>
    );
}

CalendarIndex.layout = {
    breadcrumbs: [{ title: 'Calendar', href: '/calendar' }],
};
