import Link from '@/components/link';
import { cn } from '@/lib/utils';

interface PageLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface PaginationProps {
    links: PageLink[];
    from: number | null;
    to: number | null;
    total: number;
    className?: string;
}

const cleanLabel = (label: string): string =>
    label.replaceAll('&laquo;', '‹').replaceAll('&raquo;', '›');

export function Pagination({
    links,
    from,
    to,
    total,
    className,
}: PaginationProps) {
    if (total === 0) {
        return null;
    }

    return (
        <nav
            aria-label="Pagination"
            className={cn(
                'flex flex-wrap items-center justify-between gap-4 border-t pt-4',
                className,
            )}
        >
            <p className="text-sm text-muted-foreground">
                Showing {from ?? 0}–{to ?? 0} of {total}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
                {links.map((link, index) =>
                    link.url === null ? (
                        <span
                            key={`${link.label}-${index}`}
                            aria-disabled="true"
                            className="inline-flex h-8 min-w-8 items-center justify-center rounded-md border border-transparent px-2 text-sm text-muted-foreground/50"
                        >
                            {cleanLabel(link.label)}
                        </span>
                    ) : (
                        <Link
                            key={`${link.label}-${index}`}
                            href={link.url}
                            aria-current={link.active ? 'page' : undefined}
                            className={cn(
                                'inline-flex h-8 min-w-8 items-center justify-center rounded-md border px-2 text-sm transition-colors',
                                link.active
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-input text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                            )}
                        >
                            {cleanLabel(link.label)}
                        </Link>
                    ),
                )}
            </div>
        </nav>
    );
}

export default Pagination;
