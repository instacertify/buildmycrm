<?php

namespace App\Services;

use App\Models\Account;
use App\Models\Invoice;
use App\Models\JournalEntry;
use App\Models\JournalLine;
use App\Models\Payment;
use App\Models\Quotation;
use App\Support\IndianGst;
use Illuminate\Support\Facades\DB;

class Ledger
{
    public static function syncExisting(): void
    {
        if (! Account::query()->exists()) {
            foreach ([
                ['1100', 'Sundry debtors', 'asset'],
                ['1200', 'Bank', 'asset'],
                ['1300', 'TDS receivable', 'asset'],
                ['2100', 'Output CGST', 'liability'],
                ['2110', 'Output SGST', 'liability'],
                ['2120', 'Output IGST', 'liability'],
                ['4100', 'Professional fees', 'income'],
            ] as [$code, $name, $nature]) {
                Account::query()->create(['code' => $code, 'name' => $name, 'nature' => $nature]);
            }
        }

        Quotation::query()->with('customer')->each(function (Quotation $quotation): void {
            $quotation->update(IndianGst::columns(
                (float) $quotation->subtotal,
                $quotation->customer?->state,
                $quotation->customer?->gstin,
            ));
        });

        Invoice::query()->with('customer')->each(function (Invoice $invoice): void {
            $invoice->update(IndianGst::columns(
                (float) $invoice->subtotal,
                $invoice->customer?->state,
                $invoice->customer?->gstin,
            ));
            self::postInvoice($invoice->fresh() ?? $invoice);
        });

        Payment::query()->each(function (Payment $payment): void {
            self::postReceipt($payment);
        });
    }

    public static function postInvoice(Invoice $invoice): void
    {
        self::replace('sales', $invoice->id, null, [
            'entry_date' => $invoice->issue_date->toDateString(),
            'reference' => $invoice->number,
            'narration' => 'Tax invoice '.$invoice->number,
            'invoice_id' => $invoice->id,
        ], self::salesLines($invoice));
    }

    public static function postReceipt(Payment $payment): void
    {
        $payment->loadMissing('invoice');
        $invoice = $payment->invoice;
        $bank = round((float) $payment->amount, 2);
        $tds = round((float) $payment->tds_amount, 2);
        $applied = round($bank + $tds, 2);
        $lines = [];

        if ($bank > 0) {
            $lines[] = ['1200', $bank, 0];
        }

        if ($tds > 0) {
            $lines[] = ['1300', $tds, 0];
        }

        $lines[] = ['1100', 0, $applied];

        self::replace('receipt', null, $payment->id, [
            'entry_date' => $payment->paid_on->toDateString(),
            'reference' => $invoice instanceof Invoice ? $invoice->number : 'Receipt',
            'narration' => 'Receipt against '.($invoice instanceof Invoice ? $invoice->number : 'an invoice'),
            'invoice_id' => $payment->invoice_id,
            'payment_id' => $payment->id,
        ], $lines);
    }

    /**
     * @return list<array{0: string, 1: float, 2: float}>
     */
    private static function salesLines(Invoice $invoice): array
    {
        $lines = [
            ['1100', round((float) $invoice->total, 2), 0.0],
            ['4100', 0.0, round((float) $invoice->subtotal, 2)],
        ];

        foreach ([
            '2100' => (float) $invoice->cgst_amount,
            '2110' => (float) $invoice->sgst_amount,
            '2120' => (float) $invoice->igst_amount,
        ] as $code => $amount) {
            if ($amount > 0) {
                $lines[] = [(string) $code, 0.0, round($amount, 2)];
            }
        }

        return $lines;
    }

    /**
     * @param  array<string, mixed>  $header
     * @param  list<array{0: string, 1: float, 2: float}>  $lines
     */
    private static function replace(string $voucher, ?int $invoiceId, ?int $paymentId, array $header, array $lines): void
    {
        DB::transaction(function () use ($voucher, $invoiceId, $paymentId, $header, $lines): void {
            $existing = JournalEntry::query()->where('voucher', $voucher);

            if ($paymentId !== null) {
                $existing->where('payment_id', $paymentId);
            } else {
                $existing->where('invoice_id', $invoiceId)->whereNull('payment_id');
            }

            $existing->delete();

            $entry = JournalEntry::query()->create([
                'voucher' => $voucher,
                ...$header,
            ]);

            foreach ($lines as [$code, $debit, $credit]) {
                $account = Account::query()->where('code', $code)->first();

                if ($account === null || ($debit <= 0 && $credit <= 0)) {
                    continue;
                }

                JournalLine::query()->create([
                    'journal_entry_id' => $entry->id,
                    'account_id' => $account->id,
                    'debit' => $debit,
                    'credit' => $credit,
                ]);
            }
        });
    }
}
