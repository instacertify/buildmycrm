import { usePage } from '@inertiajs/react';
import {
    formatDate,
    indianGst,
    money,
    quoteTotals,
    rupeesInWords,
} from '@/lib/crm';

export type LetterLine = {
    description: string;
    destination?: string | null;
    category?: string | null;
    standard?: string | null;
    lab?: string | null;
    tat_days?: number;
    qty: number;
    unit_price: number;
};

const sectionOrder = [
    'about_service',
    'scope_of_work',
    'process_steps',
    'documents_required',
    'deliverables',
    'sample_required',
    'validity_text',
    'payment_terms',
    'commercials_notes',
    'cancellation_policy',
    'confidentiality',
    'force_majeure',
];

function sectionHeading(key: string): string {
    return key.replaceAll('_', ' ');
}

export function Letterhead({
    number = 'Draft',
    issueDate,
    validUntil,
    subject,
    certificationType,
    services = [],
    timeline,
    notes,
    terms,
    sections,
    customer,
    lines,
    preparedBy,
    forCustomer = false,
    currency = 'INR',
    exchangeRate,
}: {
    number?: string;
    issueDate?: string;
    validUntil?: string;
    subject: string;
    certificationType?: string | null;
    services?: string[];
    timeline?: string | null;
    notes?: string;
    terms?: string;
    sections?: Record<string, string> | null;
    customer?: {
        legal_name: string;
        brand_name?: string;
        address_line?: string | null;
        city?: string | null;
        state?: string | null;
        pin?: string | null;
        gstin?: string | null;
    } | null;
    lines: LetterLine[];
    preparedBy?: string;
    forCustomer?: boolean;
    currency?: string;
    exchangeRate?: number | string | null;
}) {
    const { firm } = usePage().props;
    const totals = quoteTotals(
        lines.map((line) => ({
            qty: Number(line.qty) || 0,
            unit_price: Number(line.unit_price) || 0,
        })),
        Number(firm.tax_rate) || 18,
    );
    const gst = indianGst(
        totals.subtotal,
        customer?.state,
        customer?.gstin,
        firm.state_code,
        Number(firm.tax_rate) || 18,
    );
    const place = [customer?.city, customer?.state, customer?.pin]
        .filter(Boolean)
        .join(', ');
    const sectionEntries = Object.entries(sections ?? {})
        .filter(([, body]) => typeof body === 'string' && body.trim() !== '')
        .sort(([a], [b]) => {
            const ia = sectionOrder.indexOf(a);
            const ib = sectionOrder.indexOf(b);
            return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        });

    return (
        <article className="overflow-hidden rounded-lg bg-white text-[12px] text-[#0d2538] shadow-[0_18px_50px_rgba(13,37,56,0.08)]">
            <div className="h-1.5 bg-[#225175]" />
            <div className="h-1 bg-[#ef6a24]" />
            <div className="space-y-5 p-4 sm:p-7">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                    <div>
                        <img
                            src="/brand/instacertify-logo.png"
                            alt="Instacertify"
                            className="h-9 w-auto"
                        />
                        <p className="mt-2 text-[10px] tracking-[0.14em] text-[#5b7086] uppercase">
                            {firm.legal_name}
                        </p>
                        <p className="mt-2 text-[11px] leading-5 text-[#5c6775]">
                            {firm.address.map((line) => (
                                <span key={line} className="block">
                                    {line}
                                </span>
                            ))}
                            {firm.phone} · {firm.email}
                        </p>
                    </div>
                    <div className="text-left sm:w-48 sm:text-right">
                        <p className="text-sm font-semibold tracking-[0.22em] text-[#225175]">
                            QUOTATION
                        </p>
                        <dl className="mt-3 space-y-1 text-[11px]">
                            <div className="flex justify-between gap-4">
                                <dt className="text-[#7b8694]">Number</dt>
                                <dd>{number}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-[#7b8694]">Issued</dt>
                                <dd>{formatDate(issueDate)}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-[#7b8694]">Valid</dt>
                                <dd>{formatDate(validUntil)}</dd>
                            </div>
                            {firm.gstin ? (
                                <div className="flex justify-between gap-4">
                                    <dt className="text-[#7b8694]">GSTIN</dt>
                                    <dd>{firm.gstin}</dd>
                                </div>
                            ) : null}
                            <div className="flex justify-between gap-4">
                                <dt className="text-[#7b8694]">Place</dt>
                                <dd>
                                    {gst.place} ({gst.code})
                                </dd>
                            </div>
                        </dl>
                    </div>
                </div>

                <div
                    className={`grid gap-3 ${forCustomer ? '' : 'sm:grid-cols-2'}`}
                >
                    <div className="rounded-md border border-[#e4e7ec] p-3">
                        <p className="text-[10px] tracking-[0.14em] text-[#7b8694] uppercase">
                            Prepared for
                        </p>
                        <p className="mt-1 font-semibold">
                            {customer?.legal_name ?? 'Select a customer'}
                        </p>
                        <p className="text-[11px] text-[#5c6775]">
                            {customer?.brand_name &&
                            customer.brand_name !== customer.legal_name ? (
                                <span className="block">
                                    {customer.brand_name}
                                </span>
                            ) : null}
                            {customer?.address_line ? (
                                <span className="block">
                                    {customer.address_line}
                                </span>
                            ) : null}
                            {place ? (
                                <span className="block">{place}</span>
                            ) : null}
                            {customer?.gstin ? (
                                <span className="block">
                                    GSTIN {customer.gstin}
                                </span>
                            ) : null}
                        </p>
                    </div>
                    {forCustomer ? null : (
                        <div className="rounded-md border border-[#e4e7ec] p-3">
                            <p className="text-[10px] tracking-[0.14em] text-[#7b8694] uppercase">
                                Prepared by
                            </p>
                            <p className="mt-1 font-semibold">
                                {preparedBy ?? firm.signatory}
                            </p>
                            <p className="text-[11px] text-[#5c6775]">
                                {firm.tagline}
                            </p>
                        </div>
                    )}
                </div>

                <div>
                    <p className="text-[10px] tracking-[0.14em] text-[#7b8694] uppercase">
                        Subject
                    </p>
                    <p className="font-semibold">
                        {subject || 'Testing and certification services'}
                    </p>
                    {currency !== 'INR' ? (
                        <p className="text-[11px] text-[#225175]">
                            Quoted in {currency}
                            {exchangeRate
                                ? ` · 1 ${currency} = ₹${Number(exchangeRate).toFixed(4)}`
                                : ''}
                        </p>
                    ) : null}
                    {services.length > 0 || certificationType || timeline ? (
                        <p className="mt-0.5 text-[11px] font-medium text-[#225175]">
                            {[
                                services.length > 0
                                    ? services.join(', ')
                                    : certificationType,
                                timeline ? `Timeline: ${timeline}` : null,
                            ]
                                .filter(Boolean)
                                .join(' · ')}
                        </p>
                    ) : null}
                    <p className="text-[11px] text-[#5c6775]">
                        SAC {firm.sac || '998346'} ·{' '}
                        {firm.sac_description ||
                            'Technical testing and analysis services'}
                    </p>
                    {notes ? (
                        <p className="mt-1 text-[11px] text-[#5c6775]">
                            {notes}
                        </p>
                    ) : null}
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] table-fixed border-collapse">
                        <thead>
                            <tr className="border-b-2 border-[#225175] text-left text-[9px] tracking-[0.12em] text-[#225175] uppercase">
                                <th className="w-[6%] py-2 pr-2">#</th>
                                <th className="w-[34%] py-2 pr-2">
                                    Description
                                </th>
                                <th className="w-[16%] py-2 pr-2">Standard</th>
                                <th className="w-[18%] py-2 pr-2">
                                    Laboratory
                                </th>
                                <th className="w-[8%] py-2 text-right">Qty</th>
                                <th className="w-[18%] py-2 text-right">
                                    Amount
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {lines
                                .filter((line) => line.description)
                                .map((line, index) => (
                                    <tr
                                        key={`${line.description}-${index}`}
                                        className="border-b border-[#eceff3]"
                                    >
                                        <td className="py-2 pr-2">
                                            {index + 1}
                                        </td>
                                        <td className="py-2 pr-2">
                                            <span>{line.description}</span>
                                            {line.destination &&
                                            line.destination !==
                                                'Payable to Instacertify' ? (
                                                <span className="block text-[10px] text-[#5c6775]">
                                                    {line.destination}
                                                </span>
                                            ) : null}
                                        </td>
                                        <td className="py-2 pr-2">
                                            {line.standard || '—'}
                                        </td>
                                        <td className="py-2 pr-2">
                                            {line.lab || '—'}
                                        </td>
                                        <td className="py-2 text-right font-mono tabular-nums">
                                            {line.qty || '—'}
                                        </td>
                                        <td className="py-2 text-right font-mono tabular-nums">
                                            {money(
                                                (Number(line.qty) || 0) *
                                                    (Number(line.unit_price) ||
                                                        0),
                                                currency,
                                            )}
                                        </td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>

                <div className="grid gap-4 sm:grid-cols-[1.4fr_0.8fr]">
                    <div>
                        <p className="text-[10px] tracking-[0.14em] text-[#7b8694] uppercase">
                            Amount in words
                        </p>
                        <p className="mt-1 text-[11px]">
                            {rupeesInWords(totals.total)}
                        </p>
                    </div>
                    <dl className="space-y-1 text-[11px]">
                        <div className="flex justify-between">
                            <dt className="text-[#5c6775]">Subtotal</dt>
                            <dd className="font-mono">
                                {money(totals.subtotal, currency)}
                            </dd>
                        </div>
                        {gst.supply === 'inter' ? (
                            <div className="flex justify-between">
                                <dt className="text-[#5c6775]">
                                    IGST {gst.igstRate}%
                                </dt>
                                <dd className="font-mono">
                                    {money(gst.igst, currency)}
                                </dd>
                            </div>
                        ) : (
                            <>
                                <div className="flex justify-between">
                                    <dt className="text-[#5c6775]">
                                        CGST {gst.cgstRate}%
                                    </dt>
                                    <dd className="font-mono">
                                        {money(gst.cgst, currency)}
                                    </dd>
                                </div>
                                <div className="flex justify-between">
                                    <dt className="text-[#5c6775]">
                                        {gst.stateTax} {gst.sgstRate}%
                                    </dt>
                                    <dd className="font-mono">
                                        {money(gst.sgst, currency)}
                                    </dd>
                                </div>
                            </>
                        )}
                        <div className="flex justify-between border-t border-[#e4e7ec] pt-1 text-sm font-semibold text-[#225175]">
                            <dt>Total</dt>
                            <dd className="font-mono">
                                {money(totals.total, currency)}
                            </dd>
                        </div>
                    </dl>
                </div>

                {sectionEntries.length > 0 ? (
                    <div className="space-y-3 border-t border-[#e4e7ec] pt-3">
                        {sectionEntries.map(([key, body]) => (
                            <div key={key}>
                                <p className="text-[10px] font-semibold tracking-[0.14em] text-[#225175] uppercase">
                                    {sectionHeading(key)}
                                </p>
                                <p className="mt-1 text-[10.5px] leading-4 whitespace-pre-line text-[#3d4754]">
                                    {body}
                                </p>
                            </div>
                        ))}
                    </div>
                ) : null}

                <div className="border-t border-[#e4e7ec] pt-3">
                    <p className="text-[10px] tracking-[0.14em] text-[#7b8694] uppercase">
                        Terms
                    </p>
                    <p className="mt-1 text-[10px] leading-4 whitespace-pre-line text-[#3d4754]">
                        {terms || firm.terms}
                    </p>
                </div>

                <div className="flex items-end justify-between border-t border-[#e4e7ec] pt-4 text-[10px] text-[#5c6775]">
                    <div>
                        {firm.bank.account ? (
                            <>
                                <p>Remit to {firm.bank.name}</p>
                                <p>
                                    A/c {firm.bank.account} · IFSC{' '}
                                    {firm.bank.ifsc}
                                </p>
                            </>
                        ) : (
                            <p>{firm.website}</p>
                        )}
                    </div>
                    <div className="text-right">
                        <p className="font-semibold text-[#0d2538]">
                            {firm.signatory}
                        </p>
                        <p>{firm.signatory_title}</p>
                    </div>
                </div>
            </div>
        </article>
    );
}
