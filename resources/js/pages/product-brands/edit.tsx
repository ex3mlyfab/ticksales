import { useForm } from '@inertiajs/react';
import { Head } from '@inertiajs/react';
import Heading from '@/components/heading';
import { Input, Label, Checkbox } from '@/components/ui';
import { update } from '@/routes/product-brands';


export default function ProductBrandEditPage({
    brand,
}: {
    brand: { id: string; name: string; is_active: boolean };
}) {
    const { data, setData, put, processing, errors } = useForm({
        name: brand.name,
        is_active: brand.is_active,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        put(update.url(brand.id));
    };

    return (
        <>
            <Head title="Edit product brand" />

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Edit product brand"
                    description="Update the product brand details."
                />

                <form onSubmit={(e) => { e.preventDefault(); handleSubmit(e); }}>
                    <div className="space-y-4 rounded-xl border bg-card p-6 shadow-sm">
                        <div className="space-y-1.5">
                            <Label htmlFor="name">Name</Label>
                            <Input
                                id="name"
                                value={data.name}
                                onChange={(e) =>
                                    setData('name', e.target.value)
                                }
                                placeholder="Enter brand name"
                                className={errors.name ? 'border-destructive' : ''}
                            />
                            {errors.name && (
                                <p className="text-sm text-destructive">
                                    {errors.name}
                                </p>
                            )}
                        </div>

                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="is_active"
                                checked={data.is_active}
                                onCheckedChange={(checked) =>
                                    setData('is_active', checked === true)
                                }
                            />
                            <Label htmlFor="is_active">Active</Label>
                        </div>

                        <div className="flex justify-end space-x-2">
                            <button
                                type="button"
                                onClick={() => window.history.back()}
                                className="rounded-md border bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={processing}
                                className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                            >
                                {processing ? 'Saving...' : 'Save'}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </>
    );
}

ProductBrandEditPage.layout = {
    breadcrumbs: [
        {
            title: 'Product brands',
            href: '/product-brands',
        },
        {
            title: 'Edit',
        },
    ],
};
