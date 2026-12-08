import { usePage } from '@inertiajs/react';

export const controlClass =
    'flex h-9 w-full rounded-md border border-[#e4e0d6] bg-white px-3 text-sm text-[#1b2430] shadow-none outline-none focus-visible:border-[#0c2340] focus-visible:ring-[3px] focus-visible:ring-[#0c2340]/15';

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

export function money(
    value: number | string | null | undefined,
    currency?: string | null,
): string {
    const code = currency && currency !== '' ? currency : 'INR';
    const amount = Number(value ?? 0);
    const safe = Number.isFinite(amount) ? amount : 0;

    if (code === 'INR') {
        return inr(safe);
    }

    try {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: code,
            maximumFractionDigits: 2,
        }).format(safe);
    } catch {
        return `${code} ${safe.toFixed(2)}`;
    }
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

const GST_STATES: Record<string, string> = {
    '01': 'Jammu and Kashmir',
    '02': 'Himachal Pradesh',
    '03': 'Punjab',
    '04': 'Chandigarh',
    '05': 'Uttarakhand',
    '06': 'Haryana',
    '07': 'Delhi',
    '08': 'Rajasthan',
    '09': 'Uttar Pradesh',
    '10': 'Bihar',
    '11': 'Sikkim',
    '12': 'Arunachal Pradesh',
    '13': 'Nagaland',
    '14': 'Manipur',
    '15': 'Mizoram',
    '16': 'Tripura',
    '17': 'Meghalaya',
    '18': 'Assam',
    '19': 'West Bengal',
    '20': 'Jharkhand',
    '21': 'Odisha',
    '22': 'Chhattisgarh',
    '23': 'Madhya Pradesh',
    '24': 'Gujarat',
    '26': 'Dadra and Nagar Haveli and Daman and Diu',
    '27': 'Maharashtra',
    '29': 'Karnataka',
    '30': 'Goa',
    '31': 'Lakshadweep',
    '32': 'Kerala',
    '33': 'Tamil Nadu',
    '34': 'Puducherry',
    '35': 'Andaman and Nicobar Islands',
    '36': 'Telangana',
    '37': 'Andhra Pradesh',
    '38': 'Ladakh',
};

const UNION_TERRITORY = new Set(['04', '26', '31', '35', '38']);

export function indianGst(
    taxable: number,
    state?: string | null,
    gstin?: string | null,
    supplierCode = '09',
    rate = 18,
): {
    supply: 'intra' | 'inter';
    place: string;
    code: string;
    stateTax: 'SGST' | 'UTGST';
    cgstRate: number;
    sgstRate: number;
    igstRate: number;
    cgst: number;
    sgst: number;
    igst: number;
    tax: number;
    total: number;
} {
    const code = recipientCode(state, gstin) ?? supplierCode;
    const intra = code === supplierCode;
    const half = round2(rate / 2);
    const cgstRate = intra ? half : 0;
    const sgstRate = intra ? round2(rate - half) : 0;
    const igstRate = intra ? 0 : rate;
    const base = round2(taxable);
    const cgst = intra ? round2((base * cgstRate) / 100) : 0;
    const sgst = intra ? round2((base * sgstRate) / 100) : 0;
    const igst = intra ? 0 : round2((base * igstRate) / 100);
    const tax = round2(cgst + sgst + igst);

    return {
        supply: intra ? 'intra' : 'inter',
        place: GST_STATES[code] ?? 'Uttar Pradesh',
        code,
        stateTax: UNION_TERRITORY.has(code) ? 'UTGST' : 'SGST',
        cgstRate,
        sgstRate,
        igstRate,
        cgst,
        sgst,
        igst,
        tax,
        total: round2(base + tax),
    };
}

function recipientCode(
    state?: string | null,
    gstin?: string | null,
): string | null {
    const gstinCode = gstin?.trim().toUpperCase().slice(0, 2);

    if (
        gstinCode &&
        GST_STATES[gstinCode] &&
        /^\d{2}[A-Z0-9]{13}$/.test(gstin?.trim().toUpperCase() ?? '')
    ) {
        return gstinCode;
    }

    const needle = state?.trim().toLowerCase();

    if (!needle) {
        return null;
    }

    const aliases: Record<string, string> = {
        up: '09',
        mh: '27',
        ka: '29',
        hr: '06',
        tn: '33',
        gj: '24',
        kl: '32',
        dl: '07',
        'new delhi': '07',
        orissa: '21',
    };

    if (aliases[needle]) {
        return aliases[needle];
    }

    const match = Object.entries(GST_STATES).find(
        ([, name]) => name.toLowerCase() === needle,
    );

    return match?.[0] ?? null;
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
