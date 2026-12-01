import { usePage } from '@inertiajs/react';

export const controlClass =
    'border-input bg-background flex h-9 w-full rounded-md border px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export function useCan(module: string): { view: boolean; write: boolean } {
    const ability = usePage().props.abilities[module];

    return ability ?? { view: false, write: false };
}

export function inr(value: number | string | null | undefined): string {
    const amount = Number(value ?? 0);

    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatDate(value?: string | null): string {
    if (!value) {
        return '—';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

export function round2(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function quoteTotals(
    items: { qty: number; unit_price: number }[],
    taxRate = 18,
): { subtotal: number; tax: number; total: number } {
    const subtotal = round2(
        items.reduce(
            (sum, item) => sum + round2(item.qty * item.unit_price),
            0,
        ),
    );
    const tax = round2((subtotal * taxRate) / 100);

    return { subtotal, tax, total: round2(subtotal + tax) };
}

export function labelOf(
    map: Record<string, string> | undefined,
    key?: string | null,
): string {
    if (!key) {
        return '—';
    }

    return map?.[key] ?? key.replaceAll('_', ' ');
}

export function rupeesInWords(amount: number): string {
    const absolute = Math.abs(amount);
    const rupees = Math.floor(absolute);
    let paise = Math.round((absolute - rupees) * 100);

    let whole = rupees;

    if (paise === 100) {
        whole += 1;
        paise = 0;
    }

    let words = `${indian(whole)} rupees`;

    if (paise > 0) {
        words += ` and ${indian(paise)} paise`;
    }

    return `${words.charAt(0).toUpperCase()}${words.slice(1)} only`;
}

function indian(number: number): string {
    if (number === 0) {
        return 'zero';
    }

    const parts: string[] = [];
    const crore = Math.floor(number / 10000000);
    number %= 10000000;
    const lakh = Math.floor(number / 100000);
    number %= 100000;
    const thousand = Math.floor(number / 1000);
    number %= 1000;

    if (crore) {
        parts.push(`${underThousand(crore)} crore`);
    }

    if (lakh) {
        parts.push(`${underThousand(lakh)} lakh`);
    }

    if (thousand) {
        parts.push(`${underThousand(thousand)} thousand`);
    }

    if (number) {
        parts.push(underThousand(number));
    }

    return parts.join(' ');
}

function underThousand(number: number): string {
    const parts: string[] = [];

    if (number >= 100) {
        parts.push(`${belowTwenty(Math.floor(number / 100))} hundred`);
        number %= 100;
    }

    if (number >= 20) {
        const tens = [
            '',
            '',
            'twenty',
            'thirty',
            'forty',
            'fifty',
            'sixty',
            'seventy',
            'eighty',
            'ninety',
        ][Math.floor(number / 10)];
        parts.push(number % 10 ? `${tens} ${belowTwenty(number % 10)}` : tens);
    } else if (number > 0) {
        parts.push(belowTwenty(number));
    }

    return parts.join(' ');
}

function belowTwenty(number: number): string {
    return (
        [
            'zero',
            'one',
            'two',
            'three',
            'four',
            'five',
            'six',
            'seven',
            'eight',
            'nine',
            'ten',
            'eleven',
            'twelve',
            'thirteen',
            'fourteen',
            'fifteen',
            'sixteen',
            'seventeen',
            'eighteen',
            'nineteen',
        ][number] ?? ''
    );
}
