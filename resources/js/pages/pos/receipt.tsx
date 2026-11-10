import { Head } from '@inertiajs/react';
import Heading from '@/components/heading';
import Link from '@/components/link';
import { index } from '@/routes/pos';

interface SaleItem {
    id: string;
    name: string;
    sku: string | null;
    quantity: number;
    unit_price: number;
    tax_rate: number;
    discount_amount: number;
    total_amount: number;
}

interface SalePayment {
    id: string;
    amount: number;
    payment_method_name: string | null;
    reference: string | null;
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
    sold_at: string;
    customer: { name: string } | null;
    branch: { name: string } | null;
    sold_by: { name: string } | null;
    items: SaleItem[];
    payments: SalePayment[];
}

interface Branding {
    business_name: string | null;
    tagline: string | null;
}

interface Props {
    sale: Sale;
    branding: Branding | null;
}

const money = (value: number): string => Number(value).toFixed(2);

/**
 * Receipt styled for an 80mm thermal roll printer. The `receipt-print` class is
 * isolated by the print stylesheet (see app.css) so only the receipt prints.
 */
export default function ReceiptPage({ sale, branding }: Props) {
    return (
        <>
            <Head title="Receipt" />

            <div className="mx-auto max-w-md space-y-6">
                <Heading
                    variant="small"
                    title="Sale Receipt"
                    description="Print or download this receipt."
                />

                <div className="receipt-print mx-auto w-full max-w-[80mm] rounded-xl border bg-card p-5 font-mono text-xs leading-5 shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none">
                    {/* Store header */}
                    <div className="text-center">
                        <h1 className="text-base font-bold uppercase tracking-wide">
                            {branding?.business_name ?? 'Sokora'}
                        </h1>
                        {branding?.tagline && (
                            <p className="text-muted-foreground">
                                {branding.tagline}
                            </p>
                        )}
                        <p className="mt-2 font-semibold">{sale.reference_no}</p>
                        <p className="text-muted-foreground">
                            {new Date(sale.sold_at).toLocaleString()}
                        </p>
                        <p className="text-muted-foreground">
                            {sale.sold_by?.name ?? '—'} · {sale.branch?.name ?? '—'}
                        </p>
                        {sale.customer && (
                            <p className="mt-1 text-muted-foreground">
                                Customer: {sale.customer.name}
                            </p>
                        )}
                    </div>

                    <div className="my-3 border-t border-dashed" />

                    {/* Line items */}
                    <div className="space-y-1">
                        {sale.items.map((item) => (
                            <div key={item.id}>
                                <div className="flex items-start justify-between gap-2">
                                    <span className="break-words">{item.name}</span>
                                    <span className="whitespace-nowrap tabular-nums">
                                        {money(item.total_amount)}
                                    </span>
                                </div>
                                <p className="text-muted-foreground">
                                    {Number(item.quantity).toFixed(4)} × {money(item.unit_price)}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="my-3 border-t border-dashed" />

                    {/* Totals */}
                    <div className="space-y-1">
                        <div className="flex justify-between">
                            <span>Subtotal</span>
                            <span className="tabular-nums">{money(sale.subtotal)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Discount</span>
                            <span className="tabular-nums">{money(sale.discount_amount)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Tax</span>
                            <span className="tabular-nums">{money(sale.tax_amount)}</span>
                        </div>
                        <div className="flex justify-between border-t border-dashed pt-1 text-sm font-bold">
                            <span>Total</span>
                            <span className="tabular-nums">{money(sale.total_amount)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Paid</span>
                            <span className="tabular-nums">{money(sale.paid_amount)}</span>
                        </div>
                        {Number(sale.change_amount) > 0 && (
                            <div className="flex justify-between">
                                <span>Change</span>
                                <span className="tabular-nums">{money(sale.change_amount)}</span>
                            </div>
                        )}
                    </div>

                    <div className="my-3 border-t border-dashed" />

                    {/* Payments */}
                    <div className="space-y-1">
                        {sale.payments.map((payment) => (
                            <div
                                key={payment.id}
                                className="flex justify-between"
                            >
                                <span>{payment.payment_method_name}</span>
                                <span className="tabular-nums">{money(payment.amount)}</span>
                            </div>
                        ))}
                    </div>

                    {sale.note && (
                        <p className="mt-3 border-t border-dashed pt-2 italic">
                            Note: {sale.note}
                        </p>
                    )}

                    <div className="mt-4 text-center text-muted-foreground">
                        Thank you for your business!
                    </div>
                </div>

                <div className="flex justify-center gap-2 print:hidden">
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted"
                    >
                        Print Receipt
                    </button>
                    <Link
                        href={index.url()}
                        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                    >
                        New Sale
                    </Link>
                </div>
            </div>
        </>
    );
}

ReceiptPage.layout = {
    breadcrumbs: [
        { title: 'POS', href: '/pos' },
        { title: 'Receipt', href: '/pos/receipt' },
    ],
};
