import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const tones: Record<string, string> = {
    new: 'bg-slate-100 text-slate-700',
    qualified: 'bg-sky-50 text-sky-800',
    scoping: 'bg-amber-50 text-amber-800',
    quoted: 'bg-violet-50 text-violet-800',
    won: 'bg-emerald-50 text-emerald-800',
    lost: 'bg-zinc-100 text-zinc-500',
    active: 'bg-emerald-50 text-emerald-800',
    onboarding: 'bg-sky-50 text-sky-800',
    dormant: 'bg-zinc-100 text-zinc-500',
    backlog: 'bg-zinc-100 text-zinc-600',
    planned: 'bg-sky-50 text-sky-800',
    review: 'bg-amber-50 text-amber-800',
    done: 'bg-emerald-50 text-emerald-800',
    cancelled: 'bg-zinc-100 text-zinc-500',
    todo: 'bg-zinc-100 text-zinc-600',
    doing: 'bg-amber-50 text-amber-800',
    urgent: 'bg-rose-50 text-rose-700',
    high: 'bg-orange-50 text-orange-800',
    medium: 'bg-slate-100 text-slate-700',
    low: 'bg-zinc-100 text-zinc-500',
    on_track: 'bg-emerald-50 text-emerald-800',
    at_risk: 'bg-amber-50 text-amber-800',
    off_track: 'bg-rose-50 text-rose-700',
    intake: 'bg-slate-100 text-slate-700',
    sample_due: 'bg-amber-50 text-amber-800',
    at_lab: 'bg-sky-50 text-sky-800',
    testing: 'bg-violet-50 text-violet-800',
    report_draft: 'bg-orange-50 text-orange-800',
    issued: 'bg-emerald-50 text-emerald-800',
    closed: 'bg-zinc-100 text-zinc-500',
    draft: 'bg-slate-100 text-slate-700',
    sent: 'bg-sky-50 text-sky-800',
    accepted: 'bg-emerald-50 text-emerald-800',
    declined: 'bg-rose-50 text-rose-700',
    expired: 'bg-zinc-100 text-zinc-500',
    partial: 'bg-amber-50 text-amber-800',
    paid: 'bg-emerald-50 text-emerald-800',
    overdue: 'bg-rose-50 text-rose-700',
    void: 'bg-zinc-100 text-zinc-500',
    documents: 'bg-slate-100 text-slate-700',
    application: 'bg-sky-50 text-sky-800',
    query: 'bg-amber-50 text-amber-800',
    grant: 'bg-emerald-50 text-emerald-800',
    surveillance: 'bg-violet-50 text-violet-800',
    portal: 'bg-sky-50 text-sky-800',
    returns: 'bg-orange-50 text-orange-800',
    intact: 'bg-emerald-50 text-emerald-800',
    damaged: 'bg-rose-50 text-rose-700',
    pending: 'bg-amber-50 text-amber-800',
    initiated: 'bg-sky-50 text-sky-800',
    sample: 'bg-amber-50 text-amber-800',
    report: 'bg-orange-50 text-orange-800',
    hold: 'bg-zinc-100 text-zinc-600',
    awaited: 'bg-amber-50 text-amber-800',
    received: 'bg-sky-50 text-sky-800',
    in_transit: 'bg-violet-50 text-violet-800',
    at_office: 'bg-slate-100 text-slate-700',
    reported: 'bg-emerald-50 text-emerald-800',
    discarded: 'bg-zinc-100 text-zinc-500',
    complete: 'bg-emerald-50 text-emerald-800',
    task: 'bg-slate-100 text-slate-700',
    'follow-up': 'bg-amber-50 text-amber-800',
    certificate: 'bg-violet-50 text-violet-800',
};

export function StatusPill({
    value,
    label,
}: {
    value?: string | null;
    label?: string;
}) {
    const key = value ?? 'pending';

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium',
                tones[key] ?? 'bg-muted text-foreground',
            )}
        >
            <span className="size-1.5 rounded-full bg-current" />
            {label ?? key.replaceAll('_', ' ')}
        </span>
    );
}

export function Page({
    eyebrow,
    title,
    description,
    actions,
    children,
}: {
    eyebrow: string;
    title: string;
    description?: string;
    actions?: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 py-6 md:px-8">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div className="max-w-3xl">
                    <p className="text-[11px] font-medium tracking-[0.18em] text-muted-foreground uppercase">
                        {eyebrow}
                    </p>
                    <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
                        {title}
                    </h1>
                    {description ? (
                        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                            {description}
                        </p>
                    ) : null}
                </div>
                {actions ? (
                    <div className="flex flex-wrap items-center gap-2">
                        {actions}
                    </div>
                ) : null}
            </header>
            {children}
        </div>
    );
}

export function Panel({
    className,
    children,
}: {
    className?: string;
    children: ReactNode;
}) {
    return (
        <section
            className={cn(
                'rounded-xl border bg-card shadow-[0_1px_0_rgba(16,24,40,0.04)]',
                className,
            )}
        >
            {children}
        </section>
    );
}

export function Field({
    label,
    error,
    children,
}: {
    label: string;
    error?: string;
    children: ReactNode;
}) {
    return (
        <label className="grid gap-1.5 text-sm">
            <span className="text-[13px] font-medium text-foreground/80">
                {label}
            </span>
            {children}
            {error ? (
                <span className="text-xs text-destructive">{error}</span>
            ) : null}
        </label>
    );
}

export function Metric({
    label,
    value,
    hint,
}: {
    label: string;
    value: string;
    hint?: string;
}) {
    return (
        <Panel className="p-4">
            <p className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                {label}
            </p>
            <p className="mt-2 font-mono text-2xl tracking-tight tabular-nums">
                {value}
            </p>
            {hint ? (
                <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
            ) : null}
        </Panel>
    );
}
