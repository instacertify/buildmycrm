import { Head, Link, usePage } from '@inertiajs/react';
import { dashboard, login, register } from '@/routes';

export default function Welcome() {
    const { auth, firm } = usePage().props;

    return (
        <>
            <Head title="Meridian" />
            <div className="min-h-screen bg-[#10151c] text-white">
                <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-6 py-10 lg:grid-cols-[1.1fr_0.9fr]">
                    <div>
                        <p className="text-xs tracking-[0.22em] text-[#9fd8cf] uppercase">
                            Meridian compliance desk
                        </p>
                        <h1 className="mt-4 max-w-xl font-serif text-5xl leading-tight">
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
                                    className="rounded-md bg-[#d7f3ee] px-4 py-2 text-sm font-medium text-[#10332f]"
                                >
                                    Open the desk
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={login()}
                                        className="rounded-md bg-[#d7f3ee] px-4 py-2 text-sm font-medium text-[#10332f]"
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
                    <div className="rounded-2xl bg-white p-6 text-[#1c2430] shadow-2xl">
                        <p className="text-[11px] tracking-[0.16em] text-[#0f5f5a] uppercase">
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
                                    className="flex items-center gap-3 border-b border-[#e7ebf0] py-2"
                                >
                                    <span className="size-1.5 rounded-full bg-[#0f766e]" />
                                    {item}
                                </div>
                            ))}
                        </div>
                        <p className="mt-5 text-xs text-[#5c6775]">
                            Demo director: meera.shah@meridian.test · password
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
