<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ProductVariantController extends Controller
{
    public function index(Request $request, Product $product): Response
    {
        $this->ensureProductBelongsToTenant($request, $product);

        $variants = $product->variants()->latest()->get()->map(fn (ProductVariant $variant) => [
            'id' => $variant->id,
            'name' => $variant->name,
            'sku' => $variant->sku,
            'barcode' => $variant->barcode,
            'cost_price' => $variant->cost_price ? number_format((float) $variant->cost_price, 4, '.', '') : null,
            'selling_price' => $variant->selling_price ? number_format((float) $variant->selling_price, 4, '.', '') : null,
            'image_path' => $variant->image_path,
            'is_active' => $variant->is_active,
            'created_at' => $variant->created_at?->toDateTimeString(),
        ]);

        return Inertia::render('products/variants/index', [
            'product' => [
                'id' => $product->id,
                'name' => $product->name,
            ],
            'variants' => $variants,
        ]);
    }

    public function create(Request $request, Product $product): Response
    {
        $this->ensureProductBelongsToTenant($request, $product);

        return Inertia::render('products/variants/create', [
            'product' => [
                'id' => $product->id,
                'name' => $product->name,
            ],
        ]);
    }

    public function store(Request $request, Product $product): RedirectResponse
    {
        $this->ensureProductBelongsToTenant($request, $product);

        $validated = $this->validateVariant($request, $product);

        $product->variants()->create([
            ...$validated,
            'tenant_id' => $product->tenant_id,
        ]);

        return redirect()->route('products.variants.index', $product)
            ->with('success', 'Product variant created successfully.');
    }

    public function edit(Request $request, Product $product, ProductVariant $variant): Response
    {
        $this->ensureProductBelongsToTenant($request, $product);

        return Inertia::render('products/variants/edit', [
            'product' => [
                'id' => $product->id,
                'name' => $product->name,
            ],
            'variant' => [
                'id' => $variant->id,
                'name' => $variant->name,
                'sku' => $variant->sku,
                'barcode' => $variant->barcode,
                'cost_price' => $variant->cost_price ? number_format((float) $variant->cost_price, 4, '.', '') : '',
                'selling_price' => $variant->selling_price ? number_format((float) $variant->selling_price, 4, '.', '') : '',
                'image_path' => $variant->image_path,
                'is_active' => $variant->is_active,
            ],
        ]);
    }

    public function update(Request $request, Product $product, ProductVariant $variant): RedirectResponse
    {
        $this->ensureProductBelongsToTenant($request, $product);

        $variant->update($this->validateVariant($request, $product, $variant));

        return redirect()->route('products.variants.index', $product)
            ->with('success', 'Product variant updated successfully.');
    }

    public function destroy(Request $request, Product $product, ProductVariant $variant): RedirectResponse
    {
        $this->ensureProductBelongsToTenant($request, $product);

        $variant->delete();

        return redirect()->route('products.variants.index', $product)
            ->with('success', 'Product variant deleted successfully.');
    }

    private function ensureProductBelongsToTenant(Request $request, Product $product): void
    {
        abort_unless($product->tenant_id === $request->attributes->get('tenant')?->id, 403);
    }

    /**
     * @return array<string, mixed>
     */
    private function validateVariant(Request $request, Product $product, ?ProductVariant $variant = null): array
    {
        $uniqueInTenant = fn () => Rule::unique(ProductVariant::class)
            ->where('tenant_id', $product->tenant_id)
            ->ignore($variant?->id);

        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'sku' => ['nullable', 'string', 'max:100', $uniqueInTenant()],
            'barcode' => ['nullable', 'string', 'max:100', $uniqueInTenant()],
            'cost_price' => ['nullable', 'numeric', 'min:0'],
            'selling_price' => ['nullable', 'numeric', 'min:0'],
            'image_path' => ['nullable', 'string', 'max:255'],
            'is_active' => ['boolean'],
        ]);
    }
}
