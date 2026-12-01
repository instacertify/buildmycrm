import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const quiet = 'bg-[#eaf1f6] text-[#5b7086]';
const navy = 'bg-[#e7f3f8] text-[#225175]';
const orange = 'bg-[#fff1e8] text-[#c8490f]';
const green = 'bg-[#e7f6ee] text-[#0b6636]';
const alert = 'bg-[#fff1e8] text-[#a3470f]';

const tones: Record<string, string> = {
    new: quiet,
    qualified: navy,
    scoping: orange,
    quoted: navy,
    won: green,
    lost: quiet,
    active: green,
    onboarding: navy,
    dormant: quiet,
    backlog: quiet,
    planned: navy,
    review: orange,
    done: green,
    delivered: green,
    cancelled: quiet,
    todo: quiet,
    doing: orange,
    urgent: alert,
    high: orange,
    medium: quiet,
    low: quiet,
    on_track: green,
    at_risk: orange,
    off_track: alert,
    intake: quiet,
    sample_due: orange,
    at_lab: navy,
    testing: navy,
    report_draft: orange,
    issued: green,
    closed: quiet,
    draft: quiet,
    sent: navy,
    accepted: green,
    declined: alert,
    expired: quiet,
    partial: orange,
    paid: green,
    overdue: alert,
    void: quiet,
    documents: quiet,
    application: navy,
    query: orange,
    grant: green,
    surveillance: navy,
    portal: navy,
    returns: orange,
    intact: green,
    damaged: alert,
    pending: orange,
    initiated: navy,
    sample: orange,
    report: orange,
    hold: quiet,
    awaited: orange,
    received: navy,
    in_transit: navy,
    at_office: quiet,
    reported: green,
    discarded: quiet,
    complete: green,
    task: quiet,
    'follow-up': orange,
    certificate: navy,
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
