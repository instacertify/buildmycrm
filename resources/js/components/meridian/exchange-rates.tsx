import { router, usePage } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';

export function ExchangeRateForm({ compact = false }: { compact?: boolean }) {
    const { exchange } = usePage().props;
    const [rates, setRates] = useState<Record<string, string>>(() => {
        const initial: Record<string, string> = {};
        for (const code of Object.keys(exchange.currencies)) {
            if (code === 'INR') continue;
            const current = exchange.rates[code];
            initial[code] = current ? String(current) : '';
        }

        return initial;
    });

    function save(event: FormEvent) {
        event.preventDefault();
        router.post('/settings/exchange', { rates }, { preserveScroll: true });
    }

    const foreign = Object.entries(exchange.currencies).filter(
        ([code]) => code !== 'INR',
    );

    return (
        <form
            className={
                compact
                    ? 'grid gap-3 sm:grid-cols-2 xl:grid-cols-5'
                    : 'grid gap-3 sm:grid-cols-2'
            }
            onSubmit={save}
        >
            {foreign.map(([code, currency]) => (
                <label key={code} className="grid gap-1 text-sm">
                    <span className="font-medium">1 {code} in rupees</span>
                    <span className="text-xs text-muted-foreground">
                        {currency.label}
                    </span>
                    <input
                        className="h-9 rounded-md border bg-white px-3"
                        inputMode="decimal"
                        value={rates[code] ?? ''}
                        placeholder="84.5000"
                        onChange={(event) =>
                            setRates((current) => ({
                                ...current,
                                [code]: event.target.value,
                            }))
                        }
                    />
                </label>
            ))}
            <div
                className={
                    compact
                        ? 'flex items-end sm:col-span-2 sm:justify-end xl:col-span-1 xl:justify-start'
                        : 'flex items-end sm:col-span-2 sm:justify-end'
                }
            >
                <Button type="submit">Save this week's rates</Button>
            </div>
        </form>
    );
}

export function ExchangePrompt() {
    const { auth, exchange } = usePage().props;
    const director = auth.user.role === 'director';

    if (exchange.missing.length === 0) {
        return null;
    }

    if (!director) {
        return (
            <div className="border-b border-[#ffcb00] bg-[#fff8d6] px-4 py-2 text-sm text-[#8a6a00]">
                This week's exchange rates are not set yet
                {exchange.missing.length
                    ? ` (${exchange.missing.join(', ')})`
                    : ''}
                . A foreign-currency quotation waits until an admin saves them.
            </div>
        );
    }

    return (
        <div className="border-b border-[#ffcb00] bg-[#fff8d6] px-4 py-3 text-[#0d2538]">
            <p className="text-sm font-semibold">
                Set the exchange rates for the week of {exchange.week_label}
            </p>
            <p className="mb-3 text-xs text-[#8a6a00]">
                How many rupees for one unit. Quotations in another currency use
                this rate until next Monday.
            </p>
            <ExchangeRateForm compact />
        </div>
    );
}
