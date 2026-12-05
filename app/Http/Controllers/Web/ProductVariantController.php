<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProductVariantController extends Controller
{
    public function index(Product $product): Response
    {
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

    public function create(Product $product): Response
    {
        return Inertia::render('products/variants/create', [
            'product' => [
                'id' => $product->id,
                'name' => $product->name,
            ],
        ]);
    }

    public function store(Request $request, Product $product): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'sku' => ['nullable', 'string', 'max:100', 'unique:product_variants,sku,'.$product->id.',product_id'],
            'barcode' => ['nullable', 'string', 'max:100', 'unique:product_variants,barcode,'.$product->id.',product_id'],
            'cost_price' => ['nullable', 'numeric', 'min:0'],
            'selling_price' => ['nullable', 'numeric', 'min:0'],
            'image_path' => ['nullable', 'string', 'max:500'],
            'is_active' => ['boolean'],
        ]);

        $product->variants()->create([
            'tenant_id' => $product->tenant_id,
            'product_id' => $product->id,
            'name' => $validated['name'],
            'sku' => $validated['sku'],
            'barcode' => $validated['barcode'],
            'cost_price' => $validated['cost_price'],
            'selling_price' => $validated['selling_price'],
            'image_path' => $validated['image_path'],
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return redirect()->route('products.variants.index', $product)
            ->with('success', 'Product variant created successfully.');
    }

    public function edit(Product $product, ProductVariant $variant): Response
    {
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
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'sku' => ['nullable', 'string', 'max:100', 'unique:product_variants,sku,'.$variant->id],
            'barcode' => ['nullable', 'string', 'max:100', 'unique:product_variants,barcode,'.$variant->id],
            'cost_price' => ['nullable', 'numeric', 'min:0'],
            'selling_price' => ['nullable', 'numeric', 'min:0'],
            'image_path' => ['nullable', 'string', 'max:500'],
            'is_active' => ['boolean'],
        ]);

        $variant->update($validated);

        return redirect()->route('products.variants.index', $product)
            ->with('success', 'Product variant updated successfully.');
    }

    public function destroy(Product $product, ProductVariant $variant): RedirectResponse
    {
        $variant->delete();

        return redirect()->route('products.variants.index', $product)
            ->with('success', 'Product variant deleted successfully.');
    }
}
