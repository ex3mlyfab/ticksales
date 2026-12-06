import { useForm } from '@inertiajs/react';
import { Checkbox, Input, Label } from '@/components/ui';
import { Head, usePage } from '@inertiajs/react';
import Heading from '@/components/heading';

import { Button } from '@/components/ui/button';
import Link from '@/components/link';
import { update, index } from '@/routes/products';
import { index as variantsIndex } from '@/routes/products/variants';
import { Package } from 'lucide-react';


interface Product {
    id: string;
    name: string;
    sku: string | null;
    barcode: string | null;
    description: string | null;
    cost_price: number;
    selling_price: number;
    has_variants: boolean;
    track_inventory: boolean;
    alert_quantity: number;
    image_path: string | null;
    is_active: boolean;
    is_storefront_published: boolean;
    category_id: string | null;
    brand_id: string | null;
    unit_id: string | null;
    tax_rate_id: string | null;
    category_name: string | null;
    brand_name: string | null;
    unit_name: string | null;
    tax_rate_name: string | null;
}

interface Props {
    product: Product;
    categories: Array<{ id: string; name: string }>;
    brands: Array<{ id: string; name: string }>;
    units: Array<{ id: string; name: string; abbreviation?: string }>;
    taxRates: Array<{ id: string; name: string }>;
}

export default function ProductEditPage({
    product,
    categories,
    brands,
    units,
    taxRates,
}: Props) {
    const { permissions } = usePage().props as { permissions: string[] };
    const canUpdate = permissions.includes('products.update');

    const form = useForm({
        category_id: product.category_id,
        brand_id: product.brand_id,
        unit_id: product.unit_id,
        tax_rate_id: product.tax_rate_id,
        name: product.name,
        sku: product.sku ?? '',
        barcode: product.barcode ?? '',
        description: product.description ?? '',
        cost_price: String(product.cost_price),
        selling_price: String(product.selling_price),
        has_variants: product.has_variants,
        track_inventory: product.track_inventory,
        alert_quantity: product.alert_quantity,
        image_path: product.image_path ?? '',
        is_active: product.is_active,
        is_storefront_published: product.is_storefront_published,
    });

    return (
        <>
            <Head title="Edit product" />

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Edit product"
                    description="Update the product details."
                />

                <div className="rounded-xl border bg-card p-6 shadow-sm">
                    <form onSubmit={(e) => { e.preventDefault(); form.put(update.url(product.id)); }} className="space-y-6">
                        {(() => { const { processing, errors } = form; return (<>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="grid gap-2">
                                        <Label htmlFor="name">Name *</Label>
                                        <Input
                                            id="name"
                                            name="name"
                                            value={form.data.name}
                                            onChange={(e) =>
                                                form.setData(
                                                    'name',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Product name"
                                            required
                                        />
                                        {errors.name && (
                                            <p className="text-sm text-destructive">
                                                {errors.name}
                                            </p>
                                        )}
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="category_id">
                                            Category
                                        </Label>
                                        <select
                                            id="category_id"
                                            name="category_id"
                                            value={form.data.category_id ?? ''}
                                            onChange={(e) =>
                                                form.setData(
                                                    'category_id',
                                                    e.target.value,
                                                )
                                            }
                                            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                                        >
                                            <option value="">
                                                No category
                                            </option>
                                            {categories.map((cat) => (
                                                <option
                                                    key={cat.id}
                                                    value={cat.id}
                                                >
                                                    {cat.name}
                                                </option>
                                            ))}
                                        </select>
                                        {errors.category_id && (
                                            <p className="text-sm text-destructive">
                                                {errors.category_id}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="grid gap-2">
                                        <Label htmlFor="brand_id">Brand</Label>
                                        <select
                                            id="brand_id"
                                            name="brand_id"
                                            value={form.data.brand_id ?? ''}
                                            onChange={(e) =>
                                                form.setData(
                                                    'brand_id',
                                                    e.target.value,
                                                )
                                            }
                                            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                                        >
                                            <option value="">No brand</option>
                                            {brands.map((brand) => (
                                                <option
                                                    key={brand.id}
                                                    value={brand.id}
                                                >
                                                    {brand.name}
                                                </option>
                                            ))}
                                        </select>
                                        {errors.brand_id && (
                                            <p className="text-sm text-destructive">
                                                {errors.brand_id}
                                            </p>
                                        )}
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="unit_id">Unit</Label>
                                        <select
                                            id="unit_id"
                                            name="unit_id"
                                            value={form.data.unit_id ?? ''}
                                            onChange={(e) =>
                                                form.setData(
                                                    'unit_id',
                                                    e.target.value,
                                                )
                                            }
                                            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                                        >
                                            <option value="">No unit</option>
                                            {units.map((unit) => (
                                                <option
                                                    key={unit.id}
                                                    value={unit.id}
                                                >
                                                    {unit.abbreviation
                                                        ? `${unit.name} (${unit.abbreviation})`
                                                        : unit.name}
                                                </option>
                                            ))}
                                        </select>
                                        {errors.unit_id && (
                                            <p className="text-sm text-destructive">
                                                {errors.unit_id}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="tax_rate_id">
                                        Tax Rate
                                    </Label>
                                    <select
                                        id="tax_rate_id"
                                        name="tax_rate_id"
                                        value={form.data.tax_rate_id ?? ''}
                                        onChange={(e) =>
                                            form.setData(
                                                'tax_rate_id',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                                    >
                                        <option value="">No tax</option>
                                        {taxRates.map((rate) => (
                                            <option
                                                key={rate.id}
                                                value={rate.id}
                                            >
                                                {rate.name}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.tax_rate_id && (
                                        <p className="text-sm text-destructive">
                                            {errors.tax_rate_id}
                                        </p>
                                    )}
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="sku">SKU</Label>
                                    <Input
                                        id="sku"
                                        name="sku"
                                        value={form.data.sku}
                                        onChange={(e) =>
                                            form.setData('sku', e.target.value)
                                        }
                                        placeholder="Optional"
                                    />
                                    {errors.sku && (
                                        <p className="text-sm text-destructive">
                                            {errors.sku}
                                        </p>
                                    )}
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="barcode">Barcode</Label>
                                    <Input
                                        id="barcode"
                                        name="barcode"
                                        value={form.data.barcode}
                                        onChange={(e) =>
                                            form.setData(
                                                'barcode',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Optional"
                                    />
                                    {errors.barcode && (
                                        <p className="text-sm text-destructive">
                                            {errors.barcode}
                                        </p>
                                    )}
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="description">
                                        Description
                                    </Label>
                                    <textarea
                                        id="description"
                                        name="description"
                                        value={form.data.description}
                                        onChange={(e) =>
                                            form.setData(
                                                'description',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Optional product description"
                                        rows={3}
                                        className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                                    />
                                    {errors.description && (
                                        <p className="text-sm text-destructive">
                                            {errors.description}
                                        </p>
                                    )}
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                    <div className="grid gap-2">
                                        <Label htmlFor="cost_price">
                                            Cost Price *
                                        </Label>
                                        <Input
                                            id="cost_price"
                                            name="cost_price"
                                            type="number"
                                            step="0.0001"
                                            min="0"
                                            value={form.data.cost_price}
                                            onChange={(e) =>
                                                form.setData(
                                                    'cost_price',
                                                    e.target.value,
                                                )
                                            }
                                            required
                                        />
                                        {errors.cost_price && (
                                            <p className="text-sm text-destructive">
                                                {errors.cost_price}
                                            </p>
                                        )}
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="selling_price">
                                            Selling Price *
                                        </Label>
                                        <Input
                                            id="selling_price"
                                            name="selling_price"
                                            type="number"
                                            step="0.0001"
                                            min="0"
                                            value={form.data.selling_price}
                                            onChange={(e) =>
                                                form.setData(
                                                    'selling_price',
                                                    e.target.value,
                                                )
                                            }
                                            required
                                        />
                                        {errors.selling_price && (
                                            <p className="text-sm text-destructive">
                                                {errors.selling_price}
                                            </p>
                                        )}
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="alert_quantity">
                                            Alert Quantity
                                        </Label>
                                        <Input
                                            id="alert_quantity"
                                            name="alert_quantity"
                                            type="number"
                                            min="0"
                                            value={form.data.alert_quantity}
                                            onChange={(e) =>
                                                form.setData(
                                                    'alert_quantity',
                                                    Number(e.target.value) || 0,
                                                )
                                            }
                                        />
                                        {errors.alert_quantity && (
                                            <p className="text-sm text-destructive">
                                                {errors.alert_quantity}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-x-6 gap-y-3">
                                <div className="flex items-center space-x-2">
                                    <Checkbox
                                        id="has_variants"
                                        name="has_variants"
                                        checked={form.data.has_variants}
                                        onCheckedChange={(checked) => form.setData('has_variants', checked === true)}
                                    />
                                    <Label
                                        htmlFor="has_variants"
                                        className="text-sm"
                                    >
                                        Has variants
                                    </Label>
                                    {form.data.has_variants && canUpdate && (
                                        <Link
                                            href={variantsIndex.url({ product: product.id })}
                                            className="ml-2 flex items-center gap-1 text-xs text-primary hover:underline"
                                        >
                                            <Package className="size-3" />
                                            Manage variants
                                        </Link>
                                    )}
                                </div>

                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="track_inventory"
                                            name="track_inventory"
                                            checked={form.data.track_inventory}
                                            onCheckedChange={(checked) => form.setData('track_inventory', checked === true)}
                                        />
                                        <Label
                                            htmlFor="track_inventory"
                                            className="text-sm"
                                        >
                                            Track inventory
                                        </Label>
                                    </div>

                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="is_active"
                                            name="is_active"
                                            checked={form.data.is_active}
                                            onCheckedChange={(checked) => form.setData('is_active', checked === true)}
                                        />
                                        <Label
                                            htmlFor="is_active"
                                            className="text-sm"
                                        >
                                            Active
                                        </Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="is_storefront_published"
                                            name="is_storefront_published"
                                            checked={form.data.is_storefront_published}
                                            onCheckedChange={(checked) => form.setData('is_storefront_published', checked === true)}
                                        />
                                        <Label
                                            htmlFor="is_storefront_published"
                                            className="text-sm"
                                        >
                                            Publish in online store
                                        </Label>
                                    </div>
                                </div>

                                <div className="flex gap-2">
                                    <Button type="submit" disabled={processing}>
                                        Update Product
                                    </Button>
                                    <Link
                                        href={index.url()}
                                        className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted"
                                    >
                                        Cancel
                                    </Link>
                                </div>
                            </>); })()}
                    </form>
                </div>
            </div>
        </>
    );
}
