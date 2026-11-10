import { Head } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    BookOpen,
    ChevronRight,
    Command,
    Search,
} from 'lucide-react';

import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { manualSections } from '@/lib/manual-content';

/*
 * The tenant user manual.
 *
 * Structure:
 * - A searchable table of contents (left sidebar on wide screens).
 * - A main content area with sections, callouts and lists.
 * - Ctrl/Cmd + K jumps straight to the search field.
 */

export default function ManualPage() {
    const [search, setSearch] = useState('');
    const [openSection, setOpenSection] = useState<string | null>(null);

    const searchInputRef = useRef<HTMLInputElement>(null);

    // Filter sections by search
    const filteredSections = useMemo(() => {
        if (!search.trim()) return manualSections;
        const q = search.toLowerCase();
        return manualSections.filter(
            (s) =>
                s.title.toLowerCase().includes(q) ||
                s.summary.toLowerCase().includes(q) ||
                s.blocks.some((b) =>
                    b.kind === 'paragraph' || b.kind === 'callout'
                        ? b.text.toLowerCase().includes(q)
                        : false,
                ),
        );
    }, [search]);

    // Smooth scroll into view when a section is clicked
    const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

    const scrollToSection = (id: string) => {
        const el = sectionRefs.current[id];
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            setOpenSection(id);
        }
    };

    // Keyboard shortcut: Cmd/Ctrl + K focuses the search field.
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                searchInputRef.current?.focus();
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []);

    return (
        <>
            <Head title="User manual" />

            <div className="flex min-h-screen flex-col">
                {/* Header */}
                <header className="border-b bg-card">
                    <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                        <div className="flex items-center gap-3">
                            <BookOpen className="h-6 w-6 text-primary" />
                            <h1 className="text-lg font-semibold tracking-tight">
                                User manual
                            </h1>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => searchInputRef.current?.focus()}
                                className="hidden sm:inline-flex"
                            >
                                <Command className="mr-2 h-4 w-4" />
                                Search (Ctrl+K)
                            </Button>
                        </div>
                    </div>
                </header>

                <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col overflow-hidden px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-1 overflow-hidden">
                        {/* Sidebar: table of contents */}
                        <aside className="hidden w-72 flex-shrink-0 flex-col border-r bg-muted/20 overflow-y-auto sm:flex">
                            <div className="p-4">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        ref={searchInputRef}
                                        placeholder="Search manual…"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="pl-9"
                                    />
                                </div>
                            </div>

                            <nav className="flex-1 overflow-y-auto px-3 pb-4">
                                {filteredSections.length === 0 ? (
                                    <p className="px-2 py-4 text-sm text-muted-foreground">
                                        No results for “{search}”
                                    </p>
                                ) : (
                                    <ul className="space-y-1">
                                        {filteredSections.map((section) => (
                                            <li key={section.id}>
                                                <button
                                                    onClick={() =>
                                                        scrollToSection(
                                                            section.id,
                                                        )
                                                    }
                                                    className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${
                                                        openSection === section.id
                                                            ? 'bg-accent text-accent-foreground'
                                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                                    }`}
                                                >
                                                    <ChevronRight className="h-3.5 w-3.5" />
                                                    <span className="truncate">
                                                        {section.title}
                                                    </span>
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </nav>
                        </aside>

                        {/* Main content */}
                        <main className="flex-1 overflow-y-auto">
                            <div className="max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
                                {filteredSections.map((section) => (
                                    <section
                                        key={section.id}
                                        id={section.id}
                                        ref={(el) => {
                                            sectionRefs.current[section.id] = el;
                                        }}
                                        className="scroll-mt-16 pb-12"
                                    >
                                        <Heading
                                            variant="small"
                                            title={section.title}
                                            description={section.summary}
                                        />

                                        <div className="space-y-6">
                                            {section.blocks.map((block, index) => {
                                                switch (block.kind) {
                                                    case 'paragraph':
                                                        return (
                                                            <p
                                                                key={index}
                                                                className="text-sm leading-7 text-muted-foreground"
                                                            >
                                                                {block.text}
                                                            </p>
                                                        );
                                                    case 'steps':
                                                        return (
                                                            <ol
                                                                key={index}
                                                                className="space-y-3"
                                                            >
                                                                {block.items.map(
                                                                    (item, i) => (
                                                                        <li
                                                                            key={i}
                                                                            className="flex gap-3 text-sm"
                                                                        >
                                                                            <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
                                                                                {i + 1}
                                                                            </span>
                                                                            <span className="text-muted-foreground">
                                                                                {item}
                                                                            </span>
                                                                        </li>
                                                                    ),
                                                                )}
                                                            </ol>
                                                        );
                                                    case 'list':
                                                        return (
                                                            <ul
                                                                key={index}
                                                                className="space-y-2"
                                                            >
                                                                {block.items.map(
                                                                    (item, i) => (
                                                                        <li
                                                                            key={i}
                                                                            className="flex gap-2 text-sm text-muted-foreground"
                                                                        >
                                                                            <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-muted-foreground/60" />
                                                                            <span>{item}</span>
                                                                        </li>
                                                                    ),
                                                                )}
                                                            </ul>
                                                        );
                                                    case 'table':
                                                        return (
                                                            <div
                                                                key={index}
                                                                className="overflow-x-auto rounded-lg border"
                                                            >
                                                                <table className="w-full text-sm">
                                                                    <thead>
                                                                        <tr className="border-b bg-muted/50">
                                                                            {block.headers.map(
                                                                                (h, i) => (
                                                                                    <th
                                                                                        key={i}
                                                                                        className="px-3 py-2 text-left font-medium"
                                                                                    >
                                                                                        {h}
                                                                                    </th>
                                                                                ),
                                                                            )}
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody>
                                                                        {block.rows.map(
                                                                            (row, i) => (
                                                                                <tr
                                                                                    key={i}
                                                                                    className="border-b last:border-b-0"
                                                                                >
                                                                                    {row.map(
                                                                                        (cell, j) => (
                                                                                            <td
                                                                                                key={j}
                                                                                                className="px-3 py-2"
                                                                                            >
                                                                                                {cell}
                                                                                            </td>
                                                                                        ),
                                                                                    )}
                                                                                </tr>
                                                                            ),
                                                                        )}
                                                                    </tbody>
                                                                </table>
                                                            </div>
                                                        );
                                                    case 'callout':
                                                        return (
                                                            <div
                                                                key={index}
                                                                className={`rounded-lg border p-4 text-sm ${
                                                                    block.tone ===
                                                                    'warning'
                                                                        ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/30 dark:bg-amber-950/20 dark:text-amber-200'
                                                                        : 'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900/30 dark:bg-blue-950/20 dark:text-blue-200'
                                                                }`}
                                                            >
                                                                {block.text}
                                                            </div>
                                                        );
                                                    default:
                                                        return null;
                                                }
                                            })}
                                        </div>
                                    </section>
                                ))}

                                {filteredSections.length === 0 && (
                                    <div className="py-16 text-center">
                                        <Search className="mx-auto h-12 w-12 text-muted-foreground/40" />
                                        <h3 className="mt-4 text-lg font-medium">
                                            No results
                                        </h3>
                                        <p className="mt-2 text-sm text-muted-foreground">
                                            Try a different search term.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </main>
                    </div>
                </div>
            </div>
        </>
    );
}
