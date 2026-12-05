import { describe, expect, it } from 'vite-plus/test';
import { getAppNavigation } from '@/components/app-navigation';

describe('app navigation permissions', () => {
    it('shows only sections granted by the shared permissions', () => {
        const sections = getAppNavigation(['products.view', 'expenses.view']);

        expect(
            sections.map((section) => [
                section.title,
                ...section.items.map((item) => item.title),
            ]),
        ).toEqual([
            ['Dashboard', 'Dashboard'],
            ['Catalog', 'Products'],
            ['Expenses', 'Expenses'],
            ['Settings', 'User manual'],
        ]);
    });

    it('keeps the dashboard and manual available when no permissions are granted', () => {
        const sections = getAppNavigation([]);

        expect(sections).toHaveLength(2);
        expect(sections[0].items[0].title).toBe('Dashboard');
        expect(sections[1].items[0].title).toBe('User manual');
    });
});
