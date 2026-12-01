<?php

namespace Tests\Unit;

use App\Support\IndianGst;
use Tests\TestCase;

class IndianGstTest extends TestCase
{
    public function test_a_supply_inside_uttar_pradesh_splits_into_cgst_and_sgst(): void
    {
        $gst = IndianGst::assess(29000, 'Uttar Pradesh', null);

        $this->assertSame('intra', $gst['supply']);
        $this->assertSame('09', $gst['code']);
        $this->assertSame(2610.0, $gst['cgst_amount']);
        $this->assertSame(2610.0, $gst['sgst_amount']);
        $this->assertSame(0.0, $gst['igst_amount']);
        $this->assertSame(34220.0, $gst['total']);
        $this->assertSame('SGST', $gst['state_tax']);
    }

    public function test_a_gstin_from_another_state_charges_igst(): void
    {
        $gst = IndianGst::assess(10000, 'Uttar Pradesh', '27AALCS9104Q1Z6');

        $this->assertSame('inter', $gst['supply']);
        $this->assertSame('Maharashtra', $gst['place']);
        $this->assertSame(1800.0, $gst['igst_amount']);
        $this->assertSame(0.0, $gst['cgst_amount']);
    }

    public function test_chandigarh_uses_utgst(): void
    {
        $gst = IndianGst::assess(1000, 'Chandigarh', null);

        $this->assertSame('UTGST', $gst['state_tax']);
        $this->assertSame('inter', $gst['supply']);
    }
}
