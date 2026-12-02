import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { Field, Page, Panel } from '@/components/meridian/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { controlClass, inr, useCan } from '@/lib/crm';

type CostLine = {
    particulars: string;
    description: string | null;
    qty: number;
    unit_price: number;
    destination: string | null;
};
type TestLine = {
    test_name: string | null;
    standard: string | null;
    description: string | null;
    laboratory: string | null;
    samples: number;
    unit_price: number;
    sample_requirement: string | null;
};
type Section = { key: string; body: string; fresh?: boolean };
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
    active: boolean;
    sections: Section[];
    cost_lines: CostLine[];
    test_lines: TestLine[];
};

const kinds = [
    ['consulting', 'Consulting'],
    ['testing', 'Testing'],
    ['renewal', 'Renewal'],
    ['other', 'Other'],
] as const;

function heading(key: string): string {
    return key.replaceAll('_', ' ');
}

const areaClass = `${controlClass} h-auto min-h-28 py-2`;

export default function LibraryShow({
    template,
    editing: startEditing,
}: {
    template: Template;
    editing: boolean;
}) {
    const can = useCan('finance');
    const [editing, setEditing] = useState(startEditing && can.write);
    const [form, setForm] = useState(template);

    const save = () => {
        router.patch(
            `/library/${template.id}`,
            {
                ...form,
                family: form.family || null,
                service_name: form.service_name || null,
                certification_type: form.certification_type || null,
                standard: form.standard || null,
                timeline: form.timeline || null,
                validity_days: form.validity_days,
            },
            { onSuccess: () => setEditing(false) },
        );
    };

    return (
        <>
            <Head title={template.name} />
            <Page
                eyebrow={`${template.kind} format`}
                title={editing ? 'Edit format' : template.name}
                description={
                    editing
                        ? 'Prices and wording here are what a new quotation picks up. Quotations already sent stay as they were.'
                        : [
                              template.family,
                              template.standard,
                              template.timeline,
                          ]
                              .filter((part): part is string => Boolean(part))
                              .join(' · ')
                }
                actions={
                    editing ? (
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setForm(template);
                                    setEditing(false);
                                }}
                            >
                                Cancel
                            </Button>
                            <Button type="button" onClick={save}>
                                Save format
                            </Button>
                        </>
                    ) : (
                        <>
                            {can.write ? (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                        setForm(template);
                                        setEditing(true);
                                    }}
                                >
                                    Edit format
                                </Button>
                            ) : null}
                            <Button asChild>
                                <Link
                                    href={`/finance/quotations/create?template=${template.id}`}
                                >
                                    Price this format
                                </Link>
                            </Button>
                        </>
                    )
                }
            >
                {editing ? (
                    <Editor form={form} setForm={setForm} />
                ) : (
                    <Reader template={template} />
                )}
            </Page>
        </>
    );
}

function Reader({ template }: { template: Template }) {
    return (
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
                                        {line.particulars || line.description}
                                        {line.destination ? (
                                            <span className="mt-0.5 block text-xs text-muted-foreground">
                                                {line.destination}
                                            </span>
                                        ) : null}
                                    </td>
                                    <td className="px-4 py-2 text-right font-mono tabular-nums">
                                        {line.qty} × {inr(line.unit_price)}
                                    </td>
                                </tr>
                            ))}
                            {template.cost_lines.length === 0 ? (
                                <tr>
                                    <td className="px-4 py-6 text-sm text-muted-foreground">
                                        This format has no cost lines yet.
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
                                {template.test_lines.map((line, index) => (
                                    <tr
                                        key={`${line.test_name}-${index}`}
                                        className="border-b last:border-0"
                                    >
                                        <td className="px-4 py-2">
                                            {line.test_name ?? line.standard}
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
                                            {inr(line.unit_price)}
                                        </td>
                                    </tr>
                                ))}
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
    );
}

function Editor({
    form,
    setForm,
}: {
    form: Template;
    setForm: (next: Template) => void;
}) {
    const set = (patch: Partial<Template>) => setForm({ ...form, ...patch });

    return (
        <div className="grid gap-4">
            <Panel className="grid gap-3 p-4 md:grid-cols-2">
                <Field label="Name">
                    <Input
                        value={form.name}
                        onChange={(event) => set({ name: event.target.value })}
                    />
                </Field>
                <Field label="Kind">
                    <select
                        className={controlClass}
                        value={form.kind}
                        onChange={(event) => set({ kind: event.target.value })}
                    >
                        {kinds.map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Family">
                    <Input
                        value={form.family ?? ''}
                        onChange={(event) =>
                            set({ family: event.target.value })
                        }
                    />
                </Field>
                <Field label="Service name">
                    <Input
                        value={form.service_name ?? ''}
                        onChange={(event) =>
                            set({ service_name: event.target.value })
                        }
                    />
                </Field>
                <Field label="Certification">
                    <Input
                        value={form.certification_type ?? ''}
                        onChange={(event) =>
                            set({ certification_type: event.target.value })
                        }
                    />
                </Field>
                <Field label="Standard">
                    <Input
                        value={form.standard ?? ''}
                        onChange={(event) =>
                            set({ standard: event.target.value })
                        }
                    />
                </Field>
                <Field label="Timeline">
                    <Input
                        value={form.timeline ?? ''}
                        onChange={(event) =>
                            set({ timeline: event.target.value })
                        }
                    />
                </Field>
                <Field label="Validity, days">
                    <Input
                        type="number"
                        min={0}
                        value={form.validity_days ?? ''}
                        onChange={(event) =>
                            set({
                                validity_days: event.target.value
                                    ? Number(event.target.value)
                                    : null,
                            })
                        }
                    />
                </Field>
                <label className="flex items-center gap-2 text-sm md:col-span-2">
                    <input
                        type="checkbox"
                        checked={form.active}
                        onChange={(event) =>
                            set({ active: event.target.checked })
                        }
                    />
                    Keep this format in the library
                </label>
            </Panel>

            <Panel className="grid gap-3 p-4">
                <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">Cost lines</p>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                            set({
                                cost_lines: [
                                    ...form.cost_lines,
                                    {
                                        particulars: '',
                                        description: null,
                                        qty: 1,
                                        unit_price: 0,
                                        destination: 'Payable to Instacertify',
                                    },
                                ],
                            })
                        }
                    >
                        Add a line
                    </Button>
                </div>
                {form.cost_lines.map((line, index) => (
                    <div
                        key={`cost-${index}`}
                        className="grid gap-2 border-t pt-3 md:grid-cols-[1.4fr_90px_140px_1fr_auto]"
                    >
                        <Input
                            value={line.particulars}
                            placeholder="Particulars"
                            onChange={(event) =>
                                replace(form, set, 'cost_lines', index, {
                                    particulars: event.target.value,
                                })
                            }
                        />
                        <Input
                            type="number"
                            min={0}
                            value={line.qty}
                            onChange={(event) =>
                                replace(form, set, 'cost_lines', index, {
                                    qty: Number(event.target.value),
                                })
                            }
                        />
                        <Input
                            type="number"
                            min={0}
                            value={line.unit_price}
                            onChange={(event) =>
                                replace(form, set, 'cost_lines', index, {
                                    unit_price: Number(event.target.value),
                                })
                            }
                        />
                        <Input
                            value={line.destination ?? ''}
                            placeholder="Payable to"
                            onChange={(event) =>
                                replace(form, set, 'cost_lines', index, {
                                    destination: event.target.value,
                                })
                            }
                        />
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                                set({
                                    cost_lines: form.cost_lines.filter(
                                        (_, item) => item !== index,
                                    ),
                                })
                            }
                        >
                            Remove
                        </Button>
                    </div>
                ))}
            </Panel>

            <Panel className="grid gap-3 p-4">
                <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">Tests</p>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                            set({
                                test_lines: [
                                    ...form.test_lines,
                                    {
                                        test_name: '',
                                        standard: '',
                                        description: '',
                                        laboratory: '',
                                        samples: 1,
                                        unit_price: 0,
                                        sample_requirement: '',
                                    },
                                ],
                            })
                        }
                    >
                        Add a test
                    </Button>
                </div>
                {form.test_lines.map((line, index) => (
                    <div
                        key={`test-${index}`}
                        className="grid gap-2 border-t pt-3"
                    >
                        <div className="grid gap-2 md:grid-cols-2">
                            <Input
                                value={line.test_name ?? ''}
                                placeholder="Test"
                                onChange={(event) =>
                                    replace(form, set, 'test_lines', index, {
                                        test_name: event.target.value,
                                    })
                                }
                            />
                            <Input
                                value={line.standard ?? ''}
                                placeholder="Standard"
                                onChange={(event) =>
                                    replace(form, set, 'test_lines', index, {
                                        standard: event.target.value,
                                    })
                                }
                            />
                            <Input
                                value={line.laboratory ?? ''}
                                placeholder="Laboratory"
                                onChange={(event) =>
                                    replace(form, set, 'test_lines', index, {
                                        laboratory: event.target.value,
                                    })
                                }
                            />
                            <div className="grid grid-cols-[90px_1fr_auto] gap-2">
                                <Input
                                    type="number"
                                    min={0}
                                    value={line.samples}
                                    onChange={(event) =>
                                        replace(
                                            form,
                                            set,
                                            'test_lines',
                                            index,
                                            {
                                                samples: Number(
                                                    event.target.value,
                                                ),
                                            },
                                        )
                                    }
                                />
                                <Input
                                    type="number"
                                    min={0}
                                    value={line.unit_price}
                                    onChange={(event) =>
                                        replace(
                                            form,
                                            set,
                                            'test_lines',
                                            index,
                                            {
                                                unit_price: Number(
                                                    event.target.value,
                                                ),
                                            },
                                        )
                                    }
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        set({
                                            test_lines: form.test_lines.filter(
                                                (_, item) => item !== index,
                                            ),
                                        })
                                    }
                                >
                                    Remove
                                </Button>
                            </div>
                        </div>
                        <textarea
                            className={areaClass}
                            value={line.sample_requirement ?? ''}
                            placeholder="What sample the laboratory needs"
                            onChange={(event) =>
                                replace(form, set, 'test_lines', index, {
                                    sample_requirement: event.target.value,
                                })
                            }
                        />
                    </div>
                ))}
            </Panel>

            <Panel className="grid gap-4 p-4">
                <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">Wording</p>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                            set({
                                sections: [
                                    ...form.sections,
                                    { key: '', body: '', fresh: true },
                                ],
                            })
                        }
                    >
                        Add a section
                    </Button>
                </div>
                {form.sections.map((section, index) => (
                    <div key={`section-${index}`} className="grid gap-2">
                        {section.fresh ? (
                            <Input
                                value={section.key}
                                placeholder="Section name"
                                onChange={(event) =>
                                    replace(form, set, 'sections', index, {
                                        key: event.target.value,
                                    })
                                }
                            />
                        ) : (
                            <p className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                                {heading(section.key)}
                            </p>
                        )}
                        <textarea
                            className={areaClass}
                            value={section.body}
                            onChange={(event) =>
                                replace(form, set, 'sections', index, {
                                    body: event.target.value,
                                })
                            }
                        />
                    </div>
                ))}
            </Panel>
        </div>
    );
}

function replace<K extends 'cost_lines' | 'test_lines' | 'sections'>(
    form: Template,
    set: (patch: Partial<Template>) => void,
    key: K,
    index: number,
    patch: Partial<Template[K][number]>,
) {
    set({
        [key]: form[key].map((line, item) =>
            item === index ? { ...line, ...patch } : line,
        ),
    } as Partial<Template>);
}

LibraryShow.layout = {
    breadcrumbs: [
        { title: 'Quote library', href: '/library' },
        { title: 'Format', href: '/library' },
    ],
};
