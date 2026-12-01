<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Quotation;
use App\Models\TestOrder;
use App\Support\AmountInWords;
use App\Support\DriveLibrary;
use App\Support\IndianGst;
use Barryvdh\DomPDF\Facade\Pdf;

class CustomerAlignment
{
    public function fileQuotation(Quotation $quotation, ?int $userId): void
    {
        $quotation->loadMissing(['customer', 'items.standard', 'items.lab', 'owner']);
        $customer = $quotation->customer;

        if (! $customer instanceof Customer) {
            return;
        }

        $binary = Pdf::loadView('pdf.quotation', [
            'quotation' => $quotation,
            'firm' => config('meridian.firm'),
            'words' => AmountInWords::rupees((float) $quotation->total),
            'state_tax' => IndianGst::stateTaxLabel($quotation->gst_code),
        ])->setPaper('a4')->output();

        DriveLibrary::replace(
            $customer,
            'Quotations',
            $quotation->number.'.pdf',
            $binary,
            'application/pdf',
            $userId,
        );
    }

    public function alignOpenQuotations(Customer $customer): void
    {
        Quotation::query()
            ->where('customer_id', $customer->id)
            ->whereIn('status', ['draft', 'sent', 'accepted'])
            ->whereDoesntHave('invoices')
            ->get()
            ->each(function (Quotation $quotation) use ($customer): void {
                $quotation->fill(IndianGst::columns((float) $quotation->subtotal, $customer->state, $customer->gstin));
                $quotation->save();
                $this->fileQuotation($quotation, null);
            });
    }

    public function fileReport(TestOrder $order, ?int $userId): void
    {
        $order->loadMissing(['customer', 'project', 'standard', 'lab', 'owner']);
        $customer = $order->customer;

        if (! $customer instanceof Customer) {
            return;
        }

        $binary = Pdf::loadView('pdf.test-report', [
            'order' => $order,
            'customer' => $customer,
            'firm' => config('meridian.firm'),
        ])->setPaper('a4')->output();

        DriveLibrary::replace(
            $customer,
            'Test reports',
            $order->code.'-report.pdf',
            $binary,
            'application/pdf',
            $userId,
        );
    }
}
