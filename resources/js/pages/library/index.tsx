import { Head, Link } from '@inertiajs/react';
import { Page, Panel } from '@/components/meridian/ui';

type Template = {
    id: number;
    name: string;
    kind: string;
    family: string | null;
    standard: string | null;
    timeline: string | null;
    cost_count: number;
    test_count: number;
};

const kinds = ['consulting', 'testing', 'renewal', 'other'];

export default function LibraryIndex({ templates }: { templates: Template[] }) {
    const groups = kinds
        .map((kind) => ({
            kind,
            items: templates.filter((template) => template.kind === kind),
        }))
        .filter((group) => group.items.length > 0);

    return (
        <>
            <Head title="Quotation library" />
            <Page
                eyebrow="Finance"
                title="Quotation library"
                description={`${templates.length} formats brought across from the Instacertify desk. Open one to price it on the letterhead.`}
            >
                {groups.map((group) => (
                    <section key={group.kind} className="grid gap-3">
                        <h2 className="text-sm font-medium capitalize">
                            {group.kind} · {group.items.length}
                        </h2>
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                            {group.items.map((template) => (
                                <Link
                                    key={template.id}
                                    href={`/library/${template.id}`}
                                    className="block"
                                >
                                    <Panel className="h-full p-4 transition-colors hover:bg-muted/40">
                                        <p className="text-sm font-medium">
                                            {template.name}
                                        </p>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            {[
                                                template.family,
                                                template.standard,
                                            ]
                                                .filter(
                                                    (part): part is string =>
                                                        Boolean(part),
                                                )
                                                .join(' · ') || template.kind}
                                        </p>
                                        <p className="mt-3 font-mono text-[11px] text-muted-foreground">
                                            {template.cost_count} cost lines ·{' '}
                                            {template.test_count} tests
                                            {template.timeline
                                                ? ` · ${template.timeline}`
                                                : ''}
                                        </p>
                                    </Panel>
                                </Link>
                            ))}
                        </div>
                    </section>
                ))}
            </Page>
        </>
    );
}

LibraryIndex.layout = {
    breadcrumbs: [{ title: 'Quote library', href: '/library' }],
};
