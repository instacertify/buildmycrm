import { Head, Link } from '@inertiajs/react';
import { Page, Panel } from '@/components/meridian/ui';

type Article = {
    id: number;
    title: string;
    category: string;
    summary: string;
    body: string;
    author?: { name: string; title?: string | null } | null;
};
type Related = { id: number; title: string; slug: string; summary: string };

export default function KnowledgeShow({
    article,
    related,
}: {
    article: Article;
    related: Related[];
}) {
    return (
        <>
            <Head title={article.title} />
            <Page
                eyebrow={article.category}
                title={article.title}
                description={article.summary}
            >
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
                    <article className="max-w-3xl">
                        {article.body.split('\n').map((line, index) => {
                            if (line.startsWith('# ')) {
                                return (
                                    <h2
                                        key={index}
                                        className="mt-6 font-serif text-2xl"
                                    >
                                        {line.slice(2)}
                                    </h2>
                                );
                            }
                            if (line.startsWith('## ')) {
                                return (
                                    <h3
                                        key={index}
                                        className="mt-4 text-lg font-semibold"
                                    >
                                        {line.slice(3)}
                                    </h3>
                                );
                            }
                            if (line.startsWith('- ')) {
                                return (
                                    <p
                                        key={index}
                                        className="border-l-2 border-[#225175]/40 py-1 pl-3 text-sm"
                                    >
                                        {line.slice(2)}
                                    </p>
                                );
                            }
                            if (line.trim() === '') {
                                return <div key={index} className="h-3" />;
                            }
                            return (
                                <p key={index} className="text-sm leading-6">
                                    {line}
                                </p>
                            );
                        })}
                        <p className="mt-8 text-xs text-muted-foreground">
                            {article.author?.name}
                            {article.author?.title
                                ? ` · ${article.author.title}`
                                : ''}
                        </p>
                    </article>
                    <Panel className="h-fit p-4">
                        <p className="text-sm font-medium">
                            In {article.category}
                        </p>
                        <div className="mt-3 space-y-3">
                            {related.map((item) => (
                                <Link
                                    key={item.id}
                                    href={`/knowledge/${item.slug}`}
                                    className="block text-sm"
                                >
                                    <span className="font-medium">
                                        {item.title}
                                    </span>
                                    <span className="block text-xs text-muted-foreground">
                                        {item.summary}
                                    </span>
                                </Link>
                            ))}
                            <Link
                                href="/knowledge"
                                className="text-xs text-muted-foreground"
                            >
                                All pages
                            </Link>
                        </div>
                    </Panel>
                </div>
            </Page>
        </>
    );
}

KnowledgeShow.layout = {
    breadcrumbs: [
        { title: 'Knowledge', href: '/knowledge' },
        { title: 'Page', href: '/knowledge' },
    ],
};
