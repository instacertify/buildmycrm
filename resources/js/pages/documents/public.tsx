import { Head, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

type SheetItem = {
    id: number;
    name: string;
    received: boolean;
    file_name: string | null;
};

export default function DocumentShare({
    sheet,
}: {
    sheet: {
        code: string;
        title: string;
        customer: string | null;
        work: string | null;
        items: SheetItem[];
    };
}) {
    const [pending, setPending] = useState<number | null>(null);

    function upload(event: FormEvent<HTMLFormElement>, itemId: number) {
        event.preventDefault();
        const file = new FormData(event.currentTarget).get('file');

        if (!(file instanceof File) || file.size === 0) {
            return;
        }

        const data = new FormData();
        data.append('item_id', String(itemId));
        data.append('file', file);
        setPending(itemId);
        router.post(window.location.pathname, data, {
            forceFormData: true,
            onFinish: () => setPending(null),
        });
    }

    return (
        <>
            <Head title={sheet.code} />
            <main className="mx-auto min-h-screen max-w-xl bg-white px-4 py-10 text-[#1b2430]">
                <p className="text-xs font-semibold tracking-[0.16em] text-[#676879] uppercase">
                    Instacertify · {sheet.code}
                </p>
                <h1 className="mt-2 text-2xl font-semibold">{sheet.title}</h1>
                <p className="mt-2 text-sm text-[#5c6775]">
                    {sheet.customer}
                    {sheet.work ? ` · ${sheet.work}` : ''}
                </p>
                <p className="mt-3 text-sm text-[#5c6775]">
                    Upload each document below. The files are saved on your
                    customer record and used while the work is processed.
                </p>
                <div className="mt-6 grid gap-3">
                    {sheet.items.map((item) => (
                        <form
                            key={item.id}
                            className="rounded-xl border border-l-4 border-[#e6e8ec] border-l-[#00c2e0] bg-white p-4"
                            onSubmit={(event) => upload(event, item.id)}
                        >
                            <p className="text-sm font-semibold">{item.name}</p>
                            {item.received && item.file_name ? (
                                <p className="mt-1 text-xs text-[#007a47]">
                                    Received · {item.file_name}. You can replace
                                    it.
                                </p>
                            ) : (
                                <p className="mt-1 text-xs text-[#5c6775]">
                                    Still needed
                                </p>
                            )}
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                <input
                                    name="file"
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*"
                                    className="max-w-full text-sm"
                                    required
                                />
                                <button
                                    type="submit"
                                    disabled={pending === item.id}
                                    className="rounded-md bg-[#0c2340] px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
                                >
                                    {pending === item.id ? 'Saving' : 'Upload'}
                                </button>
                            </div>
                        </form>
                    ))}
                </div>
            </main>
        </>
    );
}
