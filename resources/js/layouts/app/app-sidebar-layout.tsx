import { AppContent } from '@/components/app-content';
import { ExchangePrompt } from '@/components/meridian/exchange-rates';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import type { AppLayoutProps } from '@/types';

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
}: AppLayoutProps) {
    return (
        <AppShell variant="sidebar">
            <a
                href="#desk-main"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-[#225175] focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
            >
                Skip to content
            </a>
            <AppSidebar />
            <AppContent
                id="desk-main"
                variant="sidebar"
                className="min-w-0 overflow-x-clip"
            >
                <AppSidebarHeader breadcrumbs={breadcrumbs} />
                <ExchangePrompt />
                <div className="desk-page min-w-0">{children}</div>
            </AppContent>
        </AppShell>
    );
}
