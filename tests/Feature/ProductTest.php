<?php

use App\Models\Product;
use App\Models\ProductBrand;
use App\Models\ProductCategory;
use App\Models\ProductUnit;
use App\Models\TaxRate;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\get;

test('product creation and editing require a unique name within the current tenant', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $product = Product::factory()->create(['tenant_id' => $tenant->id, 'name' => 'Original']);
    Product::factory()->create(['tenant_id' => $tenant->id, 'name' => 'Taken']);
    Product::factory()->create(['name' => 'Shared']);
    Product::factory()->create(['name' => 'Shared at creation']);

    attachUserToTenant($user, $tenant);
    actingAs($user)->withSession(['active_tenant_id' => $tenant->id]);

    $details = [
        'cost_price' => 1,
        'selling_price' => 2,
        'has_variants' => false,
        'track_inventory' => true,
        'alert_quantity' => 0,
        'is_active' => true,
    ];

    $this->post(route('products.store'), [...$details, 'name' => 'Taken'])
        ->assertSessionHasErrors('name');
    $this->put(route('products.update', $product), [...$details, 'name' => 'Taken'])
        ->assertSessionHasErrors('name');
    $this->put(route('products.update', $product), [...$details, 'name' => 'Original'])
        ->assertSessionHasNoErrors();
    $this->put(route('products.update', $product), [...$details, 'name' => 'Shared'])
        ->assertSessionHasNoErrors();
    $this->post(route('products.store'), [...$details, 'name' => 'Shared at creation'])
        ->assertSessionHasNoErrors();

    expect($product->fresh()->name)->toBe('Shared');
    $this->assertDatabaseHas('products', ['tenant_id' => $tenant->id, 'name' => 'Shared at creation']);
});

test('the database rejects duplicate product names within a tenant even after soft deletion', function () {
    $product = Product::factory()->create(['name' => 'Reserved']);
    Product::factory()->create(['name' => $product->name]);
    $product->delete();

    expect(fn () => Product::factory()->create(['tenant_id' => $product->tenant_id, 'name' => $product->name]))
        ->toThrow(UniqueConstraintViolationException::class);
});

test('unauthenticated users cannot access products', function () {
    get('/products')->assertRedirect('/login');
});

test('authenticated users can view products index', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();

    attachUserToTenant($user, $tenant);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get(route('products.index'))
        ->assertOk();
});

test('the create product page lists only active brands and units', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    ProductBrand::factory()->create(['tenant_id' => $tenant->id, 'name' => 'Acme']);
    ProductUnit::factory()->create(['tenant_id' => $tenant->id, 'name' => 'Kilogram']);
    ProductBrand::factory()->create(['tenant_id' => $tenant->id, 'name' => 'Inactive Brand', 'is_active' => false]);
    ProductUnit::factory()->create(['tenant_id' => $tenant->id, 'name' => 'Inactive Unit', 'is_active' => false]);

    attachUserToTenant($user, $tenant);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get(route('products.create'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('products/create')
            ->has('brands', 1)
            ->where('brands.0.name', 'Acme')
            ->has('units', 1)
            ->where('units.0.name', 'Kilogram'));
});

test('the edit product page lists only active brands and units', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    ProductBrand::factory()->create(['tenant_id' => $tenant->id, 'name' => 'Acme']);
    ProductUnit::factory()->create(['tenant_id' => $tenant->id, 'name' => 'Kilogram']);
    ProductBrand::factory()->create(['tenant_id' => $tenant->id, 'name' => 'Inactive Brand', 'is_active' => false]);
    ProductUnit::factory()->create(['tenant_id' => $tenant->id, 'name' => 'Inactive Unit', 'is_active' => false]);

    $product = Product::factory()->create(['tenant_id' => $tenant->id]);

    attachUserToTenant($user, $tenant);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get(route('products.edit', $product->id))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('products/edit')
            ->has('brands', 1)
            ->where('brands.0.name', 'Acme')
            ->has('units', 1)
            ->where('units.0.name', 'Kilogram'));
});

test('authenticated users can create a product', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $category = ProductCategory::factory()->create(['tenant_id' => $tenant->id]);
    $brand = ProductBrand::factory()->create(['tenant_id' => $tenant->id]);
    $unit = ProductUnit::factory()->create(['tenant_id' => $tenant->id]);
    $taxRate = TaxRate::factory()->create(['tenant_id' => $tenant->id]);

    attachUserToTenant($user, $tenant);

    $response = actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->post('/products', [
            'tenant_id' => $tenant->id,
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'unit_id' => $unit->id,
            'tax_rate_id' => $taxRate->id,
            'name' => 'Blue Widget',
            'sku' => 'BW-001',
            'barcode' => '1234567890123',
            'description' => 'A public blue widget',
            'cost_price' => 10.5,
            'selling_price' => 19.99,
            'has_variants' => false,
            'track_inventory' => true,
            'alert_quantity' => 5,
            'is_active' => true,
            'is_storefront_published' => true,
        ]);

    $response->assertRedirect(route('products.index'));

    $product = Product::query()->where('name', 'Blue Widget')->first();

    expect($product)->not->toBeNull();
    expect($product->tenant_id)->toBe($tenant->id);
    expect($product->category_id)->toBe($category->id);
    expect($product->brand_id)->toBe($brand->id);
    expect($product->unit_id)->toBe($unit->id);
    expect($product->tax_rate_id)->toBe($taxRate->id);
    expect($product->sku)->toBe('BW-001');
    expect($product->selling_price)->toBe('19.9900');
    expect($product->track_inventory)->toBeTrue();
    expect($product->alert_quantity)->toBe(5);
    expect($product->is_active)->toBeTrue();
    expect($product->is_storefront_published)->toBeTrue();
});

test('published products cannot be created without valid storefront content or pricing', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    attachUserToTenant($user, $tenant);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->post('/products', [
            'tenant_id' => $tenant->id,
            'name' => 'Invalid product',
            'description' => '',
            'cost_price' => 10,
            'selling_price' => 0,
            'has_variants' => false,
            'track_inventory' => false,
            'alert_quantity' => 0,
            'is_active' => true,
            'is_storefront_published' => true,
        ])
        ->assertSessionHasErrors(['description', 'selling_price']);
});

test('published variant products cannot be created without variants', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    attachUserToTenant($user, $tenant);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->post('/products', [
            'tenant_id' => $tenant->id,
            'name' => 'Variant product',
            'description' => 'A public variant product',
            'cost_price' => 10,
            'selling_price' => 0,
            'has_variants' => true,
            'track_inventory' => false,
            'alert_quantity' => 0,
            'is_active' => true,
            'is_storefront_published' => true,
        ])
        ->assertSessionHasErrors(['is_storefront_published']);
});

test('product image paths must remain within public storage paths', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    attachUserToTenant($user, $tenant);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->post('/products', [
            'tenant_id' => $tenant->id,
            'name' => 'Unsafe image product',
            'description' => 'A product with an invalid image path',
            'cost_price' => 10,
            'selling_price' => 20,
            'has_variants' => false,
            'track_inventory' => false,
            'alert_quantity' => 0,
            'is_active' => true,
            'image_path' => '../private/secret.jpg',
        ])
        ->assertSessionHasErrors(['image_path']);
});

test('authenticated users can update a product', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $category = ProductCategory::factory()->create(['tenant_id' => $tenant->id]);

    attachUserToTenant($user, $tenant);

    $product = Product::factory()->create([
        'tenant_id' => $tenant->id,
        'name' => 'Old Product',
        'sku' => 'OLD-001',
    ]);

    $productId = $product->id;

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->put('/products/'.$productId, [
            'tenant_id' => $tenant->id,
            'category_id' => $category->id,
            'name' => 'New Product',
            'sku' => 'NEW-001',
            'description' => 'A public product description',
            'cost_price' => 12,
            'selling_price' => 24,
            'has_variants' => false,
            'track_inventory' => true,
            'alert_quantity' => 3,
            'is_active' => true,
            'is_storefront_published' => true,
        ])
        ->assertRedirect(route('products.index'));

    $product->refresh();

    expect($product->name)->toBe('New Product');
    expect($product->sku)->toBe('NEW-001');
    expect($product->category_id)->toBe($category->id);
    expect($product->selling_price)->toBe('24.0000');
    expect($product->alert_quantity)->toBe(3);
    expect($product->is_storefront_published)->toBeTrue();

    $this->assertDatabaseHas('audit_logs', [
        'tenant_id' => $tenant->id,
        'event' => 'product.storefront_published',
        'auditable_type' => Product::class,
        'auditable_id' => $product->id,
    ]);
});

test('updating a product without the storefront field preserves its publication state', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $product = Product::factory()->create([
        'tenant_id' => $tenant->id,
        'is_storefront_published' => true,
    ]);

    attachUserToTenant($user, $tenant);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->put('/products/'.$product->id, [
            'tenant_id' => $tenant->id,
            'name' => $product->name,
            'sku' => $product->sku,
            'cost_price' => $product->cost_price,
            'selling_price' => $product->selling_price,
            'has_variants' => false,
            'track_inventory' => true,
            'alert_quantity' => 3,
            'is_active' => true,
        ])
        ->assertRedirect(route('products.index'));

    expect($product->refresh()->is_storefront_published)->toBeTrue();
});

test('authenticated users can delete a product', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();

    attachUserToTenant($user, $tenant);

    $product = Product::factory()->create([
        'tenant_id' => $tenant->id,
    ]);

    $productId = $product->id;

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->delete('/products/'.$productId)
        ->assertRedirect(route('products.index'));

    $foundProduct = Product::query()->withTrashed()->find($productId);

    expect($foundProduct)->not->toBeNull();
    expect($foundProduct->trashed())->toBeTrue();
});

test('users cannot access other tenants products', function () {
    $tenant = Tenant::factory()->create();
    $otherTenant = Tenant::factory()->create();
    $user = User::factory()->create();

    attachUserToTenant($user, $tenant);

    $otherProduct = Product::factory()->create([
        'tenant_id' => $otherTenant->id,
    ]);

    $otherProductId = $otherProduct->id;

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/products/'.$otherProductId.'/edit')
        ->assertStatus(403);
});

test('users cannot update other tenants products', function () {
    $tenant = Tenant::factory()->create();
    $otherTenant = Tenant::factory()->create();
    $user = User::factory()->create();

    attachUserToTenant($user, $tenant);

    $otherProduct = Product::factory()->create([
        'tenant_id' => $otherTenant->id,
        'name' => 'Keep Me',
    ]);

    $otherProductId = $otherProduct->id;

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->put('/products/'.$otherProductId, [
            'tenant_id' => $tenant->id,
            'name' => 'Hijacked',
            'cost_price' => 1,
            'selling_price' => 2,
            'has_variants' => false,
            'track_inventory' => true,
            'alert_quantity' => 0,
            'is_active' => true,
        ])
        ->assertStatus(403);

    $otherProduct->refresh();

    expect($otherProduct->name)->toBe('Keep Me');
});

test('users cannot delete other tenants products', function () {
    $tenant = Tenant::factory()->create();
    $otherTenant = Tenant::factory()->create();
    $user = User::factory()->create();

    attachUserToTenant($user, $tenant);

    $otherProduct = Product::factory()->create([
        'tenant_id' => $otherTenant->id,
    ]);

    $otherProductId = $otherProduct->id;

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->delete('/products/'.$otherProductId)
        ->assertStatus(403);

    expect(Product::query()->withTrashed()->find($otherProductId)?->trashed())->toBeFalse();
});
