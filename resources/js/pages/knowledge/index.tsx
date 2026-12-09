import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { SearchSelect } from '@/components/meridian/search-select';
import { Field, Page, Panel } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { controlClass, useCan } from '@/lib/crm';

type Article = {
    id: number;
    title: string;
    slug: string;
    category: string;
    summary: string;
    pinned: boolean;
    author?: { name: string } | null;
};

const schema = z.object({
    title: z.string().min(3),
    category: z.string().min(1),
    summary: z.string().min(8),
    body: z.string().min(20),
});

export default function KnowledgeIndex({ articles }: { articles: Article[] }) {
    const { catalog } = usePage().props;
    const can = useCan('knowledge');
    const [category, setCategory] = useState('All');
    const [open, setOpen] = useState(false);
    const form = useForm<z.infer<typeof schema>>({
        resolver: zodResolver(schema),
        defaultValues: {
            title: '',
            category: catalog.knowledge_categories[0] ?? 'SOP',
            summary: '',
            body: '',
        },
    });
    const visible = articles.filter(
        (article) => category === 'All' || article.category === category,
    );

    return (
        <>
            <Head title="Knowledge" />
            <Page
                eyebrow="Company"
                title="Knowledge base"
                description="The SOPs, technical notes and templates the desk actually uses."
                actions={
                    can.write ? (
                        <Button type="button" onClick={() => setOpen(true)}>
                            New page
                        </Button>
                    ) : null
                }
            >
                <div className="flex flex-wrap gap-2">
                    {['All', ...catalog.knowledge_categories].map((item) => (
                        <Button
                            key={item}
                            type="button"
                            size="sm"
                            variant={category === item ? 'default' : 'outline'}
                            onClick={() => setCategory(item)}
                        >
                            {item}
                        </Button>
                    ))}
                </div>
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {visible.map((article) => (
                        <Link
                            key={article.id}
                            href={`/knowledge/${article.slug}`}
                        >
                            <Panel className="h-full p-4 transition hover:-translate-y-0.5">
                                <p className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                                    {article.category}
                                    {article.pinned ? ' · Pinned' : ''}
                                </p>
                                <p className="mt-2 font-serif text-xl">
                                    {article.title}
                                </p>
                                <p className="mt-2 text-sm text-muted-foreground">
                                    {article.summary}
                                </p>
                            </Panel>
                        </Link>
                    ))}
                </div>
            </Page>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle>New page</DialogTitle>
                    </DialogHeader>
                    <form
                        className="grid gap-3"
                        onSubmit={form.handleSubmit((values) =>
                            router.post('/knowledge', values),
                        )}
                    >
                        <Field
                            label="Title"
                            error={form.formState.errors.title?.message}
                        >
                            <Input {...form.register('title')} />
                        </Field>
                        <Field label="Category">
                            <SearchSelect
                                placeholder="Search categories"
                                value={form.watch('category')}
                                options={catalog.knowledge_categories.map(
                                    (item) => ({
                                        value: item,
                                        label: item,
                                    }),
                                )}
                                onChange={(next) =>
                                    form.setValue('category', next)
                                }
                            />
                        </Field>
                        <Field
                            label="Summary"
                            error={form.formState.errors.summary?.message}
                        >
                            <Input {...form.register('summary')} />
                        </Field>
                        <Field
                            label="Body"
                            error={form.formState.errors.body?.message}
                        >
                            <textarea
                                className={`${controlClass} h-40 py-2`}
                                {...form.register('body')}
                            />
                        </Field>
                        <Button type="submit">Publish</Button>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

KnowledgeIndex.layout = {
    breadcrumbs: [{ title: 'Knowledge', href: '/knowledge' }],
};
