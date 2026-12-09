import { Head, Link, router } from '@inertiajs/react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Field, Page, Panel } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import { controlClass } from '@/lib/crm';

type ScanRow = {
    id: number;
    name: string;
    note: string | null;
    at: string | null;
};

type FoundSample = {
    code: string;
    trf: string | null;
    description: string;
    status: string;
    condition: string;
    customer: string;
    standard: string | null;
    lab: string | null;
    test: string | null;
    scanner: string;
    scans: ScanRow[];
};

type Choice = {
    code: string;
    description: string;
    customer: string;
};

type Detected = { rawValue: string };

type Detector = {
    detect: (source: HTMLVideoElement) => Promise<Detected[]>;
};

function readCode(raw: string): string {
    const trimmed = raw.trim();
    const marker = '/scan/';
    const at = trimmed.lastIndexOf(marker);
    const piece = at >= 0 ? trimmed.slice(at + marker.length) : trimmed;

    return piece.split(/[?#]/)[0]?.replace(/[^A-Za-z0-9-]/g, '') ?? '';
}

function openCode(raw: string): void {
    const code = readCode(raw);

    if (code !== '') {
        router.visit(`/scan/${encodeURIComponent(code)}`);
    }
}

export default function SampleScan({
    sample,
    choices,
    missing,
}: {
    sample: FoundSample | null;
    choices: Choice[];
    missing: string | null;
}) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [camera, setCamera] = useState<'idle' | 'live' | 'unavailable'>(
        'idle',
    );

    useEffect(() => {
        const host = window as Window & {
            BarcodeDetector?: new (options: { formats: string[] }) => Detector;
        };
        const video = videoRef.current;

        if (!video || !host.BarcodeDetector || !navigator.mediaDevices) {
            setCamera('unavailable');

            return;
        }

        const detector = new host.BarcodeDetector({ formats: ['qr_code'] });
        let stream: MediaStream | null = null;
        let stopped = false;

        navigator.mediaDevices
            .getUserMedia({ video: { facingMode: 'environment' } })
            .then((opened) => {
                stream = opened;
                video.srcObject = opened;
                setCamera('live');

                const tick = (): void => {
                    if (stopped) {
                        return;
                    }

                    detector
                        .detect(video)
                        .then((codes) => {
                            const value = codes[0]?.rawValue;

                            if (value) {
                                stopped = true;
                                openCode(value);

                                return;
                            }

                            window.requestAnimationFrame(tick);
                        })
                        .catch(() => {
                            if (!stopped) {
                                window.requestAnimationFrame(tick);
                            }
                        });
                };

                void video.play().then(tick);
            })
            .catch(() => setCamera('unavailable'));

        return () => {
            stopped = true;
            stream?.getTracks().forEach((track) => track.stop());
        };
    }, []);

    function onSubmit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        const raw = new FormData(event.currentTarget).get('code');
        openCode(typeof raw === 'string' ? raw : '');
    }

    return (
        <>
            <Head title="Scan a sample" />
            <Page
                eyebrow="Laboratory"
                title="Scan a sample"
                description="Point the camera at an Instacertify QR, or type the sample number. The desk names the sample and the person scanning it."
            >
                <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
                    <Panel>
                        <video
                            ref={videoRef}
                            className="aspect-square w-full rounded-md bg-[#0c2340] object-cover"
                            muted
                            playsInline
                        />
                        <p className="mt-3 text-sm text-[#5c6775]">
                            {camera === 'live'
                                ? 'Camera is on. Hold the QR inside the frame.'
                                : 'Camera is unavailable here. Type the number printed under the mark.'}
                        </p>
                        <form className="mt-4 grid gap-3" onSubmit={onSubmit}>
                            <Field label="Sample number">
                                <input
                                    name="code"
                                    className={controlClass}
                                    placeholder="SMP-26-001"
                                    aria-label="Sample number"
                                />
                            </Field>
                            <Button type="submit">Look up this sample</Button>
                        </form>
                    </Panel>
                    <Panel>
                        {sample ? (
                            <div className="grid gap-4">
                                <div className="border-l-4 border-[#00c875] bg-white p-4">
                                    <p className="text-xs font-semibold tracking-wide text-[#00c875] uppercase">
                                        Authenticated
                                    </p>
                                    <p className="mt-1 text-lg font-semibold">
                                        {sample.code} is on the Instacertify
                                        record.
                                    </p>
                                    <p className="mt-1 text-sm text-[#5c6775]">
                                        Scanned by {sample.scanner}.
                                    </p>
                                </div>
                                <dl className="grid gap-3 sm:grid-cols-2">
                                    <Fact
                                        label="Customer"
                                        value={sample.customer}
                                    />
                                    <Fact
                                        label="Description"
                                        value={sample.description}
                                    />
                                    <Fact label="TRF" value={sample.trf} />
                                    <Fact label="Test" value={sample.test} />
                                    <Fact
                                        label="Standard"
                                        value={sample.standard}
                                    />
                                    <Fact
                                        label="Laboratory"
                                        value={sample.lab}
                                    />
                                    <Fact
                                        label="Status"
                                        value={sample.status}
                                    />
                                    <Fact
                                        label="Condition"
                                        value={sample.condition}
                                    />
                                </dl>
                                <div>
                                    <h3 className="text-sm font-semibold">
                                        Who scanned this sample
                                    </h3>
                                    <ul className="mt-2 grid gap-2">
                                        {sample.scans.map((scan) => (
                                            <li
                                                key={scan.id}
                                                className="text-sm"
                                            >
                                                <span className="font-semibold">
                                                    {scan.name}
                                                </span>
                                                <span className="text-[#5c6775]">
                                                    {' '}
                                                    · {scan.at}
                                                    {scan.note
                                                        ? ` · ${scan.note}`
                                                        : ''}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        ) : null}
                        {choices.length > 0 ? (
                            <ul className="grid gap-2">
                                {choices.map((choice) => (
                                    <li key={choice.code}>
                                        <Link
                                            href={`/scan/${choice.code}`}
                                            className="font-semibold text-[#0c2340] hover:underline"
                                        >
                                            {choice.code}
                                        </Link>
                                        <span className="text-sm text-[#5c6775]">
                                            {' '}
                                            · {choice.customer} ·{' '}
                                            {choice.description}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        ) : null}
                        {missing ? (
                            <p className="text-sm">
                                {missing} is not an Instacertify sample. The
                                mark is not authentic.
                            </p>
                        ) : null}
                        {!sample && choices.length === 0 && !missing ? (
                            <p className="text-sm text-[#5c6775]">
                                Scan a label, or search the sample number from
                                the desk. Anyone signed in can look it up.
                            </p>
                        ) : null}
                    </Panel>
                </div>
            </Page>
        </>
    );
}

function Fact({ label, value }: { label: string; value: string | null }) {
    return (
        <div>
            <dt className="text-xs text-[#5c6775]">{label}</dt>
            <dd className="text-sm font-semibold">{value || '—'}</dd>
        </div>
    );
}
