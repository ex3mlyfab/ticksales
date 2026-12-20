import { Form, Head } from '@inertiajs/react';
import { Download } from 'lucide-react';
import Heading from '@/components/heading';
import Link from '@/components/link';
import { Input, Label } from '@/components/ui';
import { Button } from '@/components/ui/button';
import { index } from '@/routes/products';
import { create, relationships, store, template } from '@/routes/products/import';

export default function ProductImportPage({ maxRows }: { maxRows: number }) {
    return (
        <div className="mx-auto w-full max-w-3xl space-y-6">
            <Head title="Import products" />

            <div className="flex flex-wrap items-start justify-between gap-3">
                <Heading
                    variant="small"
                    title="Import products"
                    description="Add products to your catalogue from an Excel or CSV file."
                />
                <Button variant="outline" asChild>
                    <Link href={index.url()}>Back to products</Link>
                </Button>
            </div>

            <section className="space-y-4 rounded-xl border bg-card p-6 shadow-sm">
                <h2 className="text-lg font-semibold">Download a template</h2>
                <div className="flex flex-wrap gap-2">
                    <Button asChild>
                        <a href={template.url('xlsx')} download>
                            <Download aria-hidden="true" />
                            Excel template
                        </a>
                    </Button>
                    <Button variant="outline" asChild>
                        <a href={template.url('csv')} download>CSV template</a>
                    </Button>
                    <Button variant="outline" asChild>
                        <a href={relationships.url()} download>Relationships CSV</a>
                    </Button>
                </div>
                <ol className="list-decimal space-y-3 pl-5 text-sm text-muted-foreground">
                    <li>
                        Keep the header row and add one product per row in the
                        Products sheet or CSV. Fill in name, cost_price and
                        selling_price. Enter prices without currency symbols or
                        thousands separators, using a period and up to four
                        decimal places.
                    </li>
                    <li>
                        To assign a category, brand, unit or tax rate, copy its ID
                        from the Relationships sheet or Relationships CSV into the
                        column shown beside its name. Leave unused relationship
                        columns blank.
                    </li>
                    <li>
                        Product names must be unique within your workspace. SKU
                        and barcode are optional and must also be unique. Keep
                        SKUs and barcodes as text to preserve leading zeros. For
                        track_inventory and is_active, use 1 for yes or 0 for no.
                        Both default to yes. Alert quantity defaults to zero.
                    </li>
                    <li>
                        Save the file as .xlsx or comma-separated UTF-8 .csv.
                        Use plain values and keep the Excel sheet named Products.
                        Each file can contain up to {maxRows.toLocaleString()}{' '}
                        products and must be 2 MB or smaller.
                    </li>
                </ol>
                <p className="text-sm text-muted-foreground">
                    Imports create new, unpublished products. You can configure
                    variants, stock, and storefront publication after import.
                </p>
            </section>

            <section className="space-y-4 rounded-xl border bg-card p-6 shadow-sm">
                <h2 className="text-lg font-semibold">Upload your file</h2>
                <p id="import-help" className="text-sm text-muted-foreground">
                    If a row has an error, the whole upload is rolled back.
                    Correct the reported row and upload the file again.
                </p>
                <Form action={store()} resetOnSuccess className="space-y-4">
                    {({ errors, processing }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="product-import-file">Product file</Label>
                                <Input
                                    id="product-import-file"
                                    name="file"
                                    type="file"
                                    accept=".csv,.xlsx"
                                    aria-describedby={errors.file ? 'import-help import-error' : 'import-help'}
                                    aria-invalid={Boolean(errors.file)}
                                    disabled={processing}
                                    required
                                />
                                {errors.file && (
                                    <p id="import-error" role="alert" className="text-sm text-destructive">
                                        {errors.file}
                                    </p>
                                )}
                            </div>
                            <Button type="submit" disabled={processing}>
                                {processing ? 'Importing…' : 'Import products'}
                            </Button>
                        </>
                    )}
                </Form>
            </section>
        </div>
    );
}

ProductImportPage.layout = {
    breadcrumbs: [
        { title: 'Products', href: index.url() },
        { title: 'Import products', href: create.url() },
    ],
};
