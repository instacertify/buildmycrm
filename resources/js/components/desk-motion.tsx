import { router } from '@inertiajs/react';
import { useEffect } from 'react';

function samePage(url: URL): boolean {
    return (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
    );
}

function canPrefetch(link: HTMLAnchorElement): string | null {
    if (link.target !== '' && link.target !== '_self') {
        return null;
    }

    if (link.hasAttribute('download')) {
        return null;
    }

    let url: URL;

    try {
        url = new URL(link.href, window.location.href);
    } catch {
        return null;
    }

    if (url.origin !== window.location.origin || samePage(url)) {
        return null;
    }

    if (
        url.pathname.includes('/download') ||
        url.pathname.endsWith('/labels')
    ) {
        return null;
    }

    return `${url.pathname}${url.search}`;
}

export function DeskMotion() {
    useEffect(() => {
        let timer = 0;
        let queued = '';

        function clear(): void {
            window.clearTimeout(timer);
        }

        function onOver(event: Event): void {
            const node = event.target;

            if (!(node instanceof Element)) {
                return;
            }

            const link = node.closest('a');

            if (!(link instanceof HTMLAnchorElement)) {
                return;
            }

            const href = canPrefetch(link);

            if (href === null || href === queued) {
                return;
            }

            queued = href;
            clear();
            timer = window.setTimeout(() => {
                router.prefetch(href);
            }, 75);
        }

        function onOut(event: Event): void {
            const node = event.target;

            if (!(node instanceof Element) || !(event instanceof MouseEvent)) {
                return;
            }

            const link = node.closest('a');
            const related = event.relatedTarget;

            if (link && related instanceof Node && link.contains(related)) {
                return;
            }

            clear();
            queued = '';
        }

        document.addEventListener('mouseover', onOver);
        document.addEventListener('mouseout', onOut);

        const warm = window.setTimeout(() => {
            const seen = new Set<string>();

            document.querySelectorAll('a[data-desk-nav]').forEach((node) => {
                if (!(node instanceof HTMLAnchorElement)) {
                    return;
                }

                const href = canPrefetch(node);

                if (href === null || seen.has(href)) {
                    return;
                }

                seen.add(href);
                router.prefetch(href, {}, { cacheFor: '45s' });
            });
        }, 400);

        return () => {
            document.removeEventListener('mouseover', onOver);
            document.removeEventListener('mouseout', onOut);
            window.clearTimeout(warm);
            clear();
        };
    }, []);

    return null;
}
