import { Head, Link, router, usePage } from '@inertiajs/react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
    BookOpen,
    Check,
    Copy,
    FolderPlus,
    Plus,
    Printer,
    Share2,
    Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { z } from 'zod';
import { StatusCell } from '@/components/meridian/board-ui';
import { Letterhead } from '@/components/meridian/letterhead';
import { fieldValue, SearchSelect } from '@/components/meridian/search-select';
import { Field, Page, Panel, StatusPill } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    controlClass,
    indianGst,
    inr,
    money,
    quoteTotals,
    useCan,
} from '@/lib/crm';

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
type QuoteItem = {
    description: string;
    destination?: string | null;
    category?: string | null;
    standard_id: number | null;
    lab_id: number | null;
    qty: string | number;
    unit_price: string | number;
    tat_days: number;
};
type Quote = {
    id: number;
    number: string;
    customer_id: number;
    project_id: number | null;
    quotation_template_id?: number | null;
    lead_id?: number | null;
    status: string;
    issue_date: string;
    valid_until: string;
    subject: string;
    service_name?: string | null;
    certification_type?: string | null;
    quoted_services?: { section: string; name: string }[] | null;
    timeline?: string | null;
    sections?: Record<string, string> | null;
    work_category_id: number | null;
    notes: string | null;
    terms: string | null;
    items: QuoteItem[];
    owner?: { name: string } | null;
    project?: { id: number; code: string; name: string } | null;
    lead?: { id: number; company: string; stage: string } | null;
    zoho_estimate_number?: string | null;
    decision_note?: string | null;
    currency?: string;
    exchange_rate?: string | number;
};

type LibraryTemplate = {
    id: number;
    name: string;
    kind: string;
    family: string | null;
    service_name: string | null;
    certification_type: string | null;
    standard: string | null;
    timeline: string | null;
    validity_days: number | null;
    subject: string;
    notes: string;
    sections: Record<string, string>;
    items: {
        description: string;
        destination?: string;
        category?: string;
        qty: number;
        unit_price: number;
        tat_days: number;
    }[];
};

type QuoteDefaults = {
    customer_id?: number | null;
    project_id?: number | null;
    lead_id?: number | null;
    subject?: string | null;
};

const DESTINATIONS = [
    'Payable to Instacertify',
    'Payable Directly to Government',
    'Payable to Laboratory',
] as const;

const QUOTE_FOR = [
    {
        key: 'testing',
        label: 'Testing',
        hint: 'Laboratory work and a report',
        groups: [
            {
                title: 'Safety',
                items: [
                    'Product safety',
                    'Toy safety',
                    'Appliance safety',
                    'IT equipment',
                ],
            },
            {
                title: 'Wireless and chemical',
                items: ['EMC and ESD', 'RoHS', 'RF test'],
            },
        ],
    },
    {
        key: 'consulting',
        label: 'Consulting',
        hint: 'Certification and filings',
        groups: [
            {
                title: 'BIS',
                items: ['BIS CRS', 'BIS ISI', 'BIS Registration'],
            },
            {
                title: 'Trade and wireless',
                items: ['WPC ETA', 'LMPC'],
            },
            {
                title: 'Environment',
                items: ['EPR Plastic', 'EPR E-waste'],
            },
        ],
    },
    {
        key: 'renewal',
        label: 'Renewal',
        hint: 'A granted file that comes due again',
        groups: [
            {
                title: 'Certificate',
                items: ['BIS renewal', 'WPC renewal', 'LMPC renewal'],
            },
            {
                title: 'Annual',
                items: ['EPR annual return', 'Surveillance'],
            },
        ],
    },
    {
        key: 'other',
        label: 'Something else',
        hint: 'Name the work',
        groups: [],
    },
] as const;

const PROPOSAL_SECTIONS: { key: string; label: string; hint: string }[] = [
    {
        key: 'about_service',
        label: 'About service',
        hint: 'Overview of the regulatory or testing service',
    },
    {
        key: 'scope_of_work',
        label: 'Scope of work',
        hint: 'Deliverables and boundaries of the engagement',
    },
    {
        key: 'process_steps',
        label: 'Process steps',
        hint: 'Step-by-step certification or testing stages',
    },
    {
        key: 'documents_required',
        label: 'Documents required',
        hint: 'Checklist of client documents needed to begin',
    },
    {
        key: 'deliverables',
        label: 'Deliverables',
        hint: 'Certificates, reports, or compliance sheets',
    },
    {
        key: 'payment_terms',
        label: 'Payment terms',
        hint: 'Advance, milestone, and balance structure',
    },
    {
        key: 'cancellation_policy',
        label: 'Cancellation policy',
        hint: 'Refund terms for lab and consultancy fees',
    },
    {
        key: 'confidentiality',
        label: 'Confidentiality',
        hint: 'Data handling and NDA clause',
    },
];

const line = z.object({
    description: z.string().min(2),
    destination: z.string().optional(),
    category: z.string().optional(),
    standard_id: z.string().optional(),
    lab_id: z.string().optional(),
    qty: z.coerce.number().positive(),
    unit_price: z.coerce.number().min(0),
    tat_days: z.coerce.number().min(0),
});

const schema = z.object({
    customer_id: z.coerce.number().int().positive(),
    project_id: z.string().optional(),
    quotation_template_id: z.string().optional(),
    lead_id: z.string().optional(),
    work_category_id: z.string().optional(),
    status: z.string().min(1),
    currency: z.string().min(3),
    issue_date: z.string().min(1),
    valid_until: z.string().min(1),
    subject: z.string().min(3),
    service_name: z.string().optional(),
    certification_type: z.string().optional(),
    services: z
        .array(
            z.object({
                section: z.enum(['testing', 'consulting', 'renewal', 'other']),
                name: z.string().min(1),
            }),
        )
        .optional(),
    timeline: z.string().optional(),
    notes: z.string().optional(),
    terms: z.string().optional(),
    items: z.array(line).min(1),
});

type FormValues = z.input<typeof schema>;
type QuoteValues = z.output<typeof schema>;

function addDays(isoDate: string, days: number): string {
    const base = new Date(`${isoDate}T00:00:00Z`);
    if (Number.isNaN(base.getTime())) return isoDate;
    base.setUTCDate(base.getUTCDate() + days);
    return base.toISOString().slice(0, 10);
}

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
    templates = [],
    defaults = {},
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
    templates?: LibraryTemplate[];
    defaults?: QuoteDefaults;
}) {
    const { catalog, firm, auth, exchange } = usePage().props;
    const can = useCan('finance');
    const canProjects = useCan('projects');
    const [tab, setTab] = useState<'details' | 'lines' | 'sections'>('details');
    const [formatKind, setFormatKind] = useState<string>('all');
    const [formatQuery, setFormatQuery] = useState('');
    const [categoryName, setCategoryName] = useState('');
    const [categoryRate, setCategoryRate] = useState('');
    const [copied, setCopied] = useState(false);
    const [otherService, setOtherService] = useState('');
    const [sections, setSections] = useState<Record<string, string>>(
        () => quotation?.sections ?? template?.sections ?? {},
    );

    const today = new Date().toISOString().slice(0, 10);
    const defaultValidDays = template?.validity_days ?? 30;
    const later = addDays(today, defaultValidDays);

    const form = useForm<FormValues, unknown, QuoteValues>({
        resolver: zodResolver(schema),
        defaultValues: quotation
            ? {
                  customer_id: quotation.customer_id,
                  project_id: quotation.project_id
                      ? String(quotation.project_id)
                      : '',
                  quotation_template_id: quotation.quotation_template_id
                      ? String(quotation.quotation_template_id)
                      : '',
                  lead_id: quotation.lead_id ? String(quotation.lead_id) : '',
                  work_category_id: quotation.work_category_id
                      ? String(quotation.work_category_id)
                      : '',
                  status: quotation.status,
                  currency: quotation.currency ?? 'INR',
                  issue_date: quotation.issue_date.slice(0, 10),
                  valid_until: quotation.valid_until.slice(0, 10),
                  subject: quotation.subject,
                  service_name: quotation.service_name ?? '',
                  certification_type: quotation.certification_type ?? '',
                  services: (quotation.quoted_services ?? []).flatMap(
                      (service) =>
                          service.section === 'testing' ||
                          service.section === 'consulting' ||
                          service.section === 'renewal' ||
                          service.section === 'other'
                              ? [
                                    {
                                        section: service.section,
                                        name: service.name,
                                    },
                                ]
                              : [],
                  ),
                  timeline: quotation.timeline ?? '',
                  notes: quotation.notes ?? '',
                  terms: quotation.terms ?? firm.terms,
                  items: quotation.items.map((item) => ({
                      description: item.description,
                      destination:
                          item.destination ?? 'Payable to Instacertify',
                      category: item.category ?? 'cost',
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
                  customer_id: defaults.customer_id ?? customers[0]?.id ?? 0,
                  project_id: defaults.project_id
                      ? String(defaults.project_id)
                      : '',
                  quotation_template_id: template ? String(template.id) : '',
                  lead_id: defaults.lead_id ? String(defaults.lead_id) : '',
                  work_category_id: '',
                  status: 'draft',
                  currency: 'INR',
                  issue_date: today,
                  valid_until: later,
                  subject:
                      template?.subject ??
                      defaults.subject ??
                      'Testing and certification services',
                  service_name: template?.service_name ?? template?.name ?? '',
                  certification_type: template?.certification_type ?? '',
                  services: [],
                  timeline: template?.timeline ?? '',
                  notes:
                      template?.notes ??
                      'Rates follow the partner-lab price book. Client prices include coordination.',
                  terms: firm.terms,
                  items: (template?.items?.length
                      ? template.items
                      : [
                            {
                                description: '',
                                destination: 'Payable to Instacertify',
                                category: 'cost',
                                qty: 1,
                                unit_price: 0,
                                tat_days: 0,
                            },
                        ]
                  ).map((item) => ({
                      description: item.description,
                      destination:
                          item.destination ?? 'Payable to Instacertify',
                      category: item.category ?? 'cost',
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
    const standards = useMemo(
        () =>
            Array.from(
                new Map(
                    offers.map((offer) => [offer.standard_id, offer]),
                ).values(),
            ),
        [offers],
    );

    const matchingTemplates = useMemo(() => {
        const needle = formatQuery.trim().toLowerCase();
        return templates.filter((item) => {
            const exact = needle !== '' && item.name.toLowerCase() === needle;

            if (exact) {
                return true;
            }

            if (formatKind !== 'all' && item.kind !== formatKind) return false;
            if (!needle) return true;
            return [item.name, item.family ?? '', item.standard ?? '']
                .join(' ')
                .toLowerCase()
                .includes(needle);
        });
    }, [templates, formatKind, formatQuery]);

    const formatOffer = useMemo(() => {
        const typed = formatQuery.trim();

        if (typed === '') {
            return '';
        }

        const taken = templates.some(
            (item) => item.name.toLowerCase() === typed.toLowerCase(),
        );

        return taken ? '' : typed.slice(0, 180);
    }, [formatQuery, templates]);

    function addFormat() {
        if (formatOffer === '') {
            return;
        }

        const kind = formatKind === 'all' ? 'consulting' : formatKind;

        router.post(
            '/library',
            { name: formatOffer, kind, for_quote: true },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: (visit) => {
                    const catalog = visit.props.templates;

                    if (!Array.isArray(catalog)) {
                        return;
                    }

                    const chosen = catalog.find(
                        (item): item is LibraryTemplate =>
                            typeof item === 'object' &&
                            item !== null &&
                            'name' in item &&
                            typeof item.name === 'string' &&
                            item.name.toLowerCase() ===
                                formatOffer.toLowerCase(),
                    );

                    if (chosen) {
                        applyFormat(chosen);
                    }

                    setFormatQuery('');
                },
            },
        );
    }

    function applyFormat(chosen: LibraryTemplate) {
        form.setValue('quotation_template_id', String(chosen.id));
        form.setValue('subject', chosen.subject);
        form.setValue('service_name', chosen.service_name ?? chosen.name);
        form.setValue('certification_type', chosen.certification_type ?? '');
        form.setValue('timeline', chosen.timeline ?? '');
        form.setValue('notes', chosen.notes);
        if (chosen.validity_days && chosen.validity_days > 0) {
            form.setValue(
                'valid_until',
                addDays(values.issue_date || today, chosen.validity_days),
            );
        }
        lines.replace(
            chosen.items.map((item) => ({
                description: item.description,
                destination: item.destination ?? 'Payable to Instacertify',
                category: item.category ?? 'cost',
                standard_id: '',
                lab_id: '',
                qty: item.qty,
                unit_price: item.unit_price,
                tat_days: item.tat_days,
            })),
        );
        setSections(chosen.sections ?? {});
    }

    const activeSectionCount = Object.values(sections).filter(
        (body) => body.trim() !== '',
    ).length;

    const totals = quoteTotals(
        (values.items ?? []).map((item) => ({
            qty: Number(item.qty) || 0,
            unit_price: Number(item.unit_price) || 0,
        })),
        Number(firm.tax_rate) || 18,
    );
    const gst = indianGst(
        totals.subtotal,
        customer?.state,
        customer?.gstin,
        firm.state_code,
        Number(firm.tax_rate) || 18,
    );
    const feeBreakdown = (values.items ?? []).reduce(
        (acc, item) => {
            const amount =
                (Number(item.qty) || 0) * (Number(item.unit_price) || 0);
            if (item.destination === 'Payable Directly to Government') {
                acc.govt += amount;
            } else if (item.destination === 'Payable to Laboratory') {
                acc.lab += amount;
            } else {
                acc.instacertify += amount;
            }
            return acc;
        },
        { instacertify: 0, govt: 0, lab: 0 },
    );

    const quoteCurrency = form.watch('currency') || 'INR';
    const weekRate =
        quoteCurrency === 'INR' ? 1 : exchange.rates[quoteCurrency];

    const chosenServices = values.services ?? [];

    function toggleService(
        section: 'testing' | 'consulting' | 'renewal' | 'other',
        name: string,
    ) {
        const current = form.getValues('services') ?? [];
        const exists = current.some(
            (service) => service.section === section && service.name === name,
        );
        const next = exists
            ? current.filter(
                  (service) =>
                      !(service.section === section && service.name === name),
              )
            : [...current, { section, name }];
        form.setValue('services', next);
        const labels = [
            ...new Set(
                next.map((service) => {
                    const match = QUOTE_FOR.find(
                        (item) => item.key === service.section,
                    );

                    return match?.label ?? 'Something else';
                }),
            ),
        ];
        form.setValue('service_name', labels.join(', '));
        const names = next.map((service) => service.name).join(', ');
        form.setValue('certification_type', names.slice(0, 80));
        if (!form.getValues('subject') || form.getValues('subject') === name) {
            form.setValue(
                'subject',
                next.length === 1 ? name : names.slice(0, 180),
            );
        }
    }

    function payload(data: QuoteValues) {
        return {
            ...data,
            project_id: data.project_id || null,
            quotation_template_id: data.quotation_template_id || null,
            lead_id: data.lead_id || null,
            work_category_id: data.work_category_id || null,
            service_name: data.service_name || null,
            certification_type: data.certification_type || null,
            services: data.services ?? [],
            timeline: data.timeline || null,
            sections,
            items: data.items.map((item) => ({
                ...item,
                destination: item.destination || 'Payable to Instacertify',
                category: item.category || 'cost',
                standard_id: item.standard_id || null,
                lab_id: item.lab_id || null,
            })),
        };
    }

    return (
        <>
            <Head title={quotation?.number ?? 'New quotation'} />
            <Page
                eyebrow="Quotation studio"
                title={quotation ? quotation.number : 'New quotation'}
                description={
                    template
                        ? `Pre-loaded from ${template.name}. Switch formats anytime, price lines, and preview the letterhead live.`
                        : 'Pick any of the 53 Instacertify service formats, price commercials and lab tests, and send the customer link.'
                }
                actions={
                    quotation ? (
                        <>
                            <StatusCell
                                value={quotation.status}
                                options={catalog.quote_statuses}
                                disabled={locked || !can.write}
                                onChange={(next) =>
                                    router.patch(
                                        `/finance/quotations/${quotation.id}/status`,
                                        { status: next },
                                    )
                                }
                            />
                            <Button asChild variant="outline" size="sm">
                                <a
                                    href={`/finance/quotations/${quotation.id}/pdf?inline=1`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="gap-1.5"
                                >
                                    <Printer className="size-4" />
                                    Print
                                </a>
                            </Button>
                            <Button asChild variant="outline" size="sm">
                                <a
                                    href={`/finance/quotations/${quotation.id}/pdf`}
                                >
                                    Download PDF
                                </a>
                            </Button>
                            {can.write && !locked ? (
                                <Button
                                    type="button"
                                    size="sm"
                                    className="gap-1.5"
                                    onClick={() =>
                                        router.post(
                                            `/finance/quotations/${quotation.id}/share`,
                                        )
                                    }
                                >
                                    <Share2 className="size-4" />
                                    Share with customer
                                </Button>
                            ) : null}
                            {canProjects.write ? (
                                quotation.project ? (
                                    <Button asChild variant="outline" size="sm">
                                        <Link
                                            href={`/projects/${quotation.project.id}`}
                                        >
                                            Open {quotation.project.code}
                                        </Link>
                                    </Button>
                                ) : (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="gap-1.5 text-[#225175]"
                                        onClick={() =>
                                            router.post(
                                                `/finance/quotations/${quotation.id}/project`,
                                            )
                                        }
                                    >
                                        <FolderPlus className="size-4" />
                                        Create project
                                    </Button>
                                )
                            ) : null}
                            {can.write ? (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        router.post(
                                            `/finance/quotations/${quotation.id}/file`,
                                        )
                                    }
                                >
                                    File in drive
                                </Button>
                            ) : null}
                            {can.write ? (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        router.post(
                                            `/finance/quotations/${quotation.id}/zoho`,
                                        )
                                    }
                                >
                                    {quotation.zoho_estimate_number
                                        ? `In Zoho ${quotation.zoho_estimate_number}`
                                        : 'Send to Zoho Books'}
                                </Button>
                            ) : null}
                            {can.write ? (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        router.post(
                                            `/finance/quotations/${quotation.id}/proforma`,
                                        )
                                    }
                                >
                                    Proforma in Zoho Books
                                </Button>
                            ) : null}
                            {can.write ? (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        router.post(
                                            `/finance/quotations/${quotation.id}/invoice`,
                                        )
                                    }
                                >
                                    Bill in Zoho Books
                                </Button>
                            ) : null}
                        </>
                    ) : null
                }
            >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    {customer ? (
                        <Link
                            href={`/customers/${customer.id}`}
                            className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 font-medium text-[#225175] shadow-xs ring-1 ring-border hover:bg-[#eef7fb]"
                        >
                            Customer: {customer.brand_name} →
                        </Link>
                    ) : null}
                    {quotation?.lead ? (
                        <Link
                            href={`/leads/${quotation.lead.id}`}
                            className="inline-flex items-center gap-1 rounded-full bg-[#fff4e2] px-3 py-1 font-medium text-[#a35c00] hover:underline"
                        >
                            Lead: {quotation.lead.company} →
                        </Link>
                    ) : null}
                    {quotation?.project ? (
                        <Link
                            href={`/projects/${quotation.project.id}`}
                            className="inline-flex items-center gap-1 rounded-full bg-[#eaf2ff] px-3 py-1 font-medium text-[#2563c9] hover:underline"
                        >
                            Project: {quotation.project.code} ·{' '}
                            {quotation.project.name} →
                        </Link>
                    ) : null}
                </div>

                {quotation?.status === 'revision' && quotation.decision_note ? (
                    <div className="rounded-xl border border-[#ffcb00] bg-[#fff8d6] px-4 py-3 text-sm text-[#8a6a00]">
                        The customer asked for a revision:{' '}
                        {quotation.decision_note}
                    </div>
                ) : null}
                {shareUrl ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#225175]/20 bg-white px-4 py-2.5 text-sm">
                        <p className="truncate text-[#225175]">
                            <span className="font-semibold">
                                Customer link:
                            </span>{' '}
                            {shareUrl}
                            <span className="mt-1 block text-xs text-muted-foreground">
                                They can accept this quotation or ask for a
                                revision. Copy the link and send it.
                            </span>
                        </p>
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="gap-1.5"
                                onClick={() => {
                                    navigator.clipboard
                                        ?.writeText(shareUrl)
                                        .catch(() => undefined);
                                    setCopied(true);
                                    window.setTimeout(
                                        () => setCopied(false),
                                        1800,
                                    );
                                }}
                            >
                                {copied ? (
                                    <>
                                        <Check className="size-3.5 text-[#00c875]" />
                                        Copied
                                    </>
                                ) : (
                                    <>
                                        <Copy className="size-3.5" />
                                        Copy link
                                    </>
                                )}
                            </Button>
                            <Button asChild size="sm" variant="outline">
                                <a
                                    href={shareUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    Preview customer view
                                </a>
                            </Button>
                        </div>
                    </div>
                ) : null}

                {locked ? (
                    <div className="rounded-xl border border-[#00c875]/40 bg-[#e3f9ef] px-4 py-2.5 text-sm font-medium text-[#007a47]">
                        This quotation is closed. The customer has accepted or
                        disapproved it, so the lines stay as shared.
                    </div>
                ) : null}

                {!locked && can.write ? (
                    <Panel className="space-y-3 border-l-4 border-l-[#ef6a24] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <Sparkles className="size-4 text-[#ef6a24]" />
                                <div>
                                    <p className="text-sm font-semibold">
                                        Instacertify Format Library
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Choose a service format to auto-fill
                                        commercials, govt fees, timeline and
                                        proposal sections.
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                                {(
                                    [
                                        'all',
                                        'consulting',
                                        'testing',
                                        'renewal',
                                        'other',
                                    ] as const
                                ).map((kind) => (
                                    <button
                                        key={kind}
                                        type="button"
                                        onClick={() => setFormatKind(kind)}
                                        className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize transition ${formatKind === kind ? 'bg-[#225175] text-white' : 'bg-[#eef7fb] text-[#225175] hover:bg-[#d5ebf5]'}`}
                                    >
                                        {kind}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-[220px_1fr]">
                            <Input
                                value={formatQuery}
                                onChange={(event) =>
                                    setFormatQuery(event.target.value)
                                }
                                placeholder="Search 53 formats (BIS, WPC, EPR, BEE...)"
                                aria-label="Search quotation formats"
                            />
                            <SearchSelect
                                placeholder={`Search ${matchingTemplates.length} formats`}
                                emptyLabel="Select a format"
                                value={String(
                                    values.quotation_template_id ?? '',
                                )}
                                options={[
                                    ...matchingTemplates.map((item) => ({
                                        value: String(item.id),
                                        label: item.name,
                                        hint: `${item.kind}${item.timeline ? ` · ${item.timeline}` : ''}`,
                                    })),
                                    ...(formatOffer
                                        ? [
                                              {
                                                  value: '__new_format__',
                                                  label: `Add “${formatOffer}” to the library`,
                                              },
                                          ]
                                        : []),
                                ]}
                                onChange={(next) => {
                                    if (next === '__new_format__') {
                                        addFormat();

                                        return;
                                    }

                                    const chosen = templates.find(
                                        (item) => String(item.id) === next,
                                    );
                                    if (chosen) {
                                        applyFormat(chosen);
                                    }
                                }}
                            />
                        </div>
                        {formatOffer ? (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-[#ef6a24] bg-white px-3 py-2">
                                <p className="text-sm">
                                    “{formatOffer}” is not in the library. It
                                    will be filed under{' '}
                                    {formatKind === 'all' ||
                                    formatKind === 'consulting'
                                        ? 'consulting'
                                        : formatKind === 'other'
                                          ? 'something else'
                                          : formatKind}
                                    .
                                </p>
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={addFormat}
                                >
                                    Add it to the library
                                </Button>
                            </div>
                        ) : null}
                    </Panel>
                ) : null}

                <form
                    className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_480px]"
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
                        <Panel className="space-y-4 p-4">
                            <div>
                                <p className="text-sm font-semibold">
                                    What is this quote for?
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    Pick every service this lead or customer
                                    needs. The same list is on the quotation
                                    they receive.
                                </p>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                                {QUOTE_FOR.map((section) => (
                                    <div
                                        key={section.key}
                                        className="rounded-xl border border-[#e6e8ec] bg-white p-3"
                                    >
                                        <p className="text-sm font-semibold">
                                            {section.label}
                                        </p>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            {section.hint}
                                        </p>
                                        <div className="mt-3 grid gap-3">
                                            {section.groups.map((group) => (
                                                <div key={group.title}>
                                                    <p className="text-[11px] font-semibold tracking-[0.12em] text-[#676879] uppercase">
                                                        {group.title}
                                                    </p>
                                                    <div className="mt-2 grid gap-2">
                                                        {group.items.map(
                                                            (item) => {
                                                                const selected =
                                                                    chosenServices.some(
                                                                        (
                                                                            service,
                                                                        ) =>
                                                                            service.section ===
                                                                                section.key &&
                                                                            service.name ===
                                                                                item,
                                                                    );

                                                                return (
                                                                    <button
                                                                        key={
                                                                            item
                                                                        }
                                                                        type="button"
                                                                        aria-pressed={
                                                                            selected
                                                                        }
                                                                        onClick={() =>
                                                                            toggleService(
                                                                                section.key,
                                                                                item,
                                                                            )
                                                                        }
                                                                        className={`rounded-lg border px-3 py-2 text-left text-sm ${selected ? 'border-[#0c2340] bg-[#f4f6f8] font-semibold' : 'border-[#e6e8ec]'}`}
                                                                    >
                                                                        {item}
                                                                    </button>
                                                                );
                                                            },
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                            {section.key === 'other' ? (
                                                <div className="grid gap-2">
                                                    <Input
                                                        value={otherService}
                                                        placeholder="Name the other service"
                                                        onChange={(event) =>
                                                            setOtherService(
                                                                event.target
                                                                    .value,
                                                            )
                                                        }
                                                    />
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        onClick={() => {
                                                            const name =
                                                                otherService.trim();
                                                            if (name === '') {
                                                                return;
                                                            }
                                                            toggleService(
                                                                'other',
                                                                name,
                                                            );
                                                            setOtherService('');
                                                        }}
                                                    >
                                                        Add service
                                                    </Button>
                                                </div>
                                            ) : null}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <p className="text-sm text-muted-foreground">
                                {chosenServices.length === 0
                                    ? 'No service selected yet.'
                                    : `${chosenServices.length} ${chosenServices.length === 1 ? 'service' : 'services'} on the shared quotation: ${chosenServices.map((service) => service.name).join(', ')}.`}
                            </p>
                        </Panel>
                        <div className="flex flex-wrap gap-2 rounded-xl border bg-white p-1.5">
                            {(
                                [
                                    ['details', '1. Client & Format'],
                                    [
                                        'lines',
                                        `2. Commercials & Tests (${lines.fields.length})`,
                                    ],
                                    [
                                        'sections',
                                        `3. Proposal Sections (${activeSectionCount})`,
                                    ],
                                ] as const
                            ).map(([key, label]) => (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => setTab(key)}
                                    className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition ${tab === key ? 'bg-[#225175] text-white shadow-xs' : 'text-[#225175] hover:bg-[#eef7fb]'}`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        {tab === 'details' ? (
                            <Panel className="space-y-4 p-4">
                                {director ? (
                                    <div
                                        className="grid gap-3 rounded-lg border border-dashed bg-[#f7fbfd] p-3 sm:grid-cols-[1fr_160px_auto]"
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
                                                setCategoryName(
                                                    event.target.value,
                                                )
                                            }
                                        />
                                        <Input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={categoryRate}
                                            placeholder="Admin price / hour"
                                            onChange={(event) =>
                                                setCategoryRate(
                                                    event.target.value,
                                                )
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
                                                        hourly_rate:
                                                            categoryRate,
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
                                            form.formState.errors.customer_id
                                                ?.message
                                        }
                                    >
                                        <SearchSelect
                                            searchUrl="/customers/lookup"
                                            placeholder="Search the customer record"
                                            value={fieldValue(
                                                values.customer_id,
                                            )}
                                            options={
                                                customer
                                                    ? [
                                                          {
                                                              value: String(
                                                                  customer.id,
                                                              ),
                                                              label: customer.brand_name,
                                                              hint: [
                                                                  customer.legal_name,
                                                                  customer.city,
                                                              ]
                                                                  .filter(
                                                                      Boolean,
                                                                  )
                                                                  .join(' · '),
                                                          },
                                                      ]
                                                    : []
                                            }
                                            onChange={(next) =>
                                                form.setValue(
                                                    'customer_id',
                                                    next,
                                                    { shouldValidate: true },
                                                )
                                            }
                                        />
                                    </Field>
                                    <Field label="Lead">
                                        <SearchSelect
                                            searchUrl="/leads/lookup"
                                            placeholder="Search a lead"
                                            emptyLabel="No lead"
                                            value={fieldValue(values.lead_id)}
                                            options={
                                                quotation?.lead
                                                    ? [
                                                          {
                                                              value: String(
                                                                  quotation.lead
                                                                      .id,
                                                              ),
                                                              label: quotation
                                                                  .lead.company,
                                                          },
                                                      ]
                                                    : []
                                            }
                                            onChange={(next) =>
                                                form.setValue('lead_id', next)
                                            }
                                        />
                                    </Field>
                                    <Field label="Project">
                                        <SearchSelect
                                            placeholder="Search this customer's projects"
                                            emptyLabel="None"
                                            value={String(
                                                values.project_id ?? '',
                                            )}
                                            options={projects
                                                .filter(
                                                    (project) =>
                                                        project.customer_id ===
                                                        Number(
                                                            values.customer_id,
                                                        ),
                                                )
                                                .map((project) => ({
                                                    value: String(project.id),
                                                    label: `${project.code} · ${project.name}`,
                                                }))}
                                            onChange={(next) =>
                                                form.setValue(
                                                    'project_id',
                                                    next,
                                                )
                                            }
                                        />
                                    </Field>
                                    <Field
                                        label="Subject"
                                        error={
                                            form.formState.errors.subject
                                                ?.message
                                        }
                                    >
                                        <Input {...form.register('subject')} />
                                    </Field>
                                    <Field label="Category of work">
                                        <SearchSelect
                                            placeholder="Search categories"
                                            emptyLabel="None"
                                            value={String(
                                                values.work_category_id ?? '',
                                            )}
                                            options={categories.map(
                                                (category) => ({
                                                    value: String(category.id),
                                                    label: category.name,
                                                }),
                                            )}
                                            onChange={(next) =>
                                                form.setValue(
                                                    'work_category_id',
                                                    next,
                                                )
                                            }
                                        />
                                    </Field>
                                    <Field label="Certification / Service type">
                                        <Input
                                            placeholder="e.g. BIS CRS, WPC ETA, EPR Plastic"
                                            {...form.register(
                                                'certification_type',
                                            )}
                                        />
                                    </Field>
                                    <Field label="Estimated timeline">
                                        <Input
                                            placeholder="e.g. 20–25 Working Days"
                                            {...form.register('timeline')}
                                        />
                                    </Field>
                                    <Field label="Currency">
                                        <SearchSelect
                                            placeholder="Search currencies"
                                            value={values.currency ?? 'INR'}
                                            options={Object.entries(
                                                exchange.currencies,
                                            ).map(([code, currency]) => ({
                                                value: code,
                                                label: `${code} · ${currency.label}`,
                                            }))}
                                            onChange={(next) =>
                                                form.setValue('currency', next)
                                            }
                                        />
                                    </Field>
                                    {quoteCurrency !== 'INR' ? (
                                        <p className="text-xs text-[#8a6a00] sm:col-span-2">
                                            {weekRate
                                                ? `This week's rate: 1 ${quoteCurrency} = ₹${Number(weekRate).toFixed(4)}. The customer sees ${quoteCurrency}. Invoices are converted to rupees.`
                                                : `The admin has not set this week's ${quoteCurrency} rate yet. Save the rate before this quotation can be stored.`}
                                        </p>
                                    ) : null}
                                    <Field label="Status">
                                        <SearchSelect
                                            placeholder="Search status"
                                            value={values.status ?? 'draft'}
                                            options={Object.entries(
                                                catalog.quote_statuses,
                                            ).map(([key, label]) => ({
                                                value: key,
                                                label,
                                            }))}
                                            onChange={(next) =>
                                                form.setValue('status', next)
                                            }
                                        />
                                    </Field>
                                    <div className="grid grid-cols-2 gap-2">
                                        <Field label="Issued">
                                            <Input
                                                type="date"
                                                {...form.register('issue_date')}
                                            />
                                        </Field>
                                        <Field label="Valid until">
                                            <Input
                                                type="date"
                                                {...form.register(
                                                    'valid_until',
                                                )}
                                            />
                                        </Field>
                                    </div>
                                </div>
                                <Field label="Scope note">
                                    <textarea
                                        className={`${controlClass} h-20 py-2`}
                                        {...form.register('notes')}
                                    />
                                </Field>
                                <div className="flex justify-end">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setTab('lines')}
                                    >
                                        Next: Commercials & Tests →
                                    </Button>
                                </div>
                            </Panel>
                        ) : null}

                        {tab === 'lines' ? (
                            <div className="space-y-3">
                                {lines.fields.map((field, index) => {
                                    const standardId = Number(
                                        values.items?.[index]?.standard_id,
                                    );
                                    const choices = offers.filter(
                                        (offer) =>
                                            offer.standard_id === standardId,
                                    );
                                    const destination =
                                        values.items?.[index]?.destination ??
                                        'Payable to Instacertify';
                                    const isGovt =
                                        destination ===
                                        'Payable Directly to Government';
                                    const isLab =
                                        destination === 'Payable to Laboratory';

                                    return (
                                        <Panel
                                            key={field.id}
                                            className="grid gap-2.5 border-l-4 p-3.5 sm:grid-cols-2 lg:grid-cols-6"
                                            style={{
                                                borderLeftColor: isGovt
                                                    ? '#fdab3d'
                                                    : isLab
                                                      ? '#a25ddc'
                                                      : '#225175',
                                            }}
                                        >
                                            <div className="sm:col-span-2 lg:col-span-3">
                                                <Field
                                                    label="Description / Particular"
                                                    error={
                                                        form.formState.errors
                                                            .items?.[index]
                                                            ?.description
                                                            ?.message
                                                    }
                                                >
                                                    <Input
                                                        {...form.register(
                                                            `items.${index}.description`,
                                                        )}
                                                    />
                                                </Field>
                                            </div>
                                            <div className="sm:col-span-2 lg:col-span-3">
                                                <Field label="Fee destination">
                                                    <SearchSelect
                                                        placeholder="Search destination"
                                                        value={
                                                            values.items?.[
                                                                index
                                                            ]?.destination ??
                                                            'Payable to Instacertify'
                                                        }
                                                        options={DESTINATIONS.map(
                                                            (dest) => ({
                                                                value: dest,
                                                                label: dest,
                                                            }),
                                                        )}
                                                        onChange={(next) =>
                                                            form.setValue(
                                                                `items.${index}.destination`,
                                                                next,
                                                            )
                                                        }
                                                    />
                                                </Field>
                                            </div>
                                            <div className="lg:col-span-2">
                                                <Field label="Standard (Price book)">
                                                    <SearchSelect
                                                        placeholder="Search standards"
                                                        emptyLabel="Custom / Consultancy"
                                                        value={String(
                                                            values.items?.[
                                                                index
                                                            ]?.standard_id ??
                                                                '',
                                                        )}
                                                        options={standards.map(
                                                            (offer) => ({
                                                                value: String(
                                                                    offer.standard_id,
                                                                ),
                                                                label:
                                                                    offer.standard_code ??
                                                                    'Standard',
                                                                hint:
                                                                    offer.standard_title ??
                                                                    '',
                                                            }),
                                                        )}
                                                        onChange={(next) => {
                                                            const offer =
                                                                offers.find(
                                                                    (item) =>
                                                                        item.standard_id ===
                                                                        Number(
                                                                            next,
                                                                        ),
                                                                );
                                                            form.setValue(
                                                                `items.${index}.standard_id`,
                                                                next,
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
                                                                form.setValue(
                                                                    `items.${index}.category`,
                                                                    'test',
                                                                );
                                                                form.setValue(
                                                                    `items.${index}.destination`,
                                                                    'Payable to Laboratory',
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
                                                    />
                                                </Field>
                                            </div>
                                            <div className="lg:col-span-2">
                                                <Field label="Laboratory">
                                                    <SearchSelect
                                                        placeholder="Search laboratories"
                                                        emptyLabel="No laboratory"
                                                        value={String(
                                                            values.items?.[
                                                                index
                                                            ]?.lab_id ?? '',
                                                        )}
                                                        options={choices.map(
                                                            (offer) => ({
                                                                value: String(
                                                                    offer.lab_id,
                                                                ),
                                                                label:
                                                                    offer.lab_name ??
                                                                    'Laboratory',
                                                                hint: inr(
                                                                    offer.price,
                                                                ),
                                                            }),
                                                        )}
                                                        onChange={(next) => {
                                                            const offer =
                                                                choices.find(
                                                                    (item) =>
                                                                        item.lab_id ===
                                                                        Number(
                                                                            next,
                                                                        ),
                                                                );
                                                            form.setValue(
                                                                `items.${index}.lab_id`,
                                                                next,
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
                                                    />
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
                                            <Field label="Rate (₹)">
                                                <Input
                                                    type="number"
                                                    {...form.register(
                                                        `items.${index}.unit_price`,
                                                    )}
                                                />
                                            </Field>
                                            <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2 lg:col-span-6">
                                                <span className="text-xs text-muted-foreground">
                                                    Line total:{' '}
                                                    <strong className="font-mono text-foreground">
                                                        {money(
                                                            (Number(
                                                                values.items?.[
                                                                    index
                                                                ]?.qty,
                                                            ) || 0) *
                                                                (Number(
                                                                    values
                                                                        .items?.[
                                                                        index
                                                                    ]
                                                                        ?.unit_price,
                                                                ) || 0),
                                                            quoteCurrency,
                                                        )}
                                                    </strong>
                                                </span>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    disabled={
                                                        lines.fields.length ===
                                                        1
                                                    }
                                                    onClick={() =>
                                                        lines.remove(index)
                                                    }
                                                >
                                                    Remove
                                                </Button>
                                            </div>
                                        </Panel>
                                    );
                                })}

                                <div className="flex flex-wrap gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="gap-1.5"
                                        onClick={() =>
                                            lines.append({
                                                description: '',
                                                destination:
                                                    'Payable to Instacertify',
                                                category: 'cost',
                                                standard_id: '',
                                                lab_id: '',
                                                qty: 1,
                                                unit_price: 0,
                                                tat_days: 0,
                                            })
                                        }
                                    >
                                        <Plus className="size-4" />
                                        Add commercial line
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="gap-1.5 border-[#a25ddc]/40 text-[#7b3db3]"
                                        onClick={() =>
                                            lines.append({
                                                description: '',
                                                destination:
                                                    'Payable to Laboratory',
                                                category: 'test',
                                                standard_id: '',
                                                lab_id: '',
                                                qty: 1,
                                                unit_price: 0,
                                                tat_days: 10,
                                            })
                                        }
                                    >
                                        <Plus className="size-4" />
                                        Add lab test line
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="gap-1.5 border-[#fdab3d]/50 text-[#a35c00]"
                                        onClick={() =>
                                            lines.append({
                                                description: 'Government fee',
                                                destination:
                                                    'Payable Directly to Government',
                                                category: 'cost',
                                                standard_id: '',
                                                lab_id: '',
                                                qty: 1,
                                                unit_price: 0,
                                                tat_days: 0,
                                            })
                                        }
                                    >
                                        <Plus className="size-4" />
                                        Add govt fee line
                                    </Button>
                                </div>

                                <Panel className="grid gap-3 bg-[#f7fbfd] p-4 sm:grid-cols-4">
                                    <div>
                                        <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                                            Instacertify fees
                                        </p>
                                        <p className="mt-1 font-mono text-sm font-semibold text-[#225175]">
                                            {money(
                                                feeBreakdown.instacertify,
                                                quoteCurrency,
                                            )}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                                            Lab / Govt fees
                                        </p>
                                        <p className="mt-1 font-mono text-sm font-semibold text-[#a35c00]">
                                            {money(
                                                feeBreakdown.govt +
                                                    feeBreakdown.lab,
                                                quoteCurrency,
                                            )}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                                            {gst.supply === 'inter'
                                                ? 'IGST 18%'
                                                : `CGST + ${gst.stateTax}`}
                                        </p>
                                        <p className="mt-1 font-mono text-sm font-semibold">
                                            {money(totals.tax, quoteCurrency)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                                            Grand total
                                        </p>
                                        <p className="mt-1 font-mono text-base font-bold text-[#007a47]">
                                            {money(totals.total, quoteCurrency)}
                                        </p>
                                    </div>
                                </Panel>
                            </div>
                        ) : null}

                        {tab === 'sections' ? (
                            <Panel className="space-y-4 p-4">
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <BookOpen className="size-4 text-[#225175]" />
                                    <span>
                                        Sections filled below appear directly on
                                        the letterhead, customer share link and
                                        PDF.
                                    </span>
                                </div>
                                {PROPOSAL_SECTIONS.map((sec) => (
                                    <Field key={sec.key} label={sec.label}>
                                        <textarea
                                            className={`${controlClass} h-24 py-2`}
                                            placeholder={sec.hint}
                                            value={sections[sec.key] ?? ''}
                                            onChange={(event) =>
                                                setSections((prev) => ({
                                                    ...prev,
                                                    [sec.key]:
                                                        event.target.value,
                                                }))
                                            }
                                        />
                                    </Field>
                                ))}
                                <Field label="Standard Terms & Conditions">
                                    <textarea
                                        className={`${controlClass} h-28 py-2`}
                                        {...form.register('terms')}
                                    />
                                </Field>
                            </Panel>
                        ) : null}

                        <div className="flex flex-wrap items-center justify-between gap-3">
                            {can.write ? (
                                <Button
                                    type="submit"
                                    disabled={locked || !can.write}
                                    className="px-6"
                                >
                                    {quotation
                                        ? 'Update quotation'
                                        : 'Save quotation'}
                                </Button>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    You can read this quotation. Finance can
                                    change it.
                                </p>
                            )}
                            <StatusPill
                                value={values.status}
                                label={
                                    catalog.quote_statuses[values.status] ??
                                    values.status
                                }
                            />
                        </div>
                    </fieldset>

                    <div className="min-w-0 xl:sticky xl:top-20">
                        <p className="mb-2 text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
                            Running letterhead preview
                        </p>
                        <Letterhead
                            number={quotation?.number}
                            issueDate={values.issue_date}
                            validUntil={values.valid_until}
                            subject={values.subject ?? ''}
                            certificationType={values.certification_type}
                            services={(values.services ?? []).map(
                                (service) => service.name,
                            )}
                            timeline={values.timeline}
                            sections={sections}
                            notes={values.notes}
                            terms={values.terms}
                            customer={customer ?? null}
                            preparedBy={
                                quotation?.owner?.name ?? auth.user?.name
                            }
                            currency={quoteCurrency}
                            exchangeRate={weekRate}
                            lines={(values.items ?? []).map((item) => {
                                const standard = offers.find(
                                    (offer) =>
                                        offer.standard_id ===
                                        Number(item.standard_id),
                                );
                                const lab = offers.find(
                                    (offer) =>
                                        offer.lab_id === Number(item.lab_id),
                                );
                                return {
                                    description: item.description,
                                    destination: item.destination,
                                    category: item.category,
                                    standard: standard?.standard_code,
                                    lab: lab?.lab_name,
                                    qty: Number(item.qty) || 0,
                                    unit_price: Number(item.unit_price) || 0,
                                    tat_days: Number(item.tat_days) || 0,
                                };
                            })}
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
        { title: 'Quotation studio', href: '/finance/quotations/create' },
    ],
};
