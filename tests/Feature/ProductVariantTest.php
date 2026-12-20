<?php

use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Tenant;
use App\Models\User;

use function Pest\Laravel\actingAs;

beforeEach(function () {
    $this->tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    attachUserToTenant($user, $this->tenant);

    actingAs($user)->withSession(['active_tenant_id' => $this->tenant->id]);
});

test('a product editor can manage variants and omit optional fields', function () {
    $product = Product::factory()->for($this->tenant)->create();
    $listing = route('products.variants.index', $product);

    $this->get($listing)->assertOk();
    $this->get(route('products.variants.create', $product))->assertOk();

    $this->post(route('products.variants.store', $product), ['name' => 'Small'])
        ->assertRedirect($listing);

    $variant = $product->variants()->sole();
    expect($variant->tenant_id)->toBe($this->tenant->id)
        ->and($variant->sku)->toBeNull()
        ->and($variant->is_active)->toBeTrue();

    $parameters = [$product, $variant];
    $this->get(route('products.variants.edit', $parameters))->assertOk();

    $this->put(route('products.variants.update', $parameters), ['name' => 'Medium'])
        ->assertRedirect($listing);
    expect($variant->refresh()->name)->toBe('Medium');

    $this->delete(route('products.variants.destroy', $parameters))->assertRedirect($listing);
    $this->assertSoftDeleted($variant);
});

test('variant routes reject products from another tenant', function () {
    $tenant = Tenant::factory()->create();
    $product = Product::factory()->for($tenant)->create();
    $variant = ProductVariant::factory()->for($tenant)->for($product)->create();
    $parameters = [$product, $variant];

    $this->get(route('products.variants.index', $product))->assertForbidden();
    $this->get(route('products.variants.create', $product))->assertForbidden();
    $this->post(route('products.variants.store', $product), ['name' => 'Small'])->assertForbidden();
    $this->get(route('products.variants.edit', $parameters))->assertForbidden();
    $this->put(route('products.variants.update', $parameters), ['name' => 'Medium'])->assertForbidden();
    $this->delete(route('products.variants.destroy', $parameters))->assertForbidden();
});

test('variant routes require the variant to belong to the parent product', function () {
    $product = Product::factory()->for($this->tenant)->create();
    $otherProduct = Product::factory()->for($this->tenant)->create();
    $variant = ProductVariant::factory()->for($this->tenant)->for($otherProduct)->create();
    $parameters = [$product, $variant];

    $this->get(route('products.variants.edit', $parameters))->assertNotFound();
    $this->put(route('products.variants.update', $parameters), ['name' => 'Medium'])->assertNotFound();
    $this->delete(route('products.variants.destroy', $parameters))->assertNotFound();
});

test('variant identifiers are unique within the tenant on create and update', function () {
    $product = Product::factory()->for($this->tenant)->create();
    $variant = ProductVariant::factory()->for($this->tenant)->for($product)->create();
    $sibling = ProductVariant::factory()->for($this->tenant)->for($product)->create();
    $otherProduct = Product::factory()->for($this->tenant)->create();

    $otherTenant = Tenant::factory()->create();
    $otherTenantProduct = Product::factory()->for($otherTenant)->create();
    ProductVariant::factory()->for($otherTenant)->for($otherTenantProduct)->create([
        'sku' => $variant->sku,
        'barcode' => $variant->barcode,
    ]);

    $payload = $variant->only(['name', 'sku', 'barcode']);

    $this->post(route('products.variants.store', $product), $payload)
        ->assertSessionHasErrors(['sku', 'barcode']);
    $this->post(route('products.variants.store', $otherProduct), $payload)
        ->assertSessionHasErrors(['sku', 'barcode']);
    $this->put(route('products.variants.update', [$product, $sibling]), $payload)
        ->assertSessionHasErrors(['sku', 'barcode']);
    $this->put(route('products.variants.update', [$product, $variant]), $payload)
        ->assertRedirect(route('products.variants.index', $product))
        ->assertSessionHasNoErrors();
});

test('variant image paths must fit the database column', function () {
    $product = Product::factory()->for($this->tenant)->create();
    $variant = ProductVariant::factory()->for($this->tenant)->for($product)->create();

    $payload = ['name' => 'Small', 'image_path' => str_repeat('a', 256)];

    $this->post(route('products.variants.store', $product), $payload)
        ->assertSessionHasErrors('image_path');
    $this->put(route('products.variants.update', [$product, $variant]), $payload)
        ->assertSessionHasErrors('image_path');
});
