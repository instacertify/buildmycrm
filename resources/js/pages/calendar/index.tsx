import { Head, Link, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Page, Panel, StatusPill } from '@/components/meridian/ui';

type Event = {
    date: string;
    kind: string;
    title: string;
    meta: string;
    href: string;
    person_id: number | null;
};
type Person = {
    id: number;
    name: string;
    accent: string;
    open_tests: number;
};

export default function CalendarIndex({
    month,
    label,
    previous,
    next,
    person,
    people,
    events,
}: {
    month: string;
    label: string;
    previous: string;
    next: string;
    person: number | null;
    people: Person[];
    events: Event[];
}) {
    const [year, monthNumber] = month.split('-').map(Number);
    const first = new Date(year, monthNumber - 1, 1);
    const days = new Date(year, monthNumber, 0).getDate();
    const pad = (first.getDay() + 6) % 7;
    const cells = [
        ...Array.from({ length: pad }, () => null),
        ...Array.from({ length: days }, (_, index) => index + 1),
    ];
    while (cells.length % 7 !== 0) {
        cells.push(null);
    }
    const keyFor = (day: number) => `${month}-${String(day).padStart(2, '0')}`;
    const go = (target: string, who: number | null = person) =>
        router.get(
            '/calendar',
            { month: target, person: who ?? undefined },
            { preserveState: true },
        );

    return (
        <>
            <Head title={`Testing calendar ${label}`} />
            <Page
                eyebrow="Team"
                title={label}
                description="The testing calendar for the desk. Pick a person to see the tests, reports and tasks they are carrying this month."
                actions={
                    <>
                        <Button
                            variant="outline"
                            type="button"
                            onClick={() => go(previous)}
                        >
                            Previous
                        </Button>
                        <Button
                            variant="outline"
                            type="button"
                            onClick={() => go(next)}
                        >
                            Next
                        </Button>
                    </>
                }
            >
                <div className="flex flex-wrap gap-2">
                    <Button
                        type="button"
                        size="sm"
                        variant={person === null ? 'default' : 'outline'}
                        onClick={() => go(month, null)}
                    >
                        Everyone
                    </Button>
                    {people.map((member) => (
                        <Button
                            key={member.id}
                            type="button"
                            size="sm"
                            variant={
                                person === member.id ? 'default' : 'outline'
                            }
                            onClick={() => go(month, member.id)}
                        >
                            <span
                                className="size-2 rounded-full"
                                style={{ background: member.accent }}
                            />
                            {member.name.split(' ')[0]}
                            <span className="text-xs opacity-70">
                                {member.open_tests}
                            </span>
                        </Button>
                    ))}
                </div>

                <Panel className="overflow-hidden p-2">
                    <div className="grid grid-cols-7 gap-1 text-center text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
                            (day) => (
                                <p key={day} className="py-2">
                                    {day}
                                </p>
                            ),
                        )}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                        {cells.map((day, index) => {
                            const date = day ? keyFor(day) : '';
                            const items = events.filter(
                                (event) => event.date === date,
                            );
                            return (
                                <div
                                    key={`${month}-${index}`}
                                    className="min-h-24 rounded-md border border-transparent bg-[#eef7fb]/60 p-1.5"
                                >
                                    {day ? (
                                        <>
                                            <p className="text-xs font-medium text-[#225175]">
                                                {day}
                                            </p>
                                            <div className="mt-1 space-y-1">
                                                {items
                                                    .slice(0, 3)
                                                    .map((event) => (
                                                        <Link
                                                            key={`${event.kind}-${event.title}-${event.href}`}
                                                            href={event.href}
                                                            className={`block truncate rounded px-1 py-0.5 text-[10px] ${event.kind === 'Testing' || event.kind === 'Report' ? 'bg-[#fff1e8] text-[#c8490f]' : 'bg-white text-[#225175]'}`}
                                                        >
                                                            {event.title}
                                                        </Link>
                                                    ))}
                                                {items.length > 3 ? (
                                                    <p className="text-[10px] text-muted-foreground">
                                                        +{items.length - 3}
                                                    </p>
                                                ) : null}
                                            </div>
                                        </>
                                    ) : null}
                                </div>
                            );
                        })}
                    </div>
                </Panel>

                <Panel className="p-4">
                    <p className="text-sm font-medium">On the calendar</p>
                    {events.length === 0 ? (
                        <p className="mt-3 text-sm text-muted-foreground">
                            Nothing is dated in {label}
                            {person ? ' for this person' : ''}.
                        </p>
                    ) : (
                        <ul className="mt-3 grid gap-2">
                            {events
                                .slice()
                                .sort((a, b) => a.date.localeCompare(b.date))
                                .map((event) => (
                                    <li
                                        key={`${event.date}-${event.kind}-${event.title}-${event.href}`}
                                    >
                                        <Link
                                            href={event.href}
                                            className="flex flex-wrap items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted/50"
                                        >
                                            <span className="w-24 text-xs text-muted-foreground">
                                                {event.date.slice(8)}{' '}
                                                {label.split(' ')[0]}
                                            </span>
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
                    )}
                </Panel>
            </Page>
        </>
    );
}

CalendarIndex.layout = {
    breadcrumbs: [{ title: 'Calendar', href: '/calendar' }],
};
