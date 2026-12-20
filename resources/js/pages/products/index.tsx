import { Head, usePage } from '@inertiajs/react';
import Heading from '@/components/heading';
import Link from '@/components/link';
import { create, edit, destroy } from '@/routes/products';
import { create as createImport } from '@/routes/products/import';

interface Product {
    id: string;
    name: string;
    sku: string | null;
    barcode: string | null;
    cost_price: number;
    selling_price: number;
    is_active: boolean;
    is_storefront_published: boolean;
    category_name: string | null;
    brand_name: string | null;
    unit_abbreviation: string | null;
    tax_rate_name: string | null;
}

interface Props {
    products: {
        data: Product[];
        links: Array<{
            url: string;
            label: string;
            active: boolean;
        }>;
    };
}

export default function ProductIndexPage({ products }: Props) {
    const { permissions } = usePage().props as { permissions?: string[] };

    return (
        <>
            <Head title="Products" />

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Products"
                    description="Manage your products and inventory."
                />

                <div className="rounded-xl border bg-card p-6 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-lg font-semibold">Products</h2>
                        <div className="flex flex-wrap gap-2">
                            {permissions?.includes('products.create') && (
                                <Link
                                    href={createImport.url()}
                                    className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted"
                                >
                                    Import products
                                </Link>
                            )}
                            <Link
                                href={create.url()}
                                className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                            >
                                Create Product
                            </Link>
                        </div>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Browse and manage all products for your tenant.
                    </p>

                    <div className="mt-4 divide-y">
                        {products.data.length === 0 ? (
                            <div className="py-8 text-center text-sm text-muted-foreground">
                                No products found.
                            </div>
                        ) : (
                            products.data.map((product) => (
                                <div
                                    key={product.id}
                                    className="flex items-center justify-between py-3"
                                >
                                    <div>
                                        <p className="font-medium">
                                            {product.name}
                                        </p>
                                        {product.sku && (
                                            <p className="text-sm text-muted-foreground">
                                                SKU: {product.sku}
                                            </p>
                                        )}
                                        {product.barcode && (
                                            <p className="text-sm text-muted-foreground">
                                                Barcode: {product.barcode}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex items-center space-x-3">
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                product.is_active
                                                    ? 'bg-success/10 text-forest dark:bg-success/15 dark:text-success'
                                                    : 'bg-secondary text-secondary-foreground'
                                            }`}
                                        >
                                            {product.is_active
                                                ? 'Active'
                                                : 'Inactive'}
                                        </span>
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                product.is_storefront_published
                                                    ? 'bg-primary/10 text-primary'
                                                    : 'bg-muted text-muted-foreground'
                                            }`}
                                        >
                                            {product.is_storefront_published
                                                ? 'Online'
                                                : 'Not online'}
                                        </span>
                                        <Link
                                            href={edit.url(product.id)}
                                            className="text-sm text-muted-foreground hover:text-foreground"
                                        >
                                            Edit
                                        </Link>
                                        <form
                                            onSubmit={(e) => {
                                                e.preventDefault();
                                                e.currentTarget.submit();
                                            }}
                                            action={destroy.url(product.id)}
                                            method="POST"
                                        >
                                            <button
                                                type="submit"
                                                className="text-sm text-destructive hover:text-destructive"
                                                onClick={(e) => {
                                                    if (
                                                        !confirm(
                                                            'Are you sure you want to delete this product?',
                                                        )
                                                    )
                                                        e.preventDefault();
                                                }}
                                            >
                                                Delete
                                            </button>
                                            <input
                                                type="hidden"
                                                name="_method"
                                                value="DELETE"
                                            />
                                        </form>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

ProductIndexPage.layout = {
    breadcrumbs: [
        {
            title: 'Products',
            href: '/products',
        },
    ],
};
