export type Ability = { view: boolean; write: boolean };

export type Abilities = Record<string, Ability>;

export type Firm = {
    legal_name: string;
    brand: string;
    tagline: string;
    address: string[];
    phone: string;
    email: string;
    website: string;
    gstin: string;
    cin: string;
    pan: string;
    bank: { name: string; account: string; ifsc: string };
    signatory: string;
    signatory_title: string;
    state?: string;
    state_code?: string;
    sac?: string;
    sac_description?: string;
    tax_rate: number;
    terms: string;
};

export type Catalog = {
    lead_stages: Record<string, string>;
    lead_sources: Record<string, string>;
    customer_statuses: Record<string, string>;
    project_statuses: Record<string, string>;
    task_statuses: Record<string, string>;
    priorities: Record<string, string>;
    health: Record<string, string>;
    test_statuses: Record<string, string>;
    sample_conditions: Record<string, string>;
    sample_statuses: Record<string, string>;
    document_statuses: Record<string, string>;
    quote_statuses: Record<string, string>;
    invoice_statuses: Record<string, string>;
    payment_methods: Record<string, string>;
    cert_schemes: Record<
        string,
        { label: string; stages: Record<string, string> }
    >;
    service_documents: Record<string, Record<string, string[]>>;
    knowledge_categories: string[];
    roles: Record<string, string>;
    seo_statuses: Record<string, string>;
};

export type Person = {
    id: number;
    name: string;
    email?: string;
    role?: string;
    title?: string | null;
    accent?: string;
    capacity_hours?: number;
};
