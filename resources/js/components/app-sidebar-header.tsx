import { Link, router, usePage } from '@inertiajs/react';
import {
    BadgeCheck,
    Building2,
    FilePlus2,
    FileQuestion,
    FlaskConical,
    FolderKanban,
    Package,
    Plus,
    Search,
    Sparkles,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { StatusPill } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

type SearchHit = {
    kind: string;
    id: number;
    title: string;
    subtitle: string;
    status: string;
    href: string;
};

const kindTones: Record<string, string> = {
    Lead: 'bg-[#fff4e2] text-[#a35c00]',
    Customer: 'bg-[#e3f9ef] text-[#007a47]',
    Project: 'bg-[#eaf2ff] text-[#2563c9]',
    Quotation: 'bg-[#fff0e7] text-[#bf4a0f]',
    Format: 'bg-[#f4ecfc] text-[#7b3db3]',
    Certification: 'bg-[#e3f7f9] text-[#006f7a]',
    Test: 'bg-[#e3f4fc] text-[#006b99]',
};

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { abilities } = usePage().props;
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchHit[]>([]);
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [active, setActive] = useState(0);
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        function onKey(event: KeyboardEvent) {
            if (
                (event.metaKey || event.ctrlKey) &&
                event.key.toLowerCase() === 'k'
            ) {
                event.preventDefault();
                inputRef.current?.focus();
                setOpen(true);
            }
            if (event.key === 'Escape') {
                setOpen(false);
            }
        }
        function onClick(event: MouseEvent) {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setOpen(false);
            }
        }
        window.addEventListener('keydown', onKey);
        window.addEventListener('mousedown', onClick);
        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('mousedown', onClick);
        };
    }, []);

    useEffect(() => {
        const trimmed = query.trim();
        if (trimmed.length < 2) {
            setResults([]);
            setLoading(false);
            return;
        }
        let cancelled = false;
        setLoading(true);
        const timer = window.setTimeout(async () => {
            try {
                const response = await fetch(
                    `/search?q=${encodeURIComponent(trimmed)}`,
                    { headers: { Accept: 'application/json' } },
                );
                if (!response.ok || cancelled) return;
                const payload = (await response.json()) as {
                    results: SearchHit[];
                };
                if (!cancelled) {
                    setResults(payload.results ?? []);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }, 180);

        setActive(0);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [query]);

    function openHit(hit: SearchHit) {
        setOpen(false);
        setQuery('');
        setResults([]);
        router.visit(hit.href);
    }

    const quickCreate = [
        {
            label: 'New quotation',
            href: '/finance/quotations/create',
            icon: FilePlus2,
            allowed: abilities.finance?.write ?? false,
        },
        {
            label: 'New lead',
            href: '/leads?new=1',
            icon: Sparkles,
            allowed: abilities.leads?.write ?? false,
        },
        {
            label: 'New customer',
            href: '/customers?new=1',
            icon: Building2,
            allowed: abilities.customers?.write ?? false,
        },
        {
            label: 'New project',
            href: '/projects?new=1',
            icon: FolderKanban,
            allowed: abilities.projects?.write ?? false,
        },
        {
            label: 'Book lab test',
            href: '/testing?new=1',
            icon: FlaskConical,
            allowed: abilities.testing?.write ?? false,
        },
        {
            label: 'Log sample',
            href: '/samples',
            icon: Package,
            allowed: abilities.testing?.write ?? false,
        },
        {
            label: 'Open certification',
            href: '/certifications?new=1',
            icon: BadgeCheck,
            allowed: abilities.certifications?.write ?? false,
        },
        {
            label: 'Document request',
            href: '/documents',
            icon: FileQuestion,
            allowed: abilities.customers?.write ?? false,
        },
    ].filter((item) => item.allowed);

    return (
        <header className="sticky top-0 z-20 flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-sidebar-border/40 bg-white/95 px-3 py-2 backdrop-blur sm:gap-3 sm:px-4 md:px-6">
            <div className="flex min-w-0 items-center gap-2">
                <SidebarTrigger className="-ml-1" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>

            <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
                <div
                    ref={containerRef}
                    className="relative min-w-0 flex-1 sm:w-72 sm:flex-none lg:w-96"
                >
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                        ref={inputRef}
                        type="text"
                        role="combobox"
                        value={query}
                        aria-expanded={open && query.trim().length >= 2}
                        aria-controls="crm-search-results"
                        aria-autocomplete="list"
                        aria-activedescendant={
                            open && results[active]
                                ? `search-hit-${results[active].kind}-${results[active].id}`
                                : undefined
                        }
                        onFocus={() => setOpen(true)}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setOpen(true);
                        }}
                        onKeyDown={(event) => {
                            if (event.key === 'ArrowDown' && results.length) {
                                event.preventDefault();
                                setOpen(true);
                                setActive((index) =>
                                    Math.min(index + 1, results.length - 1),
                                );
                            }
                            if (event.key === 'ArrowUp' && results.length) {
                                event.preventDefault();
                                setActive((index) => Math.max(index - 1, 0));
                            }
                            if (
                                event.key === 'Enter' &&
                                open &&
                                results[active]
                            ) {
                                event.preventDefault();
                                openHit(results[active]);
                            }
                        }}
                        placeholder="Search CRM (Ctrl+K)..."
                        aria-label="Global CRM search"
                        className="h-9 w-full rounded-lg border border-input bg-[#f5fafd] pr-8 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-[#225175] focus:bg-white focus:ring-2 focus:ring-[#225175]/20 focus:outline-none"
                    />
                    {query ? (
                        <button
                            type="button"
                            onClick={() => {
                                setQuery('');
                                setResults([]);
                            }}
                            className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            aria-label="Clear search"
                        >
                            <X className="size-3.5" />
                        </button>
                    ) : null}

                    {open && query.trim().length >= 2 ? (
                        <div
                            id="crm-search-results"
                            role="listbox"
                            aria-label="Search results"
                            className="absolute top-full left-0 z-30 mt-1.5 max-h-96 w-full overflow-y-auto rounded-xl border bg-white p-1.5 shadow-xl"
                        >
                            {loading ? (
                                <p className="px-3 py-4 text-xs text-muted-foreground">
                                    Searching across leads, customers, projects
                                    and quotations...
                                </p>
                            ) : results.length === 0 ? (
                                <p className="px-3 py-4 text-xs text-muted-foreground">
                                    No matching records for &ldquo;{query}
                                    &rdquo;.
                                </p>
                            ) : (
                                results.map((hit, index) => (
                                    <button
                                        key={`${hit.kind}-${hit.id}`}
                                        id={`search-hit-${hit.kind}-${hit.id}`}
                                        type="button"
                                        role="option"
                                        aria-selected={index === active}
                                        onMouseEnter={() => setActive(index)}
                                        onClick={() => openHit(hit)}
                                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition ${index === active ? 'bg-[#eef7fb]' : 'hover:bg-[#eef7fb]'}`}
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5">
                                                <span
                                                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${kindTones[hit.kind] ?? 'bg-muted text-foreground'}`}
                                                >
                                                    {hit.kind}
                                                </span>
                                                <span className="truncate font-medium">
                                                    {hit.title}
                                                </span>
                                            </div>
                                            {hit.subtitle ? (
                                                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                                    {hit.subtitle}
                                                </p>
                                            ) : null}
                                        </div>
                                        <StatusPill value={hit.status} />
                                    </button>
                                ))
                            )}
                        </div>
                    ) : null}
                </div>

                {quickCreate.length > 0 ? (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                type="button"
                                size="sm"
                                aria-label="Create"
                                className="gap-1.5 bg-[#ef6a24] text-white hover:bg-[#d85b1a]"
                            >
                                <Plus className="size-4" />
                                <span className="hidden sm:inline">Create</span>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                            <DropdownMenuLabel className="text-[11px] tracking-wider text-muted-foreground uppercase">
                                Quick create
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {quickCreate.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <DropdownMenuItem key={item.href} asChild>
                                        <Link
                                            href={item.href}
                                            className="flex cursor-pointer items-center gap-2"
                                        >
                                            <Icon className="size-4 text-[#225175]" />
                                            <span>{item.label}</span>
                                        </Link>
                                    </DropdownMenuItem>
                                );
                            })}
                        </DropdownMenuContent>
                    </DropdownMenu>
                ) : null}
            </div>
        </header>
    );
}
