<?php

namespace Tests\Unit;

use App\Support\AmountInWords;
use App\Support\QuoteMath;
use PHPUnit\Framework\TestCase;

class QuoteMathTest extends TestCase
{
    public function test_gst_is_applied_to_the_sum_of_line_amounts(): void
    {
        $summary = QuoteMath::summarize([
            ['description' => 'IS 302 fan', 'qty' => 2, 'unit_price' => 12500],
            ['description' => 'Coordination', 'qty' => 1, 'unit_price' => 4000],
        ], 18);

        $this->assertSame(29000.0, $summary['subtotal']);
        $this->assertSame(5220.0, $summary['tax_amount']);
        $this->assertSame(34220.0, $summary['total']);
        $this->assertSame(25000.0, $summary['items'][0]['amount']);
    }

    public function test_rupees_are_written_in_indian_words(): void
    {
        $this->assertSame(
            'Thirty four thousand two hundred twenty rupees only',
            AmountInWords::rupees(34220),
        );
        $this->assertSame(
            'One hundred one rupees and fifty paise only',
            AmountInWords::rupees(101.5),
        );
    }
}
