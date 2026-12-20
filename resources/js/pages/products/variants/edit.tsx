import { Head, setLayoutProps, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from '@/components/link';
import { ChevronRight } from 'lucide-react';
import { index as productsIndex } from '@/routes/products';
import {
    index as variantsIndex,
    update as variantsUpdate,
} from '@/routes/products/variants';

type Props = {
    product: {
        id: string;
        name: string;
    };
    variant: {
        id: string;
        name: string;
        sku: string | null;
        barcode: string | null;
        cost_price: string;
        selling_price: string;
        image_path: string | null;
        is_active: boolean;
    };
};

export default function ProductVariantEditPage({ product, variant }: Props) {
    setLayoutProps({
        breadcrumbs: [
            { title: 'Products', href: productsIndex.url() },
            { title: 'Variants', href: variantsIndex.url({ product: product.id }) },
            { title: 'Edit Variant', href: '' },
        ],
    });

    const form = useForm({
        name: variant.name,
        sku: variant.sku ?? '',
        barcode: variant.barcode ?? '',
        cost_price: variant.cost_price,
        selling_price: variant.selling_price,
        image_path: variant.image_path ?? '',
        is_active: variant.is_active,
    });

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.put(variantsUpdate.url({ product: product.id, variant: variant.id }), {
            preserveScroll: true,
        });
    }

    return (
        <>
            <Head title={`Edit Variant - ${product.name}`} />

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Edit Variant"
                    description={`Update variant details for ${product.name}`}
                />

                <div className="rounded-xl border bg-card p-6 shadow-sm">
                    <form onSubmit={submit} className="space-y-6">
                        {(() => {
                            const { processing, errors } = form;
                            return (
                                <>
                                    <Link
                                        href={variantsIndex.url({ product: product.id })}
                                        className="text-sm text-muted-foreground hover:underline flex items-center gap-1"
                                    >
                                        <ChevronRight className="size-4 rotate-180" />
                                        Back to Variants
                                    </Link>

                                    <div className="grid gap-2">
                                        <Label htmlFor="name">Name *</Label>
                                        <Input
                                            id="name"
                                            name="name"
                                            value={form.data.name}
                                            onChange={(e) => form.setData('name', e.target.value)}
                                            placeholder="e.g., Large, Red, 500g"
                                            required
                                            autoFocus
                                        />
                                        <InputError message={errors.name} />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="sku">SKU</Label>
                                        <Input
                                            id="sku"
                                            name="sku"
                                            value={form.data.sku}
                                            onChange={(e) => form.setData('sku', e.target.value)}
                                            placeholder="Optional variant SKU"
                                            maxLength={100}
                                        />
                                        <InputError message={errors.sku} />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="barcode">Barcode</Label>
                                        <Input
                                            id="barcode"
                                            name="barcode"
                                            value={form.data.barcode}
                                            onChange={(e) => form.setData('barcode', e.target.value)}
                                            placeholder="Optional barcode"
                                            maxLength={100}
                                        />
                                        <InputError message={errors.barcode} />
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="cost_price">Cost Price</Label>
                                            <Input
                                                id="cost_price"
                                                name="cost_price"
                                                type="number"
                                                step="0.0001"
                                                min="0"
                                                value={form.data.cost_price}
                                                onChange={(e) => form.setData('cost_price', e.target.value)}
                                                placeholder="0.0000"
                                            />
                                            <InputError message={errors.cost_price} />
                                        </div>

                                        <div className="grid gap-2">
                                            <Label htmlFor="selling_price">Selling Price</Label>
                                            <Input
                                                id="selling_price"
                                                name="selling_price"
                                                type="number"
                                                step="0.0001"
                                                min="0"
                                                value={form.data.selling_price}
                                                onChange={(e) => form.setData('selling_price', e.target.value)}
                                                placeholder="0.0000"
                                            />
                                            <InputError message={errors.selling_price} />
                                        </div>
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="image_path">Image URL</Label>
                                        <Input
                                            id="image_path"
                                            name="image_path"
                                            value={form.data.image_path}
                                            onChange={(e) => form.setData('image_path', e.target.value)}
                                            placeholder="Optional image URL"
                                            maxLength={500}
                                        />
                                        <InputError message={errors.image_path} />
                                    </div>

                                    <div className="flex items-center space-x-2">
                                        <input
                                            type="checkbox"
                                            id="is_active"
                                            name="is_active"
                                            checked={form.data.is_active}
                                            onChange={(e) => form.setData('is_active', e.target.checked)}
                                            className="rounded border-gray-300 text-primary focus:ring-primary"
                                        />
                                        <Label htmlFor="is_active" className="text-sm cursor-pointer">
                                            Active
                                        </Label>
                                    </div>

                                    <div className="flex gap-2 border-t pt-6">
                                        <Button type="submit" disabled={processing} className="flex-1">
                                            {processing ? 'Saving...' : 'Save Changes'}
                                        </Button>
                                        <Link
                                            href={variantsIndex.url({ product: product.id })}
                                            className="flex-1 rounded-md border px-4 py-2 text-sm font-medium text-center hover:bg-muted"
                                        >
                                            Cancel
                                        </Link>
                                    </div>
                                </>
                            );
                        })()}
                    </form>
                </div>
            </div>
        </>
    );
}
