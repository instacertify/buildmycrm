import { usePage } from '@inertiajs/react';
import {
    formatDate,
    indianGst,
    inr,
    quoteTotals,
    rupeesInWords,
} from '@/lib/crm';

export type LetterLine = {
    description: string;
    standard?: string | null;
    lab?: string | null;
    tat_days?: number;
    qty: number;
    unit_price: number;
};

export function Letterhead({
    number = 'Draft',
    issueDate,
    validUntil,
    subject,
    notes,
    terms,
    customer,
    lines,
    preparedBy,
}: {
    number?: string;
    issueDate?: string;
    validUntil?: string;
    subject: string;
    notes?: string;
    terms?: string;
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

    return (
        <article className="bg-white text-[12px] text-[#0d2538] shadow-[0_18px_50px_rgba(13,37,56,0.08)]">
            <div className="h-1.5 bg-[#225175]" />
            <div className="h-1 bg-[#ef6a24]" />
            <div className="space-y-5 p-7">
                <div className="flex items-start justify-between gap-6">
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
                    <div className="w-48 text-right">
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

                <div className="grid gap-3 sm:grid-cols-2">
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
                </div>

                <div>
                    <p className="text-[10px] tracking-[0.14em] text-[#7b8694] uppercase">
                        Subject
                    </p>
                    <p className="font-semibold">
                        {subject || 'Testing and certification services'}
                    </p>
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

                <table className="w-full border-collapse">
                    <thead>
                        <tr className="border-b-2 border-[#225175] text-left text-[9px] tracking-[0.12em] text-[#225175] uppercase">
                            <th className="py-2 pr-2">#</th>
                            <th className="py-2 pr-2">Description</th>
                            <th className="py-2 pr-2">Standard</th>
                            <th className="py-2 pr-2">Laboratory</th>
                            <th className="py-2 text-right">Amount</th>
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
                                    <td className="py-2 pr-2">{index + 1}</td>
                                    <td className="py-2 pr-2">
                                        {line.description}
                                    </td>
                                    <td className="py-2 pr-2">
                                        {line.standard || '—'}
                                    </td>
                                    <td className="py-2 pr-2">
                                        {line.lab || '—'}
                                    </td>
                                    <td className="py-2 text-right font-mono">
                                        {inr(
                                            (Number(line.qty) || 0) *
                                                (Number(line.unit_price) || 0),
                                        )}
                                    </td>
                                </tr>
                            ))}
                    </tbody>
                </table>

                <div className="grid gap-4 sm:grid-cols-[1.4fr_0.8fr]">
                    <div>
                        <p className="text-[10px] tracking-[0.14em] text-[#7b8694] uppercase">
                            Amount in words
                        </p>
                        <p className="mt-1">{rupeesInWords(gst.total)}</p>
                    </div>
                    <div className="space-y-1 text-right">
                        <p className="flex justify-between text-[#5c6775]">
                            <span>Subtotal</span>
                            <span className="font-mono">
                                {inr(totals.subtotal)}
                            </span>
                        </p>
                        {gst.supply === 'intra' ? (
                            <>
                                <p className="flex justify-between text-[#5c6775]">
                                    <span>CGST {gst.cgstRate}%</span>
                                    <span className="font-mono">
                                        {inr(gst.cgst)}
                                    </span>
                                </p>
                                <p className="flex justify-between text-[#5c6775]">
                                    <span>
                                        {gst.stateTax} {gst.sgstRate}%
                                    </span>
                                    <span className="font-mono">
                                        {inr(gst.sgst)}
                                    </span>
                                </p>
                            </>
                        ) : (
                            <p className="flex justify-between text-[#5c6775]">
                                <span>IGST {gst.igstRate}%</span>
                                <span className="font-mono">
                                    {inr(gst.igst)}
                                </span>
                            </p>
                        )}
                        <p className="flex justify-between text-base font-semibold text-[#225175]">
                            <span>Total</span>
                            <span className="font-mono">{inr(gst.total)}</span>
                        </p>
                    </div>
                </div>

                <div>
                    <p className="text-[10px] tracking-[0.14em] text-[#7b8694] uppercase">
                        Terms
                    </p>
                    <p className="mt-1 text-[10px] leading-4 whitespace-pre-line text-[#3d4754]">
                        {terms || firm.terms}
                    </p>
                </div>

                <div className="flex items-end justify-between border-t border-[#e4e7ec] pt-3 text-[10px] text-[#7b8694]">
                    <p>
                        {firm.bank.account ? (
                            <>
                                {firm.bank.name}
                                <br />
                                A/c {firm.bank.account} · IFSC {firm.bank.ifsc}
                            </>
                        ) : (
                            firm.website
                        )}
                    </p>
                    <p className="text-right text-[#1c2430]">
                        <span className="block font-semibold">
                            {firm.signatory}
                        </span>
                        {firm.signatory_title}
                    </p>
                </div>
            </div>
        </article>
    );
}
