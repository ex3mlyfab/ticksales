import { Head, Link, router, usePage } from '@inertiajs/react';
import { ChevronRight, Edit, Package, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { index as productsIndex } from '@/routes/products';
import {
    create as variantsCreate,
    destroy as variantsDestroy,
    edit as variantsEdit,
} from '@/routes/products/variants';
import type { RouteDefinition } from '@/wayfinder';

type Variant = {
    id: string;
    name: string;
    sku: string | null;
    barcode: string | null;
    cost_price: string | null;
    selling_price: string | null;
    image_path: string | null;
    is_active: boolean;
    created_at: string | null;
};

type Props = {
    product: {
        id: string;
        name: string;
    };
    variants: Variant[];
};

export default function ProductVariantsIndex({ product, variants }: Props) {
    const { canUpdate } = usePage().props.permissions as { canUpdate: boolean };

    const [deleteVariantId, setDeleteVariantId] = useState<string | null>(null);

    const handleDelete = (variantId: string) => {
        setDeleteVariantId(variantId);
    };

    const confirmDelete = () => {
        if (!deleteVariantId) return;
        router.delete(
            variantsDestroy.url({ product: product.id, variant: deleteVariantId }),
            {
                onSuccess: () => setDeleteVariantId(null),
            },
        );
    };

    return (
        <>
            <Head title={`Variants - ${product.name}`} />

            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-col gap-1">
                        <Link
                            href={productsIndex.url()}
                            className="text-sm text-muted-foreground hover:underline flex items-center gap-1"
                        >
                            <ChevronRight className="size-4 rotate-180" />
                            Back to Products
                        </Link>
                        <Heading
                            variant="small"
                            title="Product Variants"
                            description={`Manage variants for ${product.name}`}
                        />
                    </div>
                    {canUpdate && (
                        <Link
                            href={variantsCreate.url({ product: product.id })}
                            className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                        >
                            <Plus className="size-4" />
                            Add Variant
                        </Link>
                    )}
                </div>

                <div className="rounded-xl border bg-card shadow-sm">
                    {variants.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-4 p-12 text-center">
                            <Package className="size-12 text-muted-foreground/50" />
                            <div className="space-y-1">
                                <p className="font-medium">No variants yet</p>
                                <p className="text-sm text-muted-foreground">
                                    Add your first variant to enable multiple options
                                    for this product (e.g., sizes, colors, weights).
                                </p>
                            </div>
                            {canUpdate && (
                                <Link
                                    href={variantsCreate.url({ product: product.id })}
                                    className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 mt-2"
                                >
                                    <Plus className="size-4" />
                                    Add Variant
                                </Link>
                            )}
                        </div>
                    ) : (
                        <div className="divide-y divide-border">
                            {variants.map((variant) => (
                                <div
                                    key={variant.id}
                                    className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-muted/30 transition-colors"
                                >
                                    <div className="flex items-center gap-4 min-w-0 flex-1">
                                        <Package className="size-6 text-muted-foreground shrink-0" />
                                        <div className="min-w-0">
                                            <p className="font-medium truncate">{variant.name}</p>
                                            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mt-1">
                                                {variant.sku && (
                                                    <span className="font-mono">SKU: {variant.sku}</span>
                                                )}
                                                {variant.barcode && (
                                                    <span className="font-mono">Barcode: {variant.barcode}</span>
                                                )}
                                                <span>
                                                    Cost: {variant.cost_price ? Number(variant.cost_price).toFixed(2) : '—'}
                                                </span>
                                                <span className="font-medium">
                                                    Sell: {variant.selling_price ? Number(variant.selling_price).toFixed(2) : '—'}
                                                </span>
                                                <span
                                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${
                                                        variant.is_active
                                                            ? 'bg-green-100 text-green-800'
                                                            : 'bg-gray-100 text-gray-800'
                                                    }`}
                                                >
                                                    {variant.is_active ? 'Active' : 'Inactive'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        {canUpdate && (
                                            <Link
                                                href={variantsEdit.url({ product: product.id, variant: variant.id })}
                                                className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                                                title="Edit variant"
                                            >
                                                <Edit className="size-4" />
                                            </Link>
                                        )}
                                        {canUpdate && (
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleDelete(variant.id)}
                                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                title="Delete variant"
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <ConfirmDialog
                    isOpen={deleteVariantId !== null}
                    onClose={() => setDeleteVariantId(null)}
                    onConfirm={confirmDelete}
                    title="Delete variant"
                    description="Are you sure you want to delete this variant? This action cannot be undone."
                    confirmText="Delete"
                    variant="destructive"
                />
            </div>
        </>
    );
}

ProductVariantsIndex.layout = {
    breadcrumbs: [
        { title: 'Products', href: productsIndex.url() },
        { title: 'Variants', href: '' },
    ],
};