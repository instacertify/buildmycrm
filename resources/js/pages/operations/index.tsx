import { Head, Link, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Page, Panel, StatusPill } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import { formatDate, labelOf } from '@/lib/crm';

type Person = { id: number; name: string; role: string; title: string | null };
type Task = {
    id: number;
    title: string;
    status: string;
    due_date: string | null;
    project: string | null;
    href: string;
    person: string | null;
    person_id: number | null;
};
type TestRow = {
    id: number;
    code: string;
    status: string;
    customer: string | null;
    standard: string | null;
    person: string | null;
    person_id: number | null;
};
type LeadRow = {
    id: number;
    company: string;
    stage: string;
    person: string | null;
    person_id: number | null;
};

export default function OperationsIndex({
    scope,
    team,
    tasks,
    tests,
    leads,
}: {
    scope: 'mine' | 'team' | 'desk';
    team: Person[];
    tasks: Task[];
    tests: TestRow[];
    leads: LeadRow[];
}) {
    const { catalog } = usePage().props;
    const [person, setPerson] = useState<number | 'all'>('all');
    const match = (id: number | null) => person === 'all' || id === person;
    const shownTasks = tasks.filter((row) => match(row.person_id));
    const shownTests = tests.filter((row) => match(row.person_id));
    const shownLeads = leads.filter((row) => match(row.person_id));
    const heading =
        scope === 'mine'
            ? 'Work assigned to you'
            : scope === 'team'
              ? 'Your team, in one place'
              : 'Operations across the desk';

    return (
        <>
            <Head title="Operations" />
            <Page
                eyebrow="Company"
                title={heading}
                description="The laboratory runs the test. This is the person handling the file, the team manager they report to, and the business on their name."
            >
                {team.length > 1 ? (
                    <div
                        className="flex flex-wrap gap-2"
                        role="group"
                        aria-label="People on this desk"
                    >
                        <Button
                            type="button"
                            size="sm"
                            aria-pressed={person === 'all'}
                            variant={person === 'all' ? 'default' : 'outline'}
                            onClick={() => setPerson('all')}
                        >
                            Whole team
                        </Button>
                        {team.map((member) => (
                            <Button
                                key={member.id}
                                type="button"
                                size="sm"
                                aria-pressed={person === member.id}
                                variant={
                                    person === member.id ? 'default' : 'outline'
                                }
                                onClick={() => setPerson(member.id)}
                            >
                                {member.name}
                            </Button>
                        ))}
                    </div>
                ) : null}
                <div className="grid gap-4 lg:grid-cols-3">
                    <Panel className="p-4">
                        <p className="text-sm font-semibold">
                            Sales ({shownLeads.length})
                        </p>
                        <div className="mt-3 space-y-2">
                            {shownLeads.map((lead) => (
                                <Link
                                    key={lead.id}
                                    href={`/leads/${lead.id}`}
                                    className="block rounded-lg border p-2 text-sm hover:bg-[#eef7fb]"
                                >
                                    <span className="font-medium">
                                        {lead.company}
                                    </span>
                                    <span className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                                        {lead.person}
                                        <StatusPill
                                            value={lead.stage}
                                            label={labelOf(
                                                catalog.lead_stages,
                                                lead.stage,
                                            )}
                                        />
                                    </span>
                                </Link>
                            ))}
                            {shownLeads.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    No open leads.
                                </p>
                            ) : null}
                        </div>
                    </Panel>
                    <Panel className="p-4">
                        <p className="text-sm font-semibold">
                            Tasks ({shownTasks.length})
                        </p>
                        <div className="mt-3 space-y-2">
                            {shownTasks.map((task) => (
                                <Link
                                    key={task.id}
                                    href={task.href}
                                    className="block rounded-lg border p-2 text-sm hover:bg-[#eef7fb]"
                                >
                                    <span className="font-medium">
                                        {task.title}
                                    </span>
                                    <span className="mt-1 block text-xs text-muted-foreground">
                                        {task.person}
                                        {task.project
                                            ? ` · ${task.project}`
                                            : ''}
                                        {task.due_date
                                            ? ` · ${formatDate(task.due_date)}`
                                            : ''}
                                    </span>
                                </Link>
                            ))}
                            {shownTasks.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    No open tasks.
                                </p>
                            ) : null}
                        </div>
                    </Panel>
                    <Panel className="p-4">
                        <p className="text-sm font-semibold">
                            Tests ({shownTests.length})
                        </p>
                        <div className="mt-3 space-y-2">
                            {shownTests.map((order) => (
                                <Link
                                    key={order.id}
                                    href="/testing"
                                    className="block rounded-lg border p-2 text-sm hover:bg-[#eef7fb]"
                                >
                                    <span className="font-mono text-xs font-semibold text-[#225175]">
                                        {order.code}
                                    </span>
                                    <span className="mt-1 block text-xs text-muted-foreground">
                                        {order.customer} · {order.standard} ·{' '}
                                        {order.person}
                                    </span>
                                </Link>
                            ))}
                            {shownTests.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    No open tests.
                                </p>
                            ) : null}
                        </div>
                    </Panel>
                </div>
            </Page>
        </>
    );
}

OperationsIndex.layout = {
    breadcrumbs: [{ title: 'Operations', href: '/operations' }],
};
