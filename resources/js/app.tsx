import { createInertiaApp } from '@inertiajs/react';
import { DeskMotion } from '@/components/desk-motion';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
            case name === 'quotations/public':
            case name === 'testing/public':
            case name === 'documents/public':
                return null;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    defaults: {
        visitOptions: (href, options) => {
            const method = options.method ?? 'get';

            if (
                typeof window === 'undefined' ||
                options.prefetch ||
                options.preserveState ||
                method !== 'get' ||
                window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ) {
                return {};
            }

            const next = new URL(href, window.location.href);

            if (
                next.pathname === window.location.pathname &&
                next.search === window.location.search
            ) {
                return {};
            }

            return { viewTransition: true };
        },
    },
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                <DeskMotion />
                {app}
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#ef6a24',
        delay: 80,
    },
});

// This will set light / dark mode on load...
initializeTheme();
