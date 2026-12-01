import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Page, Panel, StatusPill } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { controlClass, formatDate, inr, labelOf, useCan } from '@/lib/crm';

type Quote = {
    id: number;
    number: string;
    status: string;
    issue_date: string;
    total: string;
    customer?: { brand_name: string } | null;
};
type Invoice = {
    id: number;
    number: string;
    display_status: string;
    issue_date: string;
    due_date: string | null;
    subtotal: string;
    total: string;
    amount_paid: string;
    supply_kind: string;
    cgst_amount: string;
    sgst_amount: string;
    igst_amount: string;
    place_of_supply: string | null;
    customer?: { brand_name: string } | null;
};
type Payment = {
    id: number;
    amount: string;
    method: string;
    reference: string | null;
    paid_on: string;
    customer?: { brand_name: string } | null;
    invoice?: { number: string } | null;
};

const schema = z.object({
    invoice_id: z.coerce.number().int().positive(),
    amount: z.coerce.number().min(0),
    tds_amount: z.coerce.number().min(0),
    method: z.string().min(1),
    reference: z.string().optional(),
    paid_on: z.string().min(1),
});

export default function FinanceIndex({
    quotations,
    invoices,
    payments,
    summary,
    books,
}: {
    quotations: Quote[];
    invoices: Invoice[];
    payments: Payment[];
    summary: {
        outstanding: number;
        overdue: number;
        collected_month: number;
        gst: { taxable: number; cgst: number; sgst: number; igst: number };
    };
    books: {
        trial: { code: string; name: string; debit: number; credit: number }[];
    };
}) {
    const { catalog } = usePage().props;
    const can = useCan('finance');
    const [open, setOpen] = useState(false);
    const form = useForm<
        z.input<typeof schema>,
        unknown,
        z.output<typeof schema>
    >({
        resolver: zodResolver(schema),
        defaultValues: {
            invoice_id: invoices[0]?.id ?? 0,
            amount: 0,
            tds_amount: 0,
            method: 'neft',
            reference: '',
            paid_on: new Date().toISOString().slice(0, 10),
        },
    });

    return (
        <>
            <Head title="Finance" />
            <Page
                eyebrow="Company"
                title="Quotations, invoices, collections"
                description="Tax invoices split CGST and SGST inside Uttar Pradesh, and charge IGST everywhere else. Receipts post to the ledger, including TDS under section 194J."
                actions={
                    can.write ? (
                        <>
                            <Button asChild>
                                <Link href="/finance/quotations/create">
                                    New quotation
                                </Link>
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setOpen(true)}
                            >
                                Record payment
                            </Button>
                        </>
                    ) : null
                }
            >
                <div className="grid gap-3 md:grid-cols-4">
                    <Panel className="p-4">
                        <p className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                            Outstanding
                        </p>
                        <p className="mt-2 font-mono text-2xl">
                            {inr(summary.outstanding)}
                        </p>
                    </Panel>
                    <Panel className="p-4">
                        <p className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                            Overdue invoices
                        </p>
                        <p className="mt-2 font-mono text-2xl">
                            {summary.overdue}
                        </p>
                    </Panel>
                    <Panel className="p-4">
                        <p className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                            Output GST
                        </p>
                        <p className="mt-2 font-mono text-2xl">
                            {inr(outputGst(books.trial))}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            This month CGST {inr(summary.gst.cgst)} · SGST{' '}
                            {inr(summary.gst.sgst)} · IGST{' '}
                            {inr(summary.gst.igst)}
                        </p>
                    </Panel>
                    <Panel className="p-4">
                        <p className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                            Collected this month
                        </p>
                        <p className="mt-2 font-mono text-2xl">
                            {inr(summary.collected_month)}
                        </p>
                    </Panel>
                </div>
                <div className="grid gap-4 xl:grid-cols-2">
                    <Panel className="p-4">
                        <p className="text-sm font-medium">Quotations</p>
                        <div className="mt-3 divide-y">
                            {quotations.map((quote) => (
                                <Link
                                    key={quote.id}
                                    href={`/finance/quotations/${quote.id}`}
                                    className="flex items-center justify-between gap-3 py-2 text-sm"
                                >
                                    <span>
                                        <span className="font-mono">
                                            {quote.number}
                                        </span>
                                        <span className="block text-xs text-muted-foreground">
                                            {quote.customer?.brand_name} ·{' '}
                                            {formatDate(quote.issue_date)}
                                        </span>
                                    </span>
                                    <StatusPill
                                        value={quote.status}
                                        label={labelOf(
                                            catalog.quote_statuses,
                                            quote.status,
                                        )}
                                    />
                                    <span className="font-mono">
                                        {inr(quote.total)}
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </Panel>
                    <Panel className="p-4">
                        <p className="text-sm font-medium">Invoices</p>
                        <div className="mt-3 divide-y">
                            {invoices.map((invoice) => (
                                <div
                                    key={invoice.id}
                                    className="flex items-center justify-between gap-3 py-2 text-sm"
                                >
                                    <span>
                                        <a
                                            href={`/finance/invoices/${invoice.id}/pdf`}
                                            className="font-mono underline-offset-2 hover:underline"
                                        >
                                            {invoice.number}
                                        </a>
                                        <span className="block text-xs text-muted-foreground">
                                            {invoice.customer?.brand_name} ·{' '}
                                            {invoice.supply_kind === 'inter'
                                                ? 'IGST'
                                                : 'CGST + SGST'}{' '}
                                            · {invoice.place_of_supply} · due{' '}
                                            {formatDate(invoice.due_date)}
                                        </span>
                                    </span>
                                    <StatusPill
                                        value={invoice.display_status}
                                        label={labelOf(
                                            catalog.invoice_statuses,
                                            invoice.display_status,
                                        )}
                                    />
                                    <span className="font-mono">
                                        {inr(
                                            Number(invoice.total) -
                                                Number(invoice.amount_paid),
                                        )}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </Panel>
                </div>
                <Panel className="p-4">
                    <p className="text-sm font-medium">Trial balance</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Each tax invoice debits sundry debtors and credits
                        professional fees plus the output GST accounts. A
                        receipt debits the bank, and TDS under section 194J
                        debits TDS receivable.
                    </p>
                    <table className="mt-3 w-full text-sm">
                        <thead>
                            <tr className="text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
                                <th className="py-2 text-left font-medium">
                                    Account
                                </th>
                                <th className="py-2 text-right font-medium">
                                    Debit
                                </th>
                                <th className="py-2 text-right font-medium">
                                    Credit
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {books.trial.map((row) => (
                                <tr key={row.code}>
                                    <td className="py-2">
                                        <span className="mr-3 font-mono text-muted-foreground">
                                            {row.code}
                                        </span>
                                        {row.name}
                                    </td>
                                    <td className="py-2 text-right font-mono">
                                        {row.debit > 0 ? inr(row.debit) : '—'}
                                    </td>
                                    <td className="py-2 text-right font-mono">
                                        {row.credit > 0 ? inr(row.credit) : '—'}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {books.trial.length === 0 ? (
                        <p className="py-2 text-sm text-muted-foreground">
                            No vouchers yet. Raise an invoice to open the books.
                        </p>
                    ) : null}
                </Panel>
                <Panel className="p-4">
                    <p className="text-sm font-medium">Recent payments</p>
                    <div className="mt-3 divide-y">
                        {payments.map((payment) => (
                            <div
                                key={payment.id}
                                className="flex justify-between py-2 text-sm"
                            >
                                <span>
                                    {payment.customer?.brand_name} ·{' '}
                                    {payment.invoice?.number}
                                </span>
                                <span className="text-muted-foreground">
                                    {labelOf(
                                        catalog.payment_methods,
                                        payment.method,
                                    )}{' '}
                                    {payment.reference}
                                </span>
                                <span className="font-mono">
                                    {inr(payment.amount)}
                                </span>
                            </div>
                        ))}
                    </div>
                </Panel>
            </Page>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Record a payment</DialogTitle>
                    </DialogHeader>
                    <form
                        className="grid gap-3"
                        onSubmit={form.handleSubmit((values) =>
                            router.post('/finance/payments', values, {
                                onSuccess: () => setOpen(false),
                            }),
                        )}
                    >
                        <label className="grid gap-1 text-sm">
                            Invoice
                            <select
                                className={controlClass}
                                {...form.register('invoice_id')}
                            >
                                {invoices.map((invoice) => (
                                    <option key={invoice.id} value={invoice.id}>
                                        {invoice.number} ·{' '}
                                        {invoice.customer?.brand_name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="grid gap-1 text-sm">
                            Amount received in the bank
                            <Input
                                type="number"
                                step="0.01"
                                {...form.register('amount')}
                            />
                        </label>
                        <label className="grid gap-1 text-sm">
                            TDS deducted u/s 194J
                            <Input
                                type="number"
                                step="0.01"
                                {...form.register('tds_amount')}
                            />
                            <span className="text-xs text-muted-foreground">
                                Ten percent of the professional fee, before GST.
                                The bank receipt and the TDS together clear the
                                invoice.
                            </span>
                        </label>
                        <label className="grid gap-1 text-sm">
                            Method
                            <select
                                className={controlClass}
                                {...form.register('method')}
                            >
                                {Object.entries(catalog.payment_methods).map(
                                    ([key, label]) => (
                                        <option key={key} value={key}>
                                            {label}
                                        </option>
                                    ),
                                )}
                            </select>
                        </label>
                        <label className="grid gap-1 text-sm">
                            Reference
                            <Input {...form.register('reference')} />
                        </label>
                        <label className="grid gap-1 text-sm">
                            Paid on
                            <Input type="date" {...form.register('paid_on')} />
                        </label>
                        <Button type="submit">Save payment</Button>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

function outputGst(
    trial: { code: string; debit: number; credit: number }[],
): number {
    return trial
        .filter((row) => row.code.startsWith('21'))
        .reduce((sum, row) => sum + row.credit - row.debit, 0);
}

FinanceIndex.layout = { breadcrumbs: [{ title: 'Finance', href: '/finance' }] };
