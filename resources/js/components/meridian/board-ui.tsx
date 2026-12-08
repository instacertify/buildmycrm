import { Link } from '@inertiajs/react';
import { Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export type StatusColor = {
    bg: string;
    text: string;
    softBg: string;
    softText: string;
    hex: string;
};

const palette: Record<string, StatusColor> = {
    // Lead stages
    new: {
        bg: 'bg-[#0086c0]',
        text: 'text-white',
        softBg: 'bg-[#e3f4fc]',
        softText: 'text-[#006b99]',
        hex: '#0086c0',
    },
    contacted: {
        bg: 'bg-[#00c2e0]',
        text: 'text-[#0d2538]',
        softBg: 'bg-[#e6f9fc]',
        softText: 'text-[#007a8a]',
        hex: '#00c2e0',
    },
    qualified: {
        bg: 'bg-[#579bfc]',
        text: 'text-white',
        softBg: 'bg-[#eaf2ff]',
        softText: 'text-[#2563c9]',
        hex: '#579bfc',
    },
    scoping: {
        bg: 'bg-[#a25ddc]',
        text: 'text-white',
        softBg: 'bg-[#f4ecfc]',
        softText: 'text-[#7b3db3]',
        hex: '#a25ddc',
    },
    quoted: {
        bg: 'bg-[#fdab3d]',
        text: 'text-[#0d2538]',
        softBg: 'bg-[#fff4e2]',
        softText: 'text-[#a35c00]',
        hex: '#fdab3d',
    },
    won: {
        bg: 'bg-[#00c875]',
        text: 'text-white',
        softBg: 'bg-[#e3f9ef]',
        softText: 'text-[#007a47]',
        hex: '#00c875',
    },
    lost: {
        bg: 'bg-[#e2445c]',
        text: 'text-white',
        softBg: 'bg-[#fdecef]',
        softText: 'text-[#b52239]',
        hex: '#e2445c',
    },

    // Customer statuses
    onboarding: {
        bg: 'bg-[#579bfc]',
        text: 'text-white',
        softBg: 'bg-[#eaf2ff]',
        softText: 'text-[#2563c9]',
        hex: '#579bfc',
    },
    active: {
        bg: 'bg-[#00c875]',
        text: 'text-white',
        softBg: 'bg-[#e3f9ef]',
        softText: 'text-[#007a47]',
        hex: '#00c875',
    },
    dormant: {
        bg: 'bg-[#787e95]',
        text: 'text-white',
        softBg: 'bg-[#eef0f5]',
        softText: 'text-[#52586e]',
        hex: '#787e95',
    },

    // Project statuses
    backlog: {
        bg: 'bg-[#787e95]',
        text: 'text-white',
        softBg: 'bg-[#eef0f5]',
        softText: 'text-[#52586e]',
        hex: '#787e95',
    },
    initiated: {
        bg: 'bg-[#0086c0]',
        text: 'text-white',
        softBg: 'bg-[#e3f4fc]',
        softText: 'text-[#006b99]',
        hex: '#0086c0',
    },
    documents: {
        bg: 'bg-[#fdab3d]',
        text: 'text-[#0d2538]',
        softBg: 'bg-[#fff4e2]',
        softText: 'text-[#a35c00]',
        hex: '#fdab3d',
    },
    planned: {
        bg: 'bg-[#579bfc]',
        text: 'text-white',
        softBg: 'bg-[#eaf2ff]',
        softText: 'text-[#2563c9]',
        hex: '#579bfc',
    },
    sample: {
        bg: 'bg-[#ef6a24]',
        text: 'text-white',
        softBg: 'bg-[#fff0e7]',
        softText: 'text-[#bf4a0f]',
        hex: '#ef6a24',
    },
    testing: {
        bg: 'bg-[#a25ddc]',
        text: 'text-white',
        softBg: 'bg-[#f4ecfc]',
        softText: 'text-[#7b3db3]',
        hex: '#a25ddc',
    },
    review: {
        bg: 'bg-[#00a0b0]',
        text: 'text-white',
        softBg: 'bg-[#e3f7f9]',
        softText: 'text-[#006f7a]',
        hex: '#00a0b0',
    },
    report: {
        bg: 'bg-[#ffcb00]',
        text: 'text-[#0d2538]',
        softBg: 'bg-[#fff9db]',
        softText: 'text-[#8c6d00]',
        hex: '#ffcb00',
    },
    done: {
        bg: 'bg-[#00c875]',
        text: 'text-white',
        softBg: 'bg-[#e3f9ef]',
        softText: 'text-[#007a47]',
        hex: '#00c875',
    },
    delivered: {
        bg: 'bg-[#037f4c]',
        text: 'text-white',
        softBg: 'bg-[#def4ea]',
        softText: 'text-[#03613a]',
        hex: '#037f4c',
    },
    hold: {
        bg: 'bg-[#e2445c]',
        text: 'text-white',
        softBg: 'bg-[#fdecef]',
        softText: 'text-[#b52239]',
        hex: '#e2445c',
    },
    cancelled: {
        bg: 'bg-[#9aa1b2]',
        text: 'text-white',
        softBg: 'bg-[#f1f3f6]',
        softText: 'text-[#62697a]',
        hex: '#9aa1b2',
    },

    // Tasks
    todo: {
        bg: 'bg-[#787e95]',
        text: 'text-white',
        softBg: 'bg-[#eef0f5]',
        softText: 'text-[#52586e]',
        hex: '#787e95',
    },
    doing: {
        bg: 'bg-[#fdab3d]',
        text: 'text-[#0d2538]',
        softBg: 'bg-[#fff4e2]',
        softText: 'text-[#a35c00]',
        hex: '#fdab3d',
    },

    // Priority
    urgent: {
        bg: 'bg-[#bb3354]',
        text: 'text-white',
        softBg: 'bg-[#fce8ee]',
        softText: 'text-[#991f3d]',
        hex: '#bb3354',
    },
    high: {
        bg: 'bg-[#e2445c]',
        text: 'text-white',
        softBg: 'bg-[#fdecef]',
        softText: 'text-[#b52239]',
        hex: '#e2445c',
    },
    medium: {
        bg: 'bg-[#fdab3d]',
        text: 'text-[#0d2538]',
        softBg: 'bg-[#fff4e2]',
        softText: 'text-[#a35c00]',
        hex: '#fdab3d',
    },
    low: {
        bg: 'bg-[#579bfc]',
        text: 'text-white',
        softBg: 'bg-[#eaf2ff]',
        softText: 'text-[#2563c9]',
        hex: '#579bfc',
    },

    // Health
    on_track: {
        bg: 'bg-[#00c875]',
        text: 'text-white',
        softBg: 'bg-[#e3f9ef]',
        softText: 'text-[#007a47]',
        hex: '#00c875',
    },
    at_risk: {
        bg: 'bg-[#fdab3d]',
        text: 'text-[#0d2538]',
        softBg: 'bg-[#fff4e2]',
        softText: 'text-[#a35c00]',
        hex: '#fdab3d',
    },
    off_track: {
        bg: 'bg-[#e2445c]',
        text: 'text-white',
        softBg: 'bg-[#fdecef]',
        softText: 'text-[#b52239]',
        hex: '#e2445c',
    },

    // Quotations & Invoices
    draft: {
        bg: 'bg-[#787e95]',
        text: 'text-white',
        softBg: 'bg-[#eef0f5]',
        softText: 'text-[#52586e]',
        hex: '#787e95',
    },
    sent: {
        bg: 'bg-[#579bfc]',
        text: 'text-white',
        softBg: 'bg-[#eaf2ff]',
        softText: 'text-[#2563c9]',
        hex: '#579bfc',
    },
    accepted: {
        bg: 'bg-[#00c875]',
        text: 'text-white',
        softBg: 'bg-[#e3f9ef]',
        softText: 'text-[#007a47]',
        hex: '#00c875',
    },
    declined: {
        bg: 'bg-[#e2445c]',
        text: 'text-white',
        softBg: 'bg-[#fdecef]',
        softText: 'text-[#b52239]',
        hex: '#e2445c',
    },
    revision: {
        bg: 'bg-[#ffcb00]',
        text: 'text-[#0d2538]',
        softBg: 'bg-[#fff8d6]',
        softText: 'text-[#8a6a00]',
        hex: '#ffcb00',
    },
    expired: {
        bg: 'bg-[#9aa1b2]',
        text: 'text-white',
        softBg: 'bg-[#f1f3f6]',
        softText: 'text-[#62697a]',
        hex: '#9aa1b2',
    },
    issued: {
        bg: 'bg-[#00c875]',
        text: 'text-white',
        softBg: 'bg-[#e3f9ef]',
        softText: 'text-[#007a47]',
        hex: '#00c875',
    },
    partial: {
        bg: 'bg-[#fdab3d]',
        text: 'text-[#0d2538]',
        softBg: 'bg-[#fff4e2]',
        softText: 'text-[#a35c00]',
        hex: '#fdab3d',
    },
    paid: {
        bg: 'bg-[#037f4c]',
        text: 'text-white',
        softBg: 'bg-[#def4ea]',
        softText: 'text-[#03613a]',
        hex: '#037f4c',
    },
    overdue: {
        bg: 'bg-[#e2445c]',
        text: 'text-white',
        softBg: 'bg-[#fdecef]',
        softText: 'text-[#b52239]',
        hex: '#e2445c',
    },
    void: {
        bg: 'bg-[#9aa1b2]',
        text: 'text-white',
        softBg: 'bg-[#f1f3f6]',
        softText: 'text-[#62697a]',
        hex: '#9aa1b2',
    },

    // Testing, samples, certifications, documents
    intake: {
        bg: 'bg-[#0086c0]',
        text: 'text-white',
        softBg: 'bg-[#e3f4fc]',
        softText: 'text-[#006b99]',
        hex: '#0086c0',
    },
    sample_due: {
        bg: 'bg-[#fdab3d]',
        text: 'text-[#0d2538]',
        softBg: 'bg-[#fff4e2]',
        softText: 'text-[#a35c00]',
        hex: '#fdab3d',
    },
    at_lab: {
        bg: 'bg-[#a25ddc]',
        text: 'text-white',
        softBg: 'bg-[#f4ecfc]',
        softText: 'text-[#7b3db3]',
        hex: '#a25ddc',
    },
    report_draft: {
        bg: 'bg-[#ef6a24]',
        text: 'text-white',
        softBg: 'bg-[#fff0e7]',
        softText: 'text-[#bf4a0f]',
        hex: '#ef6a24',
    },
    closed: {
        bg: 'bg-[#787e95]',
        text: 'text-white',
        softBg: 'bg-[#eef0f5]',
        softText: 'text-[#52586e]',
        hex: '#787e95',
    },
    awaited: {
        bg: 'bg-[#fdab3d]',
        text: 'text-[#0d2538]',
        softBg: 'bg-[#fff4e2]',
        softText: 'text-[#a35c00]',
        hex: '#fdab3d',
    },
    received: {
        bg: 'bg-[#0086c0]',
        text: 'text-white',
        softBg: 'bg-[#e3f4fc]',
        softText: 'text-[#006b99]',
        hex: '#0086c0',
    },
    in_transit: {
        bg: 'bg-[#a25ddc]',
        text: 'text-white',
        softBg: 'bg-[#f4ecfc]',
        softText: 'text-[#7b3db3]',
        hex: '#a25ddc',
    },
    at_office: {
        bg: 'bg-[#579bfc]',
        text: 'text-white',
        softBg: 'bg-[#eaf2ff]',
        softText: 'text-[#2563c9]',
        hex: '#579bfc',
    },
    reported: {
        bg: 'bg-[#00c875]',
        text: 'text-white',
        softBg: 'bg-[#e3f9ef]',
        softText: 'text-[#007a47]',
        hex: '#00c875',
    },
    discarded: {
        bg: 'bg-[#9aa1b2]',
        text: 'text-white',
        softBg: 'bg-[#f1f3f6]',
        softText: 'text-[#62697a]',
        hex: '#9aa1b2',
    },
    application: {
        bg: 'bg-[#579bfc]',
        text: 'text-white',
        softBg: 'bg-[#eaf2ff]',
        softText: 'text-[#2563c9]',
        hex: '#579bfc',
    },
    query: {
        bg: 'bg-[#ef6a24]',
        text: 'text-white',
        softBg: 'bg-[#fff0e7]',
        softText: 'text-[#bf4a0f]',
        hex: '#ef6a24',
    },
    grant: {
        bg: 'bg-[#00c875]',
        text: 'text-white',
        softBg: 'bg-[#e3f9ef]',
        softText: 'text-[#007a47]',
        hex: '#00c875',
    },
    surveillance: {
        bg: 'bg-[#00a0b0]',
        text: 'text-white',
        softBg: 'bg-[#e3f7f9]',
        softText: 'text-[#006f7a]',
        hex: '#00a0b0',
    },
    portal: {
        bg: 'bg-[#a25ddc]',
        text: 'text-white',
        softBg: 'bg-[#f4ecfc]',
        softText: 'text-[#7b3db3]',
        hex: '#a25ddc',
    },
    returns: {
        bg: 'bg-[#0086c0]',
        text: 'text-white',
        softBg: 'bg-[#e3f4fc]',
        softText: 'text-[#006b99]',
        hex: '#0086c0',
    },
    complete: {
        bg: 'bg-[#00c875]',
        text: 'text-white',
        softBg: 'bg-[#e3f9ef]',
        softText: 'text-[#007a47]',
        hex: '#00c875',
    },
    intact: {
        bg: 'bg-[#00c875]',
        text: 'text-white',
        softBg: 'bg-[#e3f9ef]',
        softText: 'text-[#007a47]',
        hex: '#00c875',
    },
    damaged: {
        bg: 'bg-[#e2445c]',
        text: 'text-white',
        softBg: 'bg-[#fdecef]',
        softText: 'text-[#b52239]',
        hex: '#e2445c',
    },
    pending: {
        bg: 'bg-[#fdab3d]',
        text: 'text-[#0d2538]',
        softBg: 'bg-[#fff4e2]',
        softText: 'text-[#a35c00]',
        hex: '#fdab3d',
    },
    task: {
        bg: 'bg-[#225175]',
        text: 'text-white',
        softBg: 'bg-[#e7f3f8]',
        softText: 'text-[#225175]',
        hex: '#225175',
    },
    'follow-up': {
        bg: 'bg-[#ef6a24]',
        text: 'text-white',
        softBg: 'bg-[#fff0e7]',
        softText: 'text-[#bf4a0f]',
        hex: '#ef6a24',
    },
    certificate: {
        bg: 'bg-[#00a0b0]',
        text: 'text-white',
        softBg: 'bg-[#e3f7f9]',
        softText: 'text-[#006f7a]',
        hex: '#00a0b0',
    },
};

const fallback: StatusColor = {
    bg: 'bg-[#225175]',
    text: 'text-white',
    softBg: 'bg-[#e7f3f8]',
    softText: 'text-[#225175]',
    hex: '#225175',
};

export function statusColor(value?: string | null): StatusColor {
    if (!value) return fallback;
    return palette[value] ?? fallback;
}

export function StatusCell({
    value,
    options,
    onChange,
    disabled = false,
    className,
}: {
    value: string;
    options: Record<string, string>;
    onChange?: (next: string) => void;
    disabled?: boolean;
    className?: string;
}) {
    const color = statusColor(value);
    const label = options[value] ?? value.replaceAll('_', ' ');

    if (disabled || !onChange) {
        return (
            <span
                className={cn(
                    'inline-flex h-auto min-h-8 w-fit max-w-full items-center justify-center rounded-md px-2.5 py-1 text-xs leading-4 font-medium shadow-xs',
                    color.bg,
                    color.text,
                    className,
                )}
            >
                {label}
            </span>
        );
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    className={cn(
                        'group inline-flex h-auto min-h-8 w-fit max-w-full cursor-pointer items-center justify-between gap-1.5 rounded-md px-2.5 py-1 text-xs leading-4 font-medium shadow-xs transition hover:brightness-95 focus:ring-2 focus:ring-[#225175]/40 focus:outline-none',
                        color.bg,
                        color.text,
                        className,
                    )}
                >
                    <span className="truncate">{label}</span>
                    <ChevronDown className="size-3.5 shrink-0 opacity-80 transition group-hover:opacity-100" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="start"
                className="grid w-56 grid-cols-1 gap-1.5 p-2"
            >
                {Object.entries(options).map(([key, text]) => {
                    const optionColor = statusColor(key);
                    const active = key === value;
                    return (
                        <DropdownMenuItem
                            key={key}
                            onSelect={() => {
                                if (key !== value) {
                                    onChange(key);
                                }
                            }}
                            className="cursor-pointer p-0 focus:bg-transparent"
                        >
                            <span
                                className={cn(
                                    'flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-semibold transition hover:brightness-95',
                                    optionColor.bg,
                                    optionColor.text,
                                )}
                            >
                                <span>{text}</span>
                                {active ? (
                                    <Check className="size-3.5 shrink-0" />
                                ) : null}
                            </span>
                        </DropdownMenuItem>
                    );
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export function StatusBattery({
    values,
    labels,
    className,
}: {
    values: string[];
    labels?: Record<string, string>;
    className?: string;
}) {
    if (values.length === 0) return null;

    const counts = new Map<string, number>();
    for (const value of values) {
        counts.set(value, (counts.get(value) ?? 0) + 1);
    }

    return (
        <div
            className={cn(
                'flex h-2.5 w-full overflow-hidden rounded-full bg-muted',
                className,
            )}
        >
            {Array.from(counts.entries()).map(([key, count]) => {
                const color = statusColor(key);
                const pct = (count / values.length) * 100;
                const label = labels?.[key] ?? key.replaceAll('_', ' ');
                return (
                    <div
                        key={key}
                        style={{ width: `${pct}%`, background: color.hex }}
                        title={`${label}: ${count} (${Math.round(pct)}%)`}
                        className="h-full transition-all"
                    />
                );
            })}
        </div>
    );
}

export function StageChevronBar({
    stages,
    current,
    onSelect,
    disabled = false,
}: {
    stages: Record<string, string>;
    current: string;
    onSelect?: (stage: string) => void;
    disabled?: boolean;
}) {
    const entries = Object.entries(stages);
    const activeIndex = entries.findIndex(([key]) => key === current);

    return (
        <div className="overflow-x-auto pb-1">
            <div className="inline-flex min-w-full items-stretch gap-1.5">
                {entries.map(([key, label], index) => {
                    const isCurrent = key === current;
                    const isPast = activeIndex > -1 && index < activeIndex;
                    const color = statusColor(key);
                    const interactive = !disabled && Boolean(onSelect);

                    return (
                        <button
                            key={key}
                            type="button"
                            disabled={!interactive}
                            onClick={() => {
                                if (interactive && !isCurrent) {
                                    onSelect?.(key);
                                }
                            }}
                            className={cn(
                                'relative flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap transition',
                                isCurrent
                                    ? cn(
                                          color.bg,
                                          color.text,
                                          'border-transparent shadow-sm ring-2 ring-[#225175]/30 ring-offset-1',
                                      )
                                    : isPast
                                      ? 'border-[#225175]/20 bg-[#225175] text-white'
                                      : 'border-border bg-white text-muted-foreground hover:border-[#225175]/40 hover:text-foreground',
                                interactive
                                    ? 'cursor-pointer'
                                    : 'cursor-default',
                            )}
                        >
                            {isPast ? (
                                <Check className="size-3.5 shrink-0 text-[#00c875]" />
                            ) : (
                                <span
                                    className="size-2 shrink-0 rounded-full"
                                    style={{
                                        background: isCurrent
                                            ? 'currentColor'
                                            : color.hex,
                                    }}
                                />
                            )}
                            <span>{label}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export function BoardGroup({
    title,
    statusKey,
    count,
    summary,
    batteryValues,
    batteryLabels,
    defaultOpen = true,
    children,
}: {
    title: string;
    statusKey: string;
    count: number;
    summary?: string;
    batteryValues?: string[];
    batteryLabels?: Record<string, string>;
    defaultOpen?: boolean;
    children: ReactNode;
}) {
    const [open, setOpen] = useState(defaultOpen);
    const color = statusColor(statusKey);

    return (
        <section
            className="overflow-hidden rounded-xl border bg-card shadow-[0_1px_0_rgba(16,24,40,0.04)]"
            style={{ borderLeftWidth: '5px', borderLeftColor: color.hex }}
        >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-white/80 px-4 py-2.5">
                <button
                    type="button"
                    onClick={() => setOpen((prev) => !prev)}
                    className="flex items-center gap-2 text-left"
                >
                    {open ? (
                        <ChevronDown
                            className="size-4"
                            style={{ color: color.hex }}
                        />
                    ) : (
                        <ChevronRight
                            className="size-4"
                            style={{ color: color.hex }}
                        />
                    )}
                    <span
                        className="text-sm font-semibold tracking-tight"
                        style={{ color: color.hex }}
                    >
                        {title}
                    </span>
                    <span
                        className={cn(
                            'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                            color.softBg,
                            color.softText,
                        )}
                    >
                        {count}
                    </span>
                </button>
                <div className="flex items-center gap-3">
                    {batteryValues && batteryValues.length > 0 ? (
                        <div className="hidden w-28 sm:block">
                            <StatusBattery
                                values={batteryValues}
                                labels={batteryLabels}
                            />
                        </div>
                    ) : null}
                    {summary ? (
                        <span className="font-mono text-xs font-medium text-muted-foreground">
                            {summary}
                        </span>
                    ) : null}
                </div>
            </div>
            {open ? children : null}
        </section>
    );
}

export function ProgressBar({
    done,
    total,
    colorHex = '#00c875',
}: {
    done: number;
    total: number;
    colorHex?: string;
}) {
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    return (
        <div className="flex items-center gap-2">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, background: colorHex }}
                />
            </div>
            <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                {done}/{total}
            </span>
        </div>
    );
}

export type CalendarEntry = {
    id: string;
    date: string;
    title: string;
    meta?: string;
    href?: string;
    tone?: string;
};

function localIso(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${date.getFullYear()}-${month}-${day}`;
}

export function MonthGrid({
    entries,
    onDay,
}: {
    entries: CalendarEntry[];
    onDay?: (iso: string) => void;
}) {
    const [cursor, setCursor] = useState(() => {
        const now = new Date();

        return new Date(now.getFullYear(), now.getMonth(), 1);
    });
    const today = localIso(new Date());
    const label = cursor.toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric',
    });
    const gridStart = new Date(cursor);
    const leadDays = (gridStart.getDay() + 6) % 7;
    gridStart.setDate(1 - leadDays);
    const days = Array.from({ length: 42 }, (_, index) => {
        const day = new Date(gridStart);
        day.setDate(gridStart.getDate() + index);

        return day;
    });

    return (
        <div className="overflow-hidden rounded-xl border bg-white">
            <div className="flex items-center justify-between border-b px-3 py-2">
                <button
                    type="button"
                    className="rounded-md p-1.5 hover:bg-muted"
                    onClick={() =>
                        setCursor(
                            new Date(
                                cursor.getFullYear(),
                                cursor.getMonth() - 1,
                                1,
                            ),
                        )
                    }
                    aria-label="Previous month"
                >
                    <ChevronLeft className="size-4" />
                </button>
                <p className="text-sm font-semibold">{label}</p>
                <button
                    type="button"
                    className="rounded-md p-1.5 hover:bg-muted"
                    onClick={() =>
                        setCursor(
                            new Date(
                                cursor.getFullYear(),
                                cursor.getMonth() + 1,
                                1,
                            ),
                        )
                    }
                    aria-label="Next month"
                >
                    <ChevronRight className="size-4" />
                </button>
            </div>
            <div className="grid grid-cols-7 border-b bg-[#f7fbfd] text-center text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
                    (day) => (
                        <div key={day} className="px-1 py-2">
                            {day}
                        </div>
                    ),
                )}
            </div>
            <div className="grid grid-cols-7">
                {days.map((day) => {
                    const iso = localIso(day);
                    const inMonth = day.getMonth() === cursor.getMonth();
                    const dayEntries = entries.filter(
                        (entry) => entry.date.slice(0, 10) === iso,
                    );

                    return (
                        <div
                            key={iso}
                            className={cn(
                                'min-h-24 border-r border-b p-1.5 last:border-r-0',
                                inMonth ? 'bg-white' : 'bg-[#f4f7f8]',
                                iso === today
                                    ? 'ring-1 ring-[#ef6a24] ring-inset'
                                    : '',
                            )}
                        >
                            <div className="mb-1 flex items-center justify-between">
                                <span
                                    className={cn(
                                        'text-[11px] font-semibold',
                                        inMonth
                                            ? 'text-foreground'
                                            : 'text-muted-foreground',
                                    )}
                                >
                                    {day.getDate()}
                                </span>
                                {onDay ? (
                                    <button
                                        type="button"
                                        className="rounded px-1 text-[10px] font-semibold text-[#225175] hover:bg-[#eef7fb]"
                                        onClick={() => onDay(iso)}
                                    >
                                        +
                                    </button>
                                ) : null}
                            </div>
                            <div className="space-y-1">
                                {dayEntries.slice(0, 3).map((entry) => {
                                    const tone = statusColor(entry.tone);
                                    const body = (
                                        <>
                                            <span className="block truncate font-medium">
                                                {entry.title}
                                            </span>
                                            {entry.meta ? (
                                                <span className="block truncate text-[10px] opacity-80">
                                                    {entry.meta}
                                                </span>
                                            ) : null}
                                        </>
                                    );
                                    const className = cn(
                                        'block rounded px-1 py-0.5 text-[10px] leading-tight',
                                        tone.softBg,
                                        tone.softText,
                                    );

                                    return entry.href ? (
                                        <Link
                                            key={entry.id}
                                            href={entry.href}
                                            className={className}
                                        >
                                            {body}
                                        </Link>
                                    ) : (
                                        <div
                                            key={entry.id}
                                            className={className}
                                        >
                                            {body}
                                        </div>
                                    );
                                })}
                                {dayEntries.length > 3 ? (
                                    <p className="text-[10px] text-muted-foreground">
                                        +{dayEntries.length - 3} more
                                    </p>
                                ) : null}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
