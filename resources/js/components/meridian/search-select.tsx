import {
    type ComponentProps,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
} from 'react';
import { controlClass } from '@/lib/crm';
import { cn } from '@/lib/utils';

export function fieldValue(value: unknown): string {
    if (typeof value === 'string') {
        return value;
    }

    if (typeof value === 'number' && Number.isFinite(value)) {
        return String(value);
    }

    return '';
}

export type SearchOption = {
    value: string;
    label: string;
    hint?: string;
};

export function SearchSelect({
    value,
    onChange,
    options,
    placeholder = 'Search',
    disabled = false,
    name,
    searchUrl,
    emptyLabel,
}: {
    value: string;
    onChange: (value: string) => void;
    options: SearchOption[];
    placeholder?: string;
    disabled?: boolean;
    name?: string;
    searchUrl?: string;
    emptyLabel?: string;
}) {
    const listId = useId();
    const root = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const [armed, setArmed] = useState(false);
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);
    const [remote, setRemote] = useState<SearchOption[]>([]);
    const selected = useMemo(
        () =>
            options.find((option) => option.value === value) ??
            remote.find((option) => option.value === value),
        [options, remote, value],
    );
    const shown = useMemo(() => {
        const source = searchUrl ? remote : options;
        const needle = query.trim().toLowerCase();
        const filtered = searchUrl
            ? source
            : source.filter((option) =>
                  `${option.label} ${option.hint ?? ''}`
                      .toLowerCase()
                      .includes(needle),
              );
        if (emptyLabel) {
            return [{ value: '', label: emptyLabel }, ...filtered];
        }

        return filtered;
    }, [emptyLabel, options, query, remote, searchUrl]);

    useEffect(() => {
        if (!open || !searchUrl) {
            return;
        }

        let cancelled = false;
        const handle = window.setTimeout(async () => {
            const response = await fetch(
                `${searchUrl}?q=${encodeURIComponent(query.trim())}`,
                { headers: { Accept: 'application/json' } },
            );

            if (!response.ok || cancelled) {
                return;
            }

            const payload = (await response.json()) as {
                options?: SearchOption[];
            };

            if (!cancelled) {
                setRemote(payload.options ?? []);
            }
        }, 160);

        return () => {
            cancelled = true;
            window.clearTimeout(handle);
        };
    }, [open, query, searchUrl]);

    useEffect(() => {
        function close(event: MouseEvent) {
            if (!root.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        }

        document.addEventListener('mousedown', close);

        return () => document.removeEventListener('mousedown', close);
    }, []);

    function choose(next: string) {
        onChange(next);
        setQuery('');
        setArmed(false);
        setOpen(false);
    }

    return (
        <div ref={root} className="relative min-w-0">
            {name ? <input type="hidden" name={name} value={value} /> : null}
            <input
                role="combobox"
                aria-expanded={open}
                aria-controls={listId}
                aria-autocomplete="list"
                disabled={disabled}
                className={controlClass}
                placeholder={placeholder}
                value={open ? query : (selected?.label ?? '')}
                onFocus={() => {
                    setOpen(true);
                    setQuery('');
                    setActive(0);
                    window.setTimeout(() => setArmed(true), 200);
                }}
                onChange={(event) => {
                    setQuery(event.target.value);
                    setOpen(true);
                    setActive(0);
                }}
                onKeyDown={(event) => {
                    if (event.key === 'ArrowDown') {
                        event.preventDefault();
                        setOpen(true);
                        setActive((current) =>
                            Math.min(
                                current + 1,
                                Math.max(shown.length - 1, 0),
                            ),
                        );
                    } else if (event.key === 'ArrowUp') {
                        event.preventDefault();
                        setActive((current) => Math.max(current - 1, 0));
                    } else if (event.key === 'Enter' && open) {
                        event.preventDefault();
                        const option = shown[active];
                        if (option) {
                            choose(option.value);
                        }
                    } else if (event.key === 'Escape') {
                        setOpen(false);
                    }
                }}
            />
            {open ? (
                <ul
                    id={listId}
                    role="listbox"
                    className="absolute z-40 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-[#e6e8ec] bg-white p-1 shadow-[0_12px_32px_rgba(12,35,64,0.12)]"
                >
                    {shown.length === 0 ? (
                        <li className="px-3 py-2 text-sm text-muted-foreground">
                            No match
                        </li>
                    ) : (
                        shown.map((option, index) => (
                            <li key={`${option.value}-${option.label}`}>
                                <button
                                    type="button"
                                    role="option"
                                    aria-selected={option.value === value}
                                    className={cn(
                                        'flex w-full flex-col rounded-md px-3 py-2 text-left text-sm',
                                        index === active
                                            ? 'bg-[#f4f6f8]'
                                            : 'hover:bg-[#f4f6f8]',
                                    )}
                                    onMouseDown={(event) =>
                                        event.preventDefault()
                                    }
                                    onMouseEnter={() => setActive(index)}
                                    onClick={() => {
                                        if (!armed) {
                                            return;
                                        }
                                        choose(option.value);
                                    }}
                                >
                                    <span className="font-medium">
                                        {option.label}
                                    </span>
                                    {option.hint ? (
                                        <span className="text-xs text-muted-foreground">
                                            {option.hint}
                                        </span>
                                    ) : null}
                                </button>
                            </li>
                        ))
                    )}
                </ul>
            ) : null}
        </div>
    );
}

export function SearchField({
    defaultValue = '',
    ...props
}: Omit<ComponentProps<typeof SearchSelect>, 'value' | 'onChange'> & {
    defaultValue?: string;
}) {
    const [value, setValue] = useState(defaultValue);

    return <SearchSelect {...props} value={value} onChange={setValue} />;
}
