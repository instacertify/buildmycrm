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
            [key: string]: unknown;
        };
    }
}
