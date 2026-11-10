import { Form, Head, router, useForm, usePage } from '@inertiajs/react';
import { ArrowDown, ArrowUp, ChevronsUpDown, Eye, Printer } from 'lucide-react';
import Heading from '@/components/heading';
import Link from '@/components/link';
import { Pagination } from '@/components/pagination';
import { Button, Input, Label } from '@/components/ui';
import { cn } from '@/lib/utils';
import { index as posIndex } from '@/routes/pos';
import { index, receipt, show } from '@/routes/sales';

interface Branch {
    id: string;
    name: string;
}

interface Customer {
    id: string;
    name: string;
}

interface Cashier {
    id: string;
    name: string;
}

interface PaymentMethod {
    id: string;
    name: string;
}

interface SaleRow {
    id: string;
    reference_no: string;
    status: string;
    sold_at: string | null;
    customer_name: string | null;
    branch_name: string | null;
    sold_by_name: string | null;
    total_amount: number;
    paid_amount: number;
    outstanding_amount: number;
    items_count: number;
    payment_methods: string[];
}

interface Filters {
    search: string | null;
    status: string | null;
    branch_id: string | null;
    customer_id: string | null;
    payment_method_id: string | null;
    sold_by: string | null;
    from: string | null;
    to: string | null;
    sort: string;
    direction: string;
    per_page: number;
}

interface Props {
    sales: {
        data: SaleRow[];
        links: Array<{
            url: string | null;
            label: string;
            active: boolean;
        }>;
        current_page: number;
        last_page: number;
        from: number | null;
        to: number | null;
        total: number;
        per_page: number;
    };
    filters: Filters;
    branches: Branch[];
    customers: Customer[];
    cashiers: Cashier[];
    paymentMethods: PaymentMethod[];
    statusOptions: string[];
}

const STATUS_STYLES: Record<string, string> = {
    completed: 'bg-success/10 text-forest dark:bg-success/15 dark:text-success',
    partially_refunded: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
    refunded: 'bg-destructive/10 text-destructive',
    pending: 'bg-secondary text-secondary-foreground',
};

const SORTABLE_COLUMNS = new Set([
    'sold_at',
    'reference_no',
    'total_amount',
    'paid_amount',
    'outstanding_amount',
    'status',
    'created_at',
]);

function formatDate(value: string | null): string {
    if (!value) {
        return '—';
    }

    return new Date(value).toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export default function SalesIndexPage({
    sales,
    filters,
    branches,
    customers,
    cashiers,
    paymentMethods,
    statusOptions,
}: Props) {
    const currency = usePage<{ currency?: string }>().props.currency ?? 'NGN';
    const form = useForm({
        search: filters.search ?? '',
        status: filters.status ?? '',
        branch_id: filters.branch_id ?? '',
        customer_id: filters.customer_id ?? '',
        payment_method_id: filters.payment_method_id ?? '',
        sold_by: filters.sold_by ?? '',
        from: filters.from ?? '',
        to: filters.to ?? '',
        per_page: String(filters.per_page),
    });

    const formatMoney = (value: number): string =>
        new Intl.NumberFormat(undefined, {
            style: 'currency',
            currency,
        }).format(value);

    const queryUrl = (overrides: Record<string, string>): string => {
        const params = new URLSearchParams();

        Object.entries({
            search: filters.search ?? '',
            status: filters.status ?? '',
            branch_id: filters.branch_id ?? '',
            customer_id: filters.customer_id ?? '',
            payment_method_id: filters.payment_method_id ?? '',
            sold_by: filters.sold_by ?? '',
            from: filters.from ?? '',
            to: filters.to ?? '',
            per_page: String(filters.per_page),
            sort: filters.sort,
            direction: filters.direction,
            ...overrides,
        }).forEach(([key, value]) => {
            if (value !== '' && value !== null && value !== undefined) {
                params.set(key, value);
            }
        });

        const query = params.toString();

        return query ? `${index.url()}?${query}` : index.url();
    };

    const toggleSort = (column: string) => {
        if (!SORTABLE_COLUMNS.has(column)) {
            return;
        }

        const direction =
            filters.sort === column && filters.direction === 'asc'
                ? 'desc'
                : 'asc';

        router.get(queryUrl({ sort: column, direction }));
    };

    const sortIcon = (column: string) => {
        if (filters.sort !== column) {
            return (
                <ChevronsUpDown className="size-3.5 text-muted-foreground" />
            );
        }

        return filters.direction === 'asc' ? (
            <ArrowUp className="size-3.5" />
        ) : (
            <ArrowDown className="size-3.5" />
        );
    };

    return (
        <>
            <Head title="Sales" />

            <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <Heading
                        variant="small"
                        title="Sales"
                        description="Review every sale recorded across your stores."
                    />
                    <Link
                        href={posIndex.url()}
                        className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs hover:bg-primary/90"
                    >
                        New Sale
                    </Link>
                </div>

                <div className="rounded-xl border bg-card p-4 shadow-sm sm:p-6">
                    <Form
                        method="get"
                        action={index.url()}
                        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
                    >
                        {({ processing }) => (
                            <>
                                <div className="grid gap-2 lg:col-span-2">
                                    <Label htmlFor="search">Search</Label>
                                    <Input
                                        id="search"
                                        name="search"
                                        placeholder="Reference, customer or cashier"
                                        value={form.data.search}
                                        onChange={(e) =>
                                            form.setData(
                                                'search',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="status">Status</Label>
                                    <select
                                        id="status"
                                        name="status"
                                        value={form.data.status}
                                        onChange={(e) =>
                                            form.setData(
                                                'status',
                                                e.target.value,
                                            )
                                        }
                                        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        <option value="">All statuses</option>
                                        {statusOptions.map((status) => (
                                            <option key={status} value={status}>
                                                {status.replaceAll('_', ' ')}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="branch_id">Branch</Label>
                                    <select
                                        id="branch_id"
                                        name="branch_id"
                                        value={form.data.branch_id}
                                        onChange={(e) =>
                                            form.setData(
                                                'branch_id',
                                                e.target.value,
                                            )
                                        }
                                        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        <option value="">All branches</option>
                                        {branches.map((branch) => (
                                            <option
                                                key={branch.id}
                                                value={branch.id}
                                            >
                                                {branch.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="customer_id">
                                        Customer
                                    </Label>
                                    <select
                                        id="customer_id"
                                        name="customer_id"
                                        value={form.data.customer_id}
                                        onChange={(e) =>
                                            form.setData(
                                                'customer_id',
                                                e.target.value,
                                            )
                                        }
                                        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        <option value="">All customers</option>
                                        {customers.map((customer) => (
                                            <option
                                                key={customer.id}
                                                value={customer.id}
                                            >
                                                {customer.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="sold_by">Cashier</Label>
                                    <select
                                        id="sold_by"
                                        name="sold_by"
                                        value={form.data.sold_by}
                                        onChange={(e) =>
                                            form.setData(
                                                'sold_by',
                                                e.target.value,
                                            )
                                        }
                                        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        <option value="">All cashiers</option>
                                        {cashiers.map((cashier) => (
                                            <option
                                                key={cashier.id}
                                                value={cashier.id}
                                            >
                                                {cashier.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="payment_method_id">
                                        Payment method
                                    </Label>
                                    <select
                                        id="payment_method_id"
                                        name="payment_method_id"
                                        value={form.data.payment_method_id}
                                        onChange={(e) =>
                                            form.setData(
                                                'payment_method_id',
                                                e.target.value,
                                            )
                                        }
                                        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        <option value="">All methods</option>
                                        {paymentMethods.map((method) => (
                                            <option
                                                key={method.id}
                                                value={method.id}
                                            >
                                                {method.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="from">From</Label>
                                    <Input
                                        id="from"
                                        name="from"
                                        type="date"
                                        value={form.data.from}
                                        onChange={(e) =>
                                            form.setData('from', e.target.value)
                                        }
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="to">To</Label>
                                    <Input
                                        id="to"
                                        name="to"
                                        type="date"
                                        value={form.data.to}
                                        onChange={(e) =>
                                            form.setData('to', e.target.value)
                                        }
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="per_page">Per page</Label>
                                    <select
                                        id="per_page"
                                        name="per_page"
                                        value={form.data.per_page}
                                        onChange={(e) =>
                                            form.setData(
                                                'per_page',
                                                e.target.value,
                                            )
                                        }
                                        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        {[10, 20, 50, 100].map((size) => (
                                            <option key={size} value={size}>
                                                {size}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="flex items-end gap-2 lg:col-span-3">
                                    <Button type="submit" disabled={processing}>
                                        Apply filters
                                    </Button>
                                    <Link
                                        href={index.url()}
                                        className="inline-flex h-9 items-center justify-center rounded-md border border-input px-4 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                    >
                                        Reset
                                    </Link>
                                    <input
                                        type="hidden"
                                        name="sort"
                                        value={filters.sort}
                                    />
                                    <input
                                        type="hidden"
                                        name="direction"
                                        value={filters.direction}
                                    />
                                </div>
                            </>
                        )}
                    </Form>
                </div>

                <div className="rounded-xl border bg-card shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b bg-muted/40 text-left text-xs tracking-wide text-muted-foreground uppercase">
                                    <th className="px-4 py-3 font-medium">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                toggleSort('reference_no')
                                            }
                                            className="inline-flex items-center gap-1 hover:text-foreground"
                                        >
                                            Reference {sortIcon('reference_no')}
                                        </button>
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                toggleSort('sold_at')
                                            }
                                            className="inline-flex items-center gap-1 hover:text-foreground"
                                        >
                                            Date {sortIcon('sold_at')}
                                        </button>
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        Customer
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        Branch
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        Cashier
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        Payment
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        <button
                                            type="button"
                                            onClick={() => toggleSort('status')}
                                            className="inline-flex items-center gap-1 hover:text-foreground"
                                        >
                                            Status {sortIcon('status')}
                                        </button>
                                    </th>
                                    <th className="px-4 py-3 text-right font-medium">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                toggleSort('total_amount')
                                            }
                                            className="inline-flex items-center gap-1 hover:text-foreground"
                                        >
                                            Total {sortIcon('total_amount')}
                                        </button>
                                    </th>
                                    <th className="px-4 py-3 text-right font-medium">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {sales.data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={9}
                                            className="px-4 py-10 text-center text-muted-foreground"
                                        >
                                            No sales found for these filters.
                                        </td>
                                    </tr>
                                ) : (
                                    sales.data.map((sale) => (
                                        <tr
                                            key={sale.id}
                                            className="hover:bg-muted/40"
                                        >
                                            <td className="px-4 py-3 font-mono font-medium">
                                                <Link
                                                    href={show.url(sale.id)}
                                                    className="hover:underline"
                                                >
                                                    {sale.reference_no}
                                                </Link>
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                                                {formatDate(sale.sold_at)}
                                            </td>
                                            <td className="px-4 py-3">
                                                {sale.customer_name ?? (
                                                    <span className="text-muted-foreground">
                                                        Walk-in
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                {sale.branch_name ?? '—'}
                                            </td>
                                            <td className="px-4 py-3">
                                                {sale.sold_by_name ?? '—'}
                                            </td>
                                            <td className="px-4 py-3">
                                                {sale.payment_methods.length >
                                                0 ? (
                                                    <span className="text-muted-foreground">
                                                        {sale.payment_methods.join(
                                                            ', ',
                                                        )}
                                                    </span>
                                                ) : (
                                                    '—'
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span
                                                    className={cn(
                                                        'rounded-full px-2.5 py-0.5 text-xs font-medium capitalize',
                                                        STATUS_STYLES[
                                                            sale.status
                                                        ] ??
                                                            'bg-secondary text-secondary-foreground',
                                                    )}
                                                >
                                                    {sale.status.replaceAll(
                                                        '_',
                                                        ' ',
                                                    )}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-right font-medium whitespace-nowrap tabular-nums">
                                                {formatMoney(sale.total_amount)}
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <div className="flex justify-end gap-1">
                                                    <Link
                                                        href={show.url(sale.id)}
                                                        title="View details"
                                                        className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                                    >
                                                        <Eye className="size-4" />
                                                    </Link>
                                                    <Link
                                                        href={receipt.url(
                                                            sale.id,
                                                        )}
                                                        title="Reprint receipt"
                                                        className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                                    >
                                                        <Printer className="size-4" />
                                                    </Link>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="px-4 py-3">
                        <Pagination
                            links={sales.links}
                            from={sales.from}
                            to={sales.to}
                            total={sales.total}
                        />
                    </div>
                </div>
            </div>
        </>
    );
}

SalesIndexPage.layout = {
    breadcrumbs: [
        {
            title: 'Sales',
            href: '/sales',
        },
    ],
};
