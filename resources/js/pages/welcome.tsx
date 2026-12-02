import { Head, Link, usePage } from '@inertiajs/react';
import { dashboard, login, register } from '@/routes';

export default function Welcome() {
    const { auth, firm } = usePage().props;

    return (
        <>
            <Head title="Instacertify" />
            <div className="min-h-screen bg-[#0d2538] text-white">
                <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-6 py-10 lg:grid-cols-[1.1fr_0.9fr]">
                    <div>
                        <img
                            src="/brand/instacertify-wordmark-white.png"
                            alt="Instacertify"
                            className="h-10 w-auto"
                        />
                        <p className="mt-6 text-xs tracking-[0.22em] text-[#77b9d8] uppercase">
                            Certification made simple
                        </p>
                        <h1 className="mt-4 max-w-xl text-5xl leading-tight font-semibold">
                            The operating record for testing, certification and
                            the customers behind them.
                        </h1>
                        <p className="mt-5 max-w-lg text-sm leading-6 text-white/70">
                            {firm.tagline}. Leads, a customer drive, partner-lab
                            prices, and quotations that stay on the letterhead.
                        </p>
                        <div className="mt-8 flex gap-3">
                            {auth.user ? (
                                <Link
                                    href={dashboard()}
                                    className="rounded-md bg-[#ef6a24] px-4 py-2 text-sm font-medium text-white"
                                >
                                    Open the desk
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={login()}
                                        className="rounded-md bg-[#ef6a24] px-4 py-2 text-sm font-medium text-white"
                                    >
                                        Log in
                                    </Link>
                                    <Link
                                        href={register()}
                                        className="rounded-md border border-white/20 px-4 py-2 text-sm"
                                    >
                                        Create an account
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                    <div className="rounded-2xl bg-white p-6 text-[#0d2538] shadow-2xl">
                        <img
                            src="/brand/instacertify-logo.png"
                            alt=""
                            className="h-8 w-auto"
                        />
                        <p className="mt-5 text-[11px] tracking-[0.16em] text-[#225175] uppercase">
                            On the desk
                        </p>
                        <div className="mt-4 space-y-3 text-sm">
                            {[
                                'Lead pipeline and follow-ups',
                                'Customer drive for every file',
                                'Standards, laboratories and prices',
                                'Running quotation on letterhead',
                                'BIS, WPC, EPR and LMPC workflows',
                            ].map((item) => (
                                <div
                                    key={item}
                                    className="flex items-center gap-3 border-b border-[#d3e2ec] py-2"
                                >
                                    <span className="size-1.5 rounded-full bg-[#ef6a24]" />
                                    {item}
                                </div>
                            ))}
                        </div>
                        <p className="mt-5 text-xs text-[#5b7086]">
                            Admin: nikhil@instacertify.com · password
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
