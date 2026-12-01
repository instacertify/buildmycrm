import { Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Page, Panel } from '@/components/meridian/ui';
import { inr } from '@/lib/crm';

type Line = {
    particulars?: string | null;
    test_name?: string | null;
    standard?: string | null;
    description?: string | null;
    qty?: number | null;
    samples?: number | null;
    unit_price?: number | null;
    destination?: string | null;
    laboratory?: string | null;
};

type Template = {
    id: number;
    name: string;
    kind: string;
    family: string | null;
    service_name: string | null;
    certification_type: string | null;
    standard: string | null;
    timeline: string | null;
    validity_days: number | null;
    sections: { key: string; body: string }[];
    cost_lines: Line[];
    test_lines: Line[];
};

function heading(key: string): string {
    return key.replaceAll('_', ' ');
}

export default function LibraryShow({ template }: { template: Template }) {
    return (
        <>
            <Head title={template.name} />
            <Page
                eyebrow={`${template.kind} format`}
                title={template.name}
                description={[
                    template.family,
                    template.standard,
                    template.timeline,
                ]
                    .filter((part): part is string => Boolean(part))
                    .join(' · ')}
                actions={
                    <Button asChild>
                        <Link
                            href={`/finance/quotations/create?template=${template.id}`}
                        >
                            Price this format
                        </Link>
                    </Button>
                }
            >
                <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
                    <div className="grid gap-4">
                        <Panel className="overflow-hidden">
                            <div className="border-b px-4 py-3 text-sm font-medium">
                                Commercials
                            </div>
                            <table className="w-full text-sm">
                                <tbody>
                                    {template.cost_lines.map((line, index) => (
                                        <tr
                                            key={`${line.particulars}-${index}`}
                                            className="border-b last:border-0"
                                        >
                                            <td className="px-4 py-2">
                                                {line.particulars ??
                                                    line.description}
                                                {line.destination ? (
                                                    <span className="mt-0.5 block text-xs text-muted-foreground">
                                                        {line.destination}
                                                    </span>
                                                ) : null}
                                            </td>
                                            <td className="px-4 py-2 text-right font-mono tabular-nums">
                                                {line.qty ?? 1} ×{' '}
                                                {inr(line.unit_price ?? 0)}
                                            </td>
                                        </tr>
                                    ))}
                                    {template.cost_lines.length === 0 ? (
                                        <tr>
                                            <td className="px-4 py-6 text-sm text-muted-foreground">
                                                This format has no cost lines
                                                yet.
                                            </td>
                                        </tr>
                                    ) : null}
                                </tbody>
                            </table>
                        </Panel>
                        {template.test_lines.length > 0 ? (
                            <Panel className="overflow-hidden">
                                <div className="border-b px-4 py-3 text-sm font-medium">
                                    Tests in this format
                                </div>
                                <table className="w-full text-sm">
                                    <tbody>
                                        {template.test_lines.map(
                                            (line, index) => (
                                                <tr
                                                    key={`${line.test_name}-${index}`}
                                                    className="border-b last:border-0"
                                                >
                                                    <td className="px-4 py-2">
                                                        {line.test_name ??
                                                            line.standard}
                                                        <span className="mt-0.5 block text-xs text-muted-foreground">
                                                            {[
                                                                line.laboratory,
                                                                line.standard,
                                                            ]
                                                                .filter(Boolean)
                                                                .join(' · ')}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2 text-right font-mono tabular-nums">
                                                        {inr(
                                                            line.unit_price ??
                                                                0,
                                                        )}
                                                    </td>
                                                </tr>
                                            ),
                                        )}
                                    </tbody>
                                </table>
                            </Panel>
                        ) : null}
                    </div>
                    <div className="grid gap-3">
                        {template.sections.map((section) => (
                            <Panel key={section.key} className="p-4">
                                <p className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                                    {heading(section.key)}
                                </p>
                                <p className="mt-2 text-sm leading-6 whitespace-pre-wrap">
                                    {section.body}
                                </p>
                            </Panel>
                        ))}
                    </div>
                </div>
            </Page>
        </>
    );
}

LibraryShow.layout = {
    breadcrumbs: [
        { title: 'Quote library', href: '/library' },
        { title: 'Format', href: '/library' },
    ],
};
