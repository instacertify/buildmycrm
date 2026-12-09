import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { fieldValue, SearchSelect } from '@/components/meridian/search-select';
import { Page, Panel, StatusPill } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { formatDate, inr, labelOf, useCan } from '@/lib/crm';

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
}: {
    quotations: Quote[];
    invoices: Invoice[];
    payments: Payment[];
    summary: {
        outstanding: number;
        overdue: number;
        collected_month: number;
        gst: {
            taxable: number;
            output: number;
            cgst: number;
            sgst: number;
            igst: number;
        };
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
                description="Zoho Books is the ledger. Invoices, proformas, and receipts are created there, and Sync copies the documents and balances back here. TDS under section 194J is sent with the receipt."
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
                                onClick={() =>
                                    router.post('/finance/zoho/sync')
                                }
                            >
                                Sync Zoho Books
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
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Panel className="flex h-full min-h-36 flex-col p-5">
                        <p className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                            Outstanding
                        </p>
                        <p className="mt-4 text-2xl leading-tight font-semibold break-words tabular-nums">
                            {inr(summary.outstanding)}
                        </p>
                    </Panel>
                    <Panel className="flex h-full min-h-36 flex-col p-5">
                        <p className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                            Overdue invoices
                        </p>
                        <p className="mt-4 text-2xl leading-tight font-semibold break-words tabular-nums">
                            {summary.overdue}
                        </p>
                    </Panel>
                    <Panel className="flex h-full min-h-36 flex-col p-5">
                        <p className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                            Output GST
                        </p>
                        <p className="mt-4 text-2xl leading-tight font-semibold break-words tabular-nums">
                            {inr(summary.gst.output)}
                        </p>
                        <p className="mt-auto pt-3 text-sm leading-5 text-muted-foreground">
                            This month CGST {inr(summary.gst.cgst)} · SGST{' '}
                            {inr(summary.gst.sgst)} · IGST{' '}
                            {inr(summary.gst.igst)}
                        </p>
                    </Panel>
                    <Panel className="flex h-full min-h-36 flex-col p-5">
                        <p className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                            Collected this month
                        </p>
                        <p className="mt-4 text-2xl leading-tight font-semibold break-words tabular-nums">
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
                                    className="grid gap-2 py-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-3"
                                >
                                    <span className="min-w-0">
                                        <span className="font-mono">
                                            {quote.number}
                                        </span>
                                        <span className="block truncate text-xs text-muted-foreground">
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
                                    <span className="font-mono sm:text-right">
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
                                    className="grid gap-2 py-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-3"
                                >
                                    <span className="min-w-0">
                                        <a
                                            href={`/finance/invoices/${invoice.id}/pdf`}
                                            className="font-mono underline-offset-2 hover:underline"
                                        >
                                            {invoice.number}
                                        </a>
                                        <span className="block text-xs break-words text-muted-foreground">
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
                                    <span className="font-mono sm:text-right">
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
                    <p className="text-sm font-medium">Zoho Books</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        The official vouchers stay in Zoho Books. This desk
                        shows the invoices and receipts Sync has copied,
                        including the balance due. This month’s taxable value is{' '}
                        {inr(summary.gst.taxable)}.
                    </p>
                </Panel>
                <Panel className="p-4">
                    <p className="text-sm font-medium">Recent payments</p>
                    <div className="mt-3 divide-y">
                        {payments.map((payment) => (
                            <div
                                key={payment.id}
                                className="grid gap-1 py-2.5 text-sm sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-3"
                            >
                                <span className="min-w-0 truncate">
                                    {payment.customer?.brand_name} ·{' '}
                                    {payment.invoice?.number}
                                </span>
                                <span className="truncate text-muted-foreground">
                                    {labelOf(
                                        catalog.payment_methods,
                                        payment.method,
                                    )}{' '}
                                    {payment.reference}
                                </span>
                                <span className="font-mono sm:text-right">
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
                        <DialogDescription>
                            The receipt is sent to Zoho Books against the
                            selected invoice.
                        </DialogDescription>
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
                            <SearchSelect
                                placeholder="Search invoices"
                                value={fieldValue(form.watch('invoice_id'))}
                                options={invoices.map((invoice) => ({
                                    value: String(invoice.id),
                                    label: `${invoice.number} · ${invoice.customer?.brand_name ?? ''}`,
                                }))}
                                onChange={(next) =>
                                    form.setValue('invoice_id', next)
                                }
                            />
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
                            <SearchSelect
                                placeholder="Search payment method"
                                value={form.watch('method')}
                                options={Object.entries(
                                    catalog.payment_methods,
                                ).map(([value, label]) => ({
                                    value,
                                    label,
                                }))}
                                onChange={(next) =>
                                    form.setValue('method', next)
                                }
                            />
                        </label>
                        <label className="grid gap-1 text-sm">
                            Reference
                            <Input {...form.register('reference')} />
                        </label>
                        <label className="grid gap-1 text-sm">
                            Paid on
                            <Input type="date" {...form.register('paid_on')} />
                        </label>
                        <Button type="submit">Send to Zoho Books</Button>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

FinanceIndex.layout = { breadcrumbs: [{ title: 'Finance', href: '/finance' }] };
