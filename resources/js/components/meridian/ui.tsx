import { Link } from '@inertiajs/react';
import type { CSSProperties, ReactNode } from 'react';
import { statusColor } from '@/components/meridian/board-ui';
import { cn } from '@/lib/utils';

export function StatusPill({
    value,
    label,
    solid = false,
}: {
    value?: string | null;
    label?: string;
    solid?: boolean;
}) {
    const key = value ?? 'pending';
    const color = statusColor(key);

    return (
        <span
            className={cn(
                'inline-flex w-fit max-w-full items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] leading-4 font-medium',
                solid
                    ? cn(color.bg, color.text)
                    : cn(color.softBg, color.softText),
            )}
        >
            <span
                className="size-1.5 rounded-full"
                style={{ background: solid ? 'currentColor' : color.hex }}
            />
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
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 py-6 sm:gap-8 sm:px-8 sm:py-8 lg:px-10 2xl:max-w-[1760px]">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div className="max-w-3xl min-w-0">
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
                    <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2">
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
    style,
    children,
}: {
    className?: string;
    style?: CSSProperties;
    children: ReactNode;
}) {
    return (
        <div
            style={style}
            className={cn(
                'rounded-xl border border-[#e6e8ec] bg-white shadow-[0_1px_2px_rgba(12,35,64,0.04)]',
                className,
            )}
        >
            {children}
        </div>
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
    accent,
}: {
    label: string;
    value: string;
    hint?: string;
    accent?: string;
}) {
    return (
        <Panel
            className="flex h-full min-h-36 flex-col p-5 transition focus-within:ring-2 focus-within:ring-[#0c2340]/20 hover:border-[#0c2340]/25"
            style={accent ? { borderTop: `3px solid ${accent}` } : undefined}
        >
            <div className="flex items-start justify-between gap-3">
                <p className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                    {label}
                </p>
                {accent ? (
                    <span
                        className="mt-0.5 size-2 shrink-0 rounded-full"
                        style={{ background: accent }}
                    />
                ) : null}
            </div>
            <p className="mt-4 text-2xl leading-tight font-semibold break-words tabular-nums">
                {value}
            </p>
            {hint ? (
                <p className="mt-auto pt-3 text-sm leading-5 text-muted-foreground">
                    {hint}
                </p>
            ) : null}
        </Panel>
    );
}

const captureTones = {
    blue: 'border-l-[#579bfc]',
    green: 'border-l-[#00c875]',
    orange: 'border-l-[#fdab3d]',
    purple: 'border-l-[#a25ddc]',
    red: 'border-l-[#e2445c]',
    teal: 'border-l-[#00c2e0]',
} as const;

export function CaptureBlock({
    tone,
    title,
    children,
    columns = true,
}: {
    tone: keyof typeof captureTones;
    title: string;
    children: ReactNode;
    columns?: boolean;
}) {
    return (
        <section
            className={cn(
                'rounded-xl border border-l-4 border-[#e6e8ec] bg-white p-4',
                captureTones[tone],
            )}
        >
            <p className="mb-3 text-[11px] font-semibold tracking-[0.12em] text-[#676879] uppercase">
                {title}
            </p>
            <div
                className={columns ? 'grid gap-4 sm:grid-cols-2' : 'grid gap-4'}
            >
                {children}
            </div>
        </section>
    );
}

export function Segmented<T extends string>({
    label,
    value,
    options,
    onChange,
}: {
    label: string;
    value: T;
    options: readonly (readonly [T, string])[];
    onChange: (value: T) => void;
}) {
    return (
        <div
            role="group"
            aria-label={label}
            className="flex max-w-full flex-wrap rounded-lg border bg-card p-0.5"
        >
            {options.map(([key, text]) => (
                <button
                    key={key}
                    type="button"
                    aria-pressed={value === key}
                    onClick={() => onChange(key)}
                    className={cn(
                        'min-h-8 rounded-md px-3 text-sm font-medium focus-visible:ring-2 focus-visible:ring-[#225175]/40 focus-visible:outline-none',
                        value === key
                            ? 'bg-[#225175] text-white'
                            : 'text-[#0c2340] hover:bg-[#f4f6f8]',
                    )}
                >
                    {text}
                </button>
            ))}
        </div>
    );
}

export function ColorTile({
    href,
    tone,
    kicker,
    title,
    meta,
}: {
    href: string;
    tone: string;
    kicker: string;
    title: string;
    meta?: string;
}) {
    const color = statusColor(tone);

    return (
        <Link
            href={href}
            className="flex h-full min-h-28 flex-col rounded-xl border border-[#e6e8ec] bg-white px-4 py-4 shadow-[0_1px_2px_rgba(12,35,64,0.04)] focus-visible:ring-2 focus-visible:ring-[#0c2340]/20 focus-visible:outline-none"
            style={{ borderLeftWidth: 4, borderLeftColor: color.hex }}
        >
            <p className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                {kicker}
            </p>
            <p className="mt-2 text-sm font-semibold text-foreground">
                {title}
            </p>
            {meta ? (
                <p className="mt-auto pt-3 text-xs leading-5 text-muted-foreground">
                    {meta}
                </p>
            ) : null}
        </Link>
    );
}
