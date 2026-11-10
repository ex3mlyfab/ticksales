import { Head, usePage } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import Heading from '@/components/heading';
import Link from '@/components/link';
import { index, receipt } from '@/routes/sales';
import { show as saleReturnShow } from '@/routes/sale-returns';

interface SaleItem {
    id: string;
    name: string;
    sku: string | null;
    quantity: number;
    unit_price: number;
    discount_amount: number;
    tax_amount: number;
    tax_rate: number;
    total_amount: number;
}

interface SalePayment {
    id: string;
    amount: number;
    reference: string | null;
    payment_method_name: string | null;
}

interface SaleReturnSummary {
    id: string;
    reference_no: string;
    refund_amount: number;
    status: string;
}

interface Sale {
    id: string;
    reference_no: string;
    status: string;
    subtotal: number;
    discount_amount: number;
    tax_amount: number;
    total_amount: number;
    paid_amount: number;
    change_amount: number;
    outstanding_amount: number;
    note: string | null;
    synced_from_offline: boolean;
    sold_at: string | null;
    customer: { id: string; name: string; phone: string | null } | null;
    branch: { id: string; name: string } | null;
    sold_by: { id: string; name: string } | null;
    items: SaleItem[];
    payments: SalePayment[];
    returns: SaleReturnSummary[];
}

interface Props {
    sale: Sale;
}

const STATUS_STYLES: Record<string, string> = {
    completed: 'bg-success/10 text-forest dark:bg-success/15 dark:text-success',
    partially_refunded: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
    refunded: 'bg-destructive/10 text-destructive',
    pending: 'bg-secondary text-secondary-foreground',
};

export default function SaleShowPage({ sale }: Props) {
    const currency = usePage<{ currency?: string }>().props.currency ?? 'NGN';

    const money = (value: number): string =>
        new Intl.NumberFormat(undefined, {
            style: 'currency',
            currency,
        }).format(Number(value));

    const itemTotals = sale.items.reduce(
        (totals, item) => ({
            discount: totals.discount + Number(item.discount_amount),
            tax: totals.tax + Number(item.tax_amount),
        }),
        { discount: 0, tax: 0 },
    );

    return (
        <>
            <Head title={`Sale ${sale.reference_no}`} />

            <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        variant="small"
                        title={`Sale ${sale.reference_no}`}
                        description="Detailed record of this sale, its items and payments."
                    />
                    <div className="flex flex-wrap gap-2">
                        <Link
                            href={index.url()}
                            className="inline-flex h-9 items-center gap-2 rounded-md border border-input px-4 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
                        >
                            <ArrowLeft className="size-4" />
                            Back to sales
                        </Link>
                        <Link
                            href={receipt.url(sale.id)}
                            className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs hover:bg-primary/90"
                        >
                            <Printer className="size-4" />
                            Reprint receipt
                        </Link>
                    </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-3">
                    <div className="rounded-xl border bg-card p-6 shadow-sm">
                        <h2 className="text-sm font-semibold text-muted-foreground">
                            Summary
                        </h2>
                        <dl className="mt-3 space-y-2 text-sm">
                            <div className="flex justify-between gap-3">
                                <dt className="text-muted-foreground">
                                    Status
                                </dt>
                                <dd>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                                            STATUS_STYLES[sale.status] ??
                                            'bg-secondary text-secondary-foreground'
                                        }`}
                                    >
                                        {sale.status.replaceAll('_', ' ')}
                                    </span>
                                </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-muted-foreground">
                                    Sold at
                                </dt>
                                <dd className="font-medium">
                                    {sale.sold_at
                                        ? new Date(
                                              sale.sold_at,
                                          ).toLocaleString()
                                        : '—'}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-muted-foreground">
                                    Branch
                                </dt>
                                <dd className="font-medium">
                                    {sale.branch?.name ?? '—'}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-muted-foreground">
                                    Cashier
                                </dt>
                                <dd className="font-medium">
                                    {sale.sold_by?.name ?? '—'}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-muted-foreground">
                                    Customer
                                </dt>
                                <dd className="font-medium">
                                    {sale.customer?.name ?? 'Walk-in'}
                                </dd>
                            </div>
                            {sale.synced_from_offline && (
                                <p className="pt-1 text-xs text-muted-foreground">
                                    Synced from an offline sale.
                                </p>
                            )}
                        </dl>
                    </div>

                    <div className="rounded-xl border bg-card p-6 shadow-sm">
                        <h2 className="text-sm font-semibold text-muted-foreground">
                            Totals
                        </h2>
                        <dl className="mt-3 space-y-2 text-sm">
                            <div className="flex justify-between gap-3">
                                <dt className="text-muted-foreground">
                                    Subtotal
                                </dt>
                                <dd className="tabular-nums">
                                    {money(sale.subtotal)}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-muted-foreground">
                                    Discount
                                </dt>
                                <dd className="tabular-nums">
                                    {money(sale.discount_amount)}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-muted-foreground">Tax</dt>
                                <dd className="tabular-nums">
                                    {money(sale.tax_amount)}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-3 border-t pt-2 text-base font-semibold">
                                <dt>Total</dt>
                                <dd className="tabular-nums">
                                    {money(sale.total_amount)}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-muted-foreground">Paid</dt>
                                <dd className="tabular-nums">
                                    {money(sale.paid_amount)}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-muted-foreground">
                                    Change
                                </dt>
                                <dd className="tabular-nums">
                                    {money(sale.change_amount)}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-muted-foreground">
                                    Outstanding
                                </dt>
                                <dd className="tabular-nums">
                                    {money(sale.outstanding_amount)}
                                </dd>
                            </div>
                        </dl>
                    </div>

                    <div className="rounded-xl border bg-card p-6 shadow-sm">
                        <h2 className="text-sm font-semibold text-muted-foreground">
                            Payments
                        </h2>
                        {sale.payments.length === 0 ? (
                            <p className="mt-3 text-sm text-muted-foreground">
                                No payments recorded.
                            </p>
                        ) : (
                            <ul className="mt-3 divide-y text-sm">
                                {sale.payments.map((payment) => (
                                    <li
                                        key={payment.id}
                                        className="flex justify-between gap-3 py-2"
                                    >
                                        <span>
                                            {payment.payment_method_name ?? '—'}
                                            {payment.reference && (
                                                <span className="block text-xs text-muted-foreground">
                                                    {payment.reference}
                                                </span>
                                            )}
                                        </span>
                                        <span className="font-medium tabular-nums">
                                            {money(payment.amount)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>

                <div className="rounded-xl border bg-card shadow-sm">
                    <div className="border-b px-6 py-4">
                        <h2 className="text-lg font-semibold">Items</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b bg-muted/40 text-left text-xs tracking-wide text-muted-foreground uppercase">
                                    <th className="px-4 py-3 font-medium">
                                        Item
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        SKU
                                    </th>
                                    <th className="px-4 py-3 text-right font-medium">
                                        Qty
                                    </th>
                                    <th className="px-4 py-3 text-right font-medium">
                                        Unit price
                                    </th>
                                    <th className="px-4 py-3 text-right font-medium">
                                        Discount
                                    </th>
                                    <th className="px-4 py-3 text-right font-medium">
                                        Tax
                                    </th>
                                    <th className="px-4 py-3 text-right font-medium">
                                        Total
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {sale.items.map((item) => (
                                    <tr key={item.id}>
                                        <td className="px-4 py-3 font-medium">
                                            {item.name}
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {item.sku ?? '—'}
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums">
                                            {Number(item.quantity).toFixed(2)}
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums">
                                            {money(item.unit_price)}
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums">
                                            {money(item.discount_amount)}
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums">
                                            {money(item.tax_amount)}
                                        </td>
                                        <td className="px-4 py-3 text-right font-medium tabular-nums">
                                            {money(item.total_amount)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot className="border-t bg-muted/30 text-sm">
                                <tr>
                                    <td
                                        colSpan={4}
                                        className="px-4 py-2 text-right text-muted-foreground"
                                    >
                                        Itemised discount / tax
                                    </td>
                                    <td className="px-4 py-2 text-right tabular-nums">
                                        {money(itemTotals.discount)}
                                    </td>
                                    <td className="px-4 py-2 text-right tabular-nums">
                                        {money(itemTotals.tax)}
                                    </td>
                                    <td className="px-4 py-2" />
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>

                {sale.returns.length > 0 && (
                    <div className="rounded-xl border bg-card p-6 shadow-sm">
                        <h2 className="text-lg font-semibold">Refunds</h2>
                        <ul className="mt-3 divide-y text-sm">
                            {sale.returns.map((saleReturn) => (
                                <li
                                    key={saleReturn.id}
                                    className="flex items-center justify-between gap-3 py-3"
                                >
                                    <div>
                                        <Link
                                            href={saleReturnShow.url(
                                                saleReturn.id,
                                            )}
                                            className="font-medium hover:underline"
                                        >
                                            {saleReturn.reference_no}
                                        </Link>
                                        <p className="text-xs text-muted-foreground capitalize">
                                            {saleReturn.status.replaceAll(
                                                '_',
                                                ' ',
                                            )}
                                        </p>
                                    </div>
                                    <span className="font-medium tabular-nums">
                                        -{money(saleReturn.refund_amount)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {sale.note && (
                    <div className="rounded-xl border bg-card p-6 shadow-sm">
                        <h2 className="text-sm font-semibold text-muted-foreground">
                            Note
                        </h2>
                        <p className="mt-1 text-sm">{sale.note}</p>
                    </div>
                )}
            </div>
        </>
    );
}

SaleShowPage.layout = {
    breadcrumbs: [
        {
            title: 'Sales',
            href: '/sales',
        },
        {
            title: 'Sale details',
            href: '/sales',
        },
    ],
};
