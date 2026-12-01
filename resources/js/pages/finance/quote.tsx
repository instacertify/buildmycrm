import { Head, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Letterhead } from '@/components/meridian/letterhead';
import { Field, Page } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { controlClass, inr, useCan } from '@/lib/crm';

type Offer = {
    id: number;
    standard_id: number;
    lab_id: number;
    lab_name: string | null;
    standard_code: string | null;
    standard_title: string | null;
    price: number;
    tat_days: number;
};
type Customer = {
    id: number;
    brand_name: string;
    legal_name: string;
    gstin: string | null;
    address_line: string | null;
    city: string | null;
    state: string | null;
    pin: string | null;
};
type QuoteItem = {
    description: string;
    standard_id: number | null;
    lab_id: number | null;
    qty: string;
    unit_price: string;
    tat_days: number;
    standard?: { code: string } | null;
    lab?: { name: string } | null;
};
type Quote = {
    id: number;
    number: string;
    customer_id: number;
    project_id: number | null;
    status: string;
    issue_date: string;
    valid_until: string;
    subject: string;
    work_category_id: number | null;
    notes: string | null;
    terms: string | null;
    items: QuoteItem[];
    owner?: { name: string } | null;
};

const line = z.object({
    description: z.string().min(2),
    standard_id: z.string().optional(),
    lab_id: z.string().optional(),
    qty: z.coerce.number().positive(),
    unit_price: z.coerce.number().min(0),
    tat_days: z.coerce.number().min(0),
});

const schema = z.object({
    customer_id: z.coerce.number().int().positive(),
    project_id: z.string().optional(),
    work_category_id: z.string().optional(),
    status: z.string().min(1),
    issue_date: z.string().min(1),
    valid_until: z.string().min(1),
    subject: z.string().min(3),
    notes: z.string().optional(),
    terms: z.string().optional(),
    items: z.array(line).min(1),
});

type FormValues = z.input<typeof schema>;
type QuoteValues = z.output<typeof schema>;
type LibraryTemplate = {
    id: number;
    name: string;
    subject: string;
    notes: string;
    items: {
        description: string;
        qty: number;
        unit_price: number;
        tat_days: number;
    }[];
};

export default function QuotePage({
    quotation,
    customers,
    projects,
    offers,
    categories,
    director,
    shareUrl = null,
    locked = false,
    template = null,
}: {
    quotation: Quote | null;
    customers: Customer[];
    projects: { id: number; code: string; name: string; customer_id: number }[];
    offers: Offer[];
    categories: { id: number; name: string }[];
    director: boolean;
    shareUrl?: string | null;
    locked?: boolean;
    template?: LibraryTemplate | null;
}) {
    const { catalog, firm, auth } = usePage().props;
    const can = useCan('finance');
    const today = new Date().toISOString().slice(0, 10);
    const later = new Date(Date.now() + 30 * 86400000)
        .toISOString()
        .slice(0, 10);
    const [categoryName, setCategoryName] = useState('');
    const [categoryRate, setCategoryRate] = useState('');
    const form = useForm<FormValues, unknown, QuoteValues>({
        resolver: zodResolver(schema),
        defaultValues: quotation
            ? {
                  customer_id: quotation.customer_id,
                  project_id: quotation.project_id
                      ? String(quotation.project_id)
                      : '',
                  work_category_id: quotation.work_category_id
                      ? String(quotation.work_category_id)
                      : '',
                  status: quotation.status,
                  issue_date: quotation.issue_date.slice(0, 10),
                  valid_until: quotation.valid_until.slice(0, 10),
                  subject: quotation.subject,
                  notes: quotation.notes ?? '',
                  terms: quotation.terms ?? firm.terms,
                  items: quotation.items.map((item) => ({
                      description: item.description,
                      standard_id: item.standard_id
                          ? String(item.standard_id)
                          : '',
                      lab_id: item.lab_id ? String(item.lab_id) : '',
                      qty: Number(item.qty),
                      unit_price: Number(item.unit_price),
                      tat_days: item.tat_days,
                  })),
              }
            : {
                  customer_id: customers[0]?.id ?? 0,
                  project_id: '',
                  work_category_id: '',
                  status: 'draft',
                  issue_date: today,
                  valid_until: later,
                  subject:
                      template?.subject ?? 'Testing and certification services',
                  notes:
                      template?.notes ??
                      'Rates follow the partner-lab price book. Client prices include coordination.',
                  terms: firm.terms,
                  items: (template?.items?.length
                      ? template.items
                      : [
                            {
                                description: '',
                                qty: 1,
                                unit_price: 0,
                                tat_days: 0,
                            },
                        ]
                  ).map((item) => ({
                      description: item.description,
                      standard_id: '',
                      lab_id: '',
                      qty: item.qty,
                      unit_price: item.unit_price,
                      tat_days: item.tat_days,
                  })),
              },
    });
    const lines = useFieldArray({ control: form.control, name: 'items' });
    const values = form.watch();
    const customer = customers.find(
        (item) => item.id === Number(values.customer_id),
    );
    const standards = Array.from(
        new Map(offers.map((offer) => [offer.standard_id, offer])).values(),
    );

    function payload(data: QuoteValues) {
        return {
            ...data,
            project_id: data.project_id || null,
            work_category_id: data.work_category_id || null,
            items: data.items.map((item) => ({
                ...item,
                standard_id: item.standard_id || null,
                lab_id: item.lab_id || null,
            })),
        };
    }

    return (
        <>
            <Head title={quotation?.number ?? 'New quotation'} />
            <Page
                eyebrow="Letterhead"
                title={quotation ? quotation.number : 'Running quotation'}
                description={
                    template
                        ? `Started from ${template.name}. The sheet on the right updates as you price each line.`
                        : 'The sheet on the right updates as you price each line. Save it, then download the PDF.'
                }
                actions={
                    quotation ? (
                        <>
                            <Button asChild variant="outline">
                                <a
                                    href={`/finance/quotations/${quotation.id}/pdf?inline=1`}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    Print
                                </a>
                            </Button>
                            <Button asChild variant="outline">
                                <a
                                    href={`/finance/quotations/${quotation.id}/pdf`}
                                >
                                    Download PDF
                                </a>
                            </Button>
                            {can.write && !locked ? (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        router.post(
                                            `/finance/quotations/${quotation.id}/share`,
                                        )
                                    }
                                >
                                    Share with customer
                                </Button>
                            ) : null}
                            {can.write ? (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        router.post(
                                            `/finance/quotations/${quotation.id}/file`,
                                        )
                                    }
                                >
                                    File in customer drive
                                </Button>
                            ) : null}
                            {can.write ? (
                                <Button
                                    type="button"
                                    onClick={() =>
                                        router.post(
                                            `/finance/quotations/${quotation.id}/invoice`,
                                        )
                                    }
                                >
                                    Raise invoice
                                </Button>
                            ) : null}
                        </>
                    ) : null
                }
            >
                {shareUrl ? (
                    <p className="rounded-md bg-white px-3 py-2 text-sm text-[#225175]">
                        Customer link: {shareUrl}
                    </p>
                ) : null}
                {locked ? (
                    <p className="rounded-md bg-white px-3 py-2 text-sm">
                        This quotation is closed. The customer has accepted or
                        disapproved it, so the lines stay as shared.
                    </p>
                ) : null}
                <form
                    className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_460px]"
                    onSubmit={form.handleSubmit((data) => {
                        if (locked) {
                            return;
                        }
                        const body = payload(data);
                        if (quotation) {
                            router.put(
                                `/finance/quotations/${quotation.id}`,
                                body,
                            );
                        } else {
                            router.post('/finance/quotations', body);
                        }
                    })}
                >
                    <fieldset
                        className="m-0 min-w-0 space-y-4 border-0 p-0"
                        disabled={locked}
                    >
                        {director ? (
                            <div
                                className="grid gap-3 rounded-md border bg-card p-3 sm:grid-cols-[1fr_160px_auto]"
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter') {
                                        event.preventDefault();
                                    }
                                }}
                            >
                                <Input
                                    value={categoryName}
                                    placeholder="New category of work"
                                    onChange={(event) =>
                                        setCategoryName(event.target.value)
                                    }
                                />
                                <Input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={categoryRate}
                                    placeholder="Admin price / hour"
                                    onChange={(event) =>
                                        setCategoryRate(event.target.value)
                                    }
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        router.post(
                                            '/work-categories',
                                            {
                                                name: categoryName,
                                                hourly_rate: categoryRate,
                                            },
                                            {
                                                preserveState: true,
                                                preserveScroll: true,
                                                onSuccess: () => {
                                                    setCategoryName('');
                                                    setCategoryRate('');
                                                },
                                            },
                                        )
                                    }
                                >
                                    Add category
                                </Button>
                            </div>
                        ) : null}
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field
                                label="Customer"
                                error={
                                    form.formState.errors.customer_id?.message
                                }
                            >
                                <select
                                    className={controlClass}
                                    {...form.register('customer_id')}
                                >
                                    {customers.map((item) => (
                                        <option key={item.id} value={item.id}>
                                            {item.brand_name}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field label="Project">
                                <select
                                    className={controlClass}
                                    {...form.register('project_id')}
                                >
                                    <option value="">None</option>
                                    {projects
                                        .filter(
                                            (project) =>
                                                project.customer_id ===
                                                Number(values.customer_id),
                                        )
                                        .map((project) => (
                                            <option
                                                key={project.id}
                                                value={project.id}
                                            >
                                                {project.code} · {project.name}
                                            </option>
                                        ))}
                                </select>
                            </Field>
                            <Field label="Category of work">
                                <select
                                    className={controlClass}
                                    {...form.register('work_category_id')}
                                >
                                    <option value="">None</option>
                                    {categories.map((category) => (
                                        <option
                                            key={category.id}
                                            value={category.id}
                                        >
                                            {category.name}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field
                                label="Subject"
                                error={form.formState.errors.subject?.message}
                            >
                                <Input {...form.register('subject')} />
                            </Field>
                            <Field label="Status">
                                <select
                                    className={controlClass}
                                    {...form.register('status')}
                                >
                                    {Object.entries(catalog.quote_statuses).map(
                                        ([key, label]) => (
                                            <option key={key} value={key}>
                                                {label}
                                            </option>
                                        ),
                                    )}
                                </select>
                            </Field>
                            <Field label="Issued">
                                <Input
                                    type="date"
                                    {...form.register('issue_date')}
                                />
                            </Field>
                            <Field label="Valid until">
                                <Input
                                    type="date"
                                    {...form.register('valid_until')}
                                />
                            </Field>
                        </div>
                        <Field label="Scope note">
                            <textarea
                                className={`${controlClass} h-16 py-2`}
                                {...form.register('notes')}
                            />
                        </Field>
                        <div className="space-y-3">
                            {lines.fields.map((field, index) => {
                                const standardId = Number(
                                    values.items?.[index]?.standard_id,
                                );
                                const choices = offers.filter(
                                    (offer) => offer.standard_id === standardId,
                                );
                                return (
                                    <div
                                        key={field.id}
                                        className="grid gap-2 rounded-xl border bg-card p-3 md:grid-cols-6"
                                    >
                                        <div className="md:col-span-2">
                                            <Field label="Standard">
                                                <select
                                                    className={controlClass}
                                                    {...form.register(
                                                        `items.${index}.standard_id`,
                                                    )}
                                                    onChange={(event) => {
                                                        const offer =
                                                            offers.find(
                                                                (item) =>
                                                                    item.standard_id ===
                                                                    Number(
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    ),
                                                            );
                                                        form.setValue(
                                                            `items.${index}.standard_id`,
                                                            event.target.value,
                                                        );
                                                        if (offer) {
                                                            form.setValue(
                                                                `items.${index}.lab_id`,
                                                                String(
                                                                    offer.lab_id,
                                                                ),
                                                            );
                                                            form.setValue(
                                                                `items.${index}.unit_price`,
                                                                offer.price,
                                                            );
                                                            form.setValue(
                                                                `items.${index}.tat_days`,
                                                                offer.tat_days,
                                                            );
                                                            if (
                                                                !form.getValues(
                                                                    `items.${index}.description`,
                                                                )
                                                            ) {
                                                                form.setValue(
                                                                    `items.${index}.description`,
                                                                    `${offer.standard_code} ${offer.standard_title}`,
                                                                );
                                                            }
                                                        }
                                                    }}
                                                >
                                                    <option value="">
                                                        Custom line
                                                    </option>
                                                    {standards.map((offer) => (
                                                        <option
                                                            key={
                                                                offer.standard_id
                                                            }
                                                            value={
                                                                offer.standard_id
                                                            }
                                                        >
                                                            {
                                                                offer.standard_code
                                                            }
                                                        </option>
                                                    ))}
                                                </select>
                                            </Field>
                                        </div>
                                        <div className="md:col-span-2">
                                            <Field label="Laboratory">
                                                <select
                                                    className={controlClass}
                                                    {...form.register(
                                                        `items.${index}.lab_id`,
                                                    )}
                                                    onChange={(event) => {
                                                        const offer =
                                                            choices.find(
                                                                (item) =>
                                                                    item.lab_id ===
                                                                    Number(
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    ),
                                                            );
                                                        form.setValue(
                                                            `items.${index}.lab_id`,
                                                            event.target.value,
                                                        );
                                                        if (offer) {
                                                            form.setValue(
                                                                `items.${index}.unit_price`,
                                                                offer.price,
                                                            );
                                                            form.setValue(
                                                                `items.${index}.tat_days`,
                                                                offer.tat_days,
                                                            );
                                                        }
                                                    }}
                                                >
                                                    <option value="">—</option>
                                                    {choices.map((offer) => (
                                                        <option
                                                            key={offer.id}
                                                            value={offer.lab_id}
                                                        >
                                                            {offer.lab_name} ·{' '}
                                                            {inr(offer.price)}
                                                        </option>
                                                    ))}
                                                </select>
                                            </Field>
                                        </div>
                                        <Field label="Qty">
                                            <Input
                                                type="number"
                                                step="0.01"
                                                {...form.register(
                                                    `items.${index}.qty`,
                                                )}
                                            />
                                        </Field>
                                        <Field label="Rate">
                                            <Input
                                                type="number"
                                                {...form.register(
                                                    `items.${index}.unit_price`,
                                                )}
                                            />
                                        </Field>
                                        <div className="md:col-span-5">
                                            <Field
                                                label="Description"
                                                error={
                                                    form.formState.errors
                                                        .items?.[index]
                                                        ?.description?.message
                                                }
                                            >
                                                <Input
                                                    {...form.register(
                                                        `items.${index}.description`,
                                                    )}
                                                />
                                            </Field>
                                        </div>
                                        <div className="flex items-end">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                onClick={() =>
                                                    lines.remove(index)
                                                }
                                            >
                                                Remove
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() =>
                                    lines.append({
                                        description: '',
                                        standard_id: '',
                                        lab_id: '',
                                        qty: 1,
                                        unit_price: 0,
                                        tat_days: 0,
                                    })
                                }
                            >
                                Add line
                            </Button>
                        </div>
                        <Field label="Terms">
                            <textarea
                                className={`${controlClass} h-28 py-2`}
                                {...form.register('terms')}
                            />
                        </Field>
                        {can.write ? (
                            <Button
                                type="submit"
                                disabled={locked || !can.write}
                            >
                                {quotation
                                    ? 'Update quotation'
                                    : 'Save quotation'}
                            </Button>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                You can read this quotation. Finance can change
                                it.
                            </p>
                        )}
                    </fieldset>
                    <div className="xl:sticky xl:top-4">
                        <p className="mb-2 text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
                            Running letterhead
                        </p>
                        <Letterhead
                            number={quotation?.number}
                            issueDate={values.issue_date}
                            validUntil={values.valid_until}
                            subject={values.subject ?? ''}
                            notes={values.notes}
                            terms={values.terms}
                            customer={customer}
                            preparedBy={
                                quotation?.owner?.name ?? auth.user?.name
                            }
                            lines={(values.items ?? []).map((item) => ({
                                description: item.description ?? '',
                                standard: offers.find(
                                    (offer) =>
                                        offer.standard_id ===
                                        Number(item.standard_id),
                                )?.standard_code,
                                lab: offers.find(
                                    (offer) =>
                                        offer.lab_id === Number(item.lab_id) &&
                                        offer.standard_id ===
                                            Number(item.standard_id),
                                )?.lab_name,
                                qty: Number(item.qty) || 0,
                                unit_price: Number(item.unit_price) || 0,
                                tat_days: Number(item.tat_days) || 0,
                            }))}
                        />
                    </div>
                </form>
            </Page>
        </>
    );
}

QuotePage.layout = {
    breadcrumbs: [
        { title: 'Quotations', href: '/quotations' },
        { title: 'Finance', href: '/finance' },
        { title: 'Quotation', href: '/finance' },
    ],
};
