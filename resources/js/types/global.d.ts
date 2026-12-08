import type { Auth } from '@/types/auth';
import type { Abilities, Catalog, Firm } from '@/types/crm';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            auth: Auth;
            sidebarOpen: boolean;
            abilities: Abilities;
            firm: Firm;
            catalog: Catalog;
            exchange: {
                week_start: string;
                week_label: string;
                rates: Record<string, number>;
                missing: string[];
                currencies: Record<string, { label: string; symbol: string }>;
            };
            [key: string]: unknown;
        };
    }
}
