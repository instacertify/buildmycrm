import { Head } from '@inertiajs/react';
import { ExchangeRateForm } from '@/components/meridian/exchange-rates';
import Heading from '@/components/heading';

export default function ExchangeSettings() {
    return (
        <>
            <Head title="Exchange rates" />
            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Exchange rates"
                    description="The rate for this week. A quotation in another currency uses it, and the books stay in rupees."
                />
                <ExchangeRateForm />
            </div>
        </>
    );
}

ExchangeSettings.layout = {
    breadcrumbs: [{ title: 'Exchange rates', href: '/settings/exchange' }],
};
