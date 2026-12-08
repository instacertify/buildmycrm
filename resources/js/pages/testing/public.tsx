import { Head, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

type Product = {
    product_name?: string;
    model?: string;
    brand?: string;
    manufacturer?: string;
    origin?: string;
    rating?: string;
    description?: string;
};

export default function TestRequestPublic({
    order,
}: {
    order: {
        code: string;
        customer: string | null;
        standard: string | null;
        standard_title: string | null;
        laboratory: string | null;
        received: boolean;
        product: Product;
    };
}) {
    const form = useForm({
        product_name: order.product.product_name ?? '',
        model: order.product.model ?? '',
        brand: order.product.brand ?? '',
        manufacturer: order.product.manufacturer ?? '',
        origin: order.product.origin ?? '',
        rating: order.product.rating ?? '',
        description: order.product.description ?? '',
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post(window.location.pathname);
    }

    return (
        <>
            <Head title={`Product details ${order.code}`} />
            <main className="mx-auto min-h-screen max-w-xl bg-[#f4f2ec] px-4 py-10 text-[#1b2430]">
                <p className="text-xs font-semibold tracking-[0.16em] text-[#676879] uppercase">
                    Instacertify · {order.code}
                </p>
                <h1 className="mt-2 text-2xl font-semibold">
                    Tell us about the product
                </h1>
                <p className="mt-2 text-sm text-[#5c6775]">
                    {order.customer} · {order.standard} {order.standard_title}
                    {order.laboratory ? ` · ${order.laboratory}` : ''}
                </p>
                {order.received ? (
                    <p className="mt-4 rounded-lg bg-[#e3f9ef] px-3 py-2 text-sm text-[#007a47]">
                        We have your product details. You can update them below.
                    </p>
                ) : null}
                <form
                    className="mt-6 grid gap-3 rounded-xl border border-l-4 border-[#e4e0d6] border-l-[#a25ddc] bg-white p-4 shadow-[0_1px_2px_rgba(12,35,64,0.04)]"
                    onSubmit={submit}
                >
                    <label className="grid gap-1 text-sm">
                        Product name
                        <input
                            className="rounded-md border border-[#e4e0d6] bg-white px-3 py-2"
                            value={form.data.product_name}
                            onChange={(event) =>
                                form.setData('product_name', event.target.value)
                            }
                            required
                        />
                    </label>
                    {(
                        [
                            ['model', 'Model'],
                            ['brand', 'Brand'],
                            ['manufacturer', 'Manufacturer'],
                            ['origin', 'Country of origin'],
                            ['rating', 'Rating or specification'],
                        ] as const
                    ).map(([key, label]) => (
                        <label key={key} className="grid gap-1 text-sm">
                            {label}
                            <input
                                className="rounded-md border border-[#e4e0d6] bg-white px-3 py-2"
                                value={form.data[key]}
                                onChange={(event) =>
                                    form.setData(key, event.target.value)
                                }
                            />
                        </label>
                    ))}
                    <label className="grid gap-1 text-sm">
                        Anything else the laboratory should know
                        <textarea
                            className="min-h-24 rounded-md border border-[#e4e0d6] bg-white px-3 py-2"
                            value={form.data.description}
                            onChange={(event) =>
                                form.setData('description', event.target.value)
                            }
                        />
                    </label>
                    <button
                        type="submit"
                        className="rounded-md bg-[#0c2340] px-4 py-2 text-sm font-semibold text-white"
                        disabled={form.processing}
                    >
                        Send product details
                    </button>
                </form>
            </main>
        </>
    );
}
