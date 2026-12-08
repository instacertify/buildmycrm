import { Link, usePage } from '@inertiajs/react';
import {
    BadgeCheck,
    BookMarked,
    BookOpen,
    Building2,
    CalendarDays,
    FilePlus2,
    Files,
    FileText,
    FlaskConical,
    FolderKanban,
    LayoutDashboard,
    Library,
    Microscope,
    Package,
    Target,
    PenLine,
    Shield,
    Users,
    Wallet,
    Workflow,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import type { NavItem } from '@/types';

type Item = NavItem & { module: string; write?: boolean; admin?: boolean };

const groups: { label: string; items: Item[] }[] = [
    {
        label: 'Desk',
        items: [
            {
                title: 'Dashboard',
                href: '/dashboard',
                icon: LayoutDashboard,
                module: 'dashboard',
            },
            { title: 'Leads', href: '/leads', icon: Target, module: 'leads' },
            {
                title: 'Customers',
                href: '/customers',
                icon: Building2,
                module: 'customers',
            },
            {
                title: 'Document requests',
                href: '/documents',
                icon: Files,
                module: 'customers',
            },
            {
                title: 'Projects',
                href: '/projects',
                icon: FolderKanban,
                module: 'projects',
            },
        ],
    },
    {
        label: 'Laboratory',
        items: [
            {
                title: 'Testing',
                href: '/testing',
                icon: FlaskConical,
                module: 'testing',
            },
            {
                title: 'Samples',
                href: '/samples',
                icon: Package,
                module: 'testing',
            },
            {
                title: 'Lab library',
                href: '/labs',
                icon: Microscope,
                module: 'labs',
            },
            {
                title: 'Certifications',
                href: '/certifications',
                icon: BadgeCheck,
                module: 'certifications',
            },
        ],
    },
    {
        label: 'Company',
        items: [
            { title: 'Team', href: '/team', icon: Users, module: 'team' },
            {
                title: 'Operations',
                href: '/operations',
                icon: Workflow,
                module: 'operations',
            },
            {
                title: 'SEO',
                href: '/seo',
                icon: PenLine,
                module: 'seo',
            },
            {
                title: 'Calendar',
                href: '/calendar',
                icon: CalendarDays,
                module: 'team',
            },
            {
                title: 'Quotations',
                href: '/quotations',
                icon: FileText,
                module: 'finance',
            },
            {
                title: 'New quotation',
                href: '/finance/quotations/create',
                icon: FilePlus2,
                module: 'finance',
                write: true,
            },
            {
                title: 'Finance',
                href: '/finance',
                icon: Wallet,
                module: 'finance',
            },
            {
                title: 'Quote library',
                href: '/library',
                icon: BookMarked,
                module: 'finance',
            },
            {
                title: 'Knowledge',
                href: '/knowledge',
                icon: Library,
                module: 'knowledge',
            },
        ],
    },
    {
        label: 'Admin',
        items: [
            {
                title: 'Accounts',
                href: '/admin/people',
                icon: Shield,
                module: 'dashboard',
                admin: true,
            },
        ],
    },
];

export function AppSidebar() {
    const { abilities, auth } = usePage().props;
    const { isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/dashboard" prefetch data-desk-nav>
                                <AppLogo inverse />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>
            <SidebarContent>
                {groups.map((group) => {
                    const items = group.items.filter((item) => {
                        if (item.admin) {
                            return auth.user.role === 'director';
                        }

                        const ability = abilities[item.module];

                        if (item.write) {
                            return ability?.write ?? false;
                        }

                        return ability?.view ?? true;
                    });

                    if (items.length === 0) {
                        return null;
                    }

                    return (
                        <SidebarGroup key={group.label} className="px-2 py-0">
                            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                            <SidebarMenu>
                                {items.map((item) => (
                                    <SidebarMenuItem key={item.title}>
                                        <SidebarMenuButton
                                            asChild
                                            isActive={isCurrentOrParentUrl(
                                                item.href,
                                            )}
                                            tooltip={{ children: item.title }}
                                        >
                                            <Link
                                                href={item.href}
                                                prefetch
                                                data-desk-nav
                                            >
                                                {item.icon ? (
                                                    <item.icon />
                                                ) : null}
                                                <span>{item.title}</span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                ))}
                            </SidebarMenu>
                        </SidebarGroup>
                    );
                })}
            </SidebarContent>
            <SidebarFooter>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            tooltip={{ children: 'Knowledge base' }}
                        >
                            <Link href="/knowledge">
                                <BookOpen />
                                <span>SOPs and templates</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
