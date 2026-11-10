<?php

use App\Models\Branch;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\SalePayment;
use App\Models\Tenant;
use App\Models\User;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\get;

test('sales routes redirect guests to login', function () {
    get('/sales')->assertRedirect('/login');

    $sale = Sale::factory()->create();

    get('/sales/'.$sale->id)->assertRedirect('/login');
    get('/sales/'.$sale->id.'/receipt')->assertRedirect('/login');
});

/**
 * Create a sale with a single line item and a cash payment for the tenant.
 */
function makeSale(
    Tenant $tenant,
    Branch $branch,
    User $cashier,
    array $overrides = [],
): Sale {
    $method = PaymentMethod::query()->firstOrCreate(
        ['tenant_id' => $tenant->id, 'name' => 'Cash'],
        [
            'type' => 'cash',
            'is_active' => true,
            'sort_order' => 1,
        ],
    );

    $sale = Sale::query()->create([
        'tenant_id' => $tenant->id,
        'branch_id' => $branch->id,
        'reference_no' => 'SALE-LIST-'.fake()->unique()->numerify('####'),
        'idempotency_key' => fake()->uuid(),
        'status' => 'completed',
        'subtotal' => '100.0000',
        'discount_amount' => '0.0000',
        'tax_amount' => '0.0000',
        'total_amount' => '100.0000',
        'paid_amount' => '100.0000',
        'change_amount' => '0.0000',
        'outstanding_amount' => '0.0000',
        'sold_by' => $cashier->getKey(),
        'sold_at' => now(),
        ...$overrides,
    ]);

    SaleItem::query()->create([
        'sale_id' => $sale->id,
        'product_id' => Product::factory()->create(['tenant_id' => $tenant->id])->id,
        'name' => 'Item',
        'sku' => 'ITEM-001',
        'quantity' => '1.0000',
        'unit_price' => '100.0000',
        'cost_price' => '50.0000',
        'discount_amount' => '0.0000',
        'tax_amount' => '0.0000',
        'tax_rate' => '0.0000',
        'total_amount' => '100.0000',
    ]);

    SalePayment::query()->create([
        'sale_id' => $sale->id,
        'payment_method_id' => $method->id,
        'amount' => '100.0000',
        'reference' => null,
    ]);

    return $sale;
}

test('sales index renders for an authenticated tenant user', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $branch = Branch::factory()->create(['tenant_id' => $tenant->id]);

    attachUserToTenant($user, $tenant);

    makeSale($tenant, $branch, $user);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/sales')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('sales/index')
            ->has('sales.data', 1)
            ->where('sales.total', 1));
});

test('sales index is scoped to the active tenant', function () {
    $tenant = Tenant::factory()->create();
    $otherTenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $branch = Branch::factory()->create(['tenant_id' => $tenant->id]);
    $otherBranch = Branch::factory()->create(['tenant_id' => $otherTenant->id]);

    attachUserToTenant($user, $tenant);

    makeSale($tenant, $branch, $user);
    makeSale($otherTenant, $otherBranch, $user);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/sales')
        ->assertOk()
        ->assertInertia(fn ($page) => $page->has('sales.data', 1));
});

test('sales index filters by status', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $branch = Branch::factory()->create(['tenant_id' => $tenant->id]);

    attachUserToTenant($user, $tenant);

    makeSale($tenant, $branch, $user);
    makeSale($tenant, $branch, $user, ['status' => 'refunded']);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/sales?status=refunded')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('sales.data', 1)
            ->where('sales.data.0.status', 'refunded'));
});

test('sales index filters by branch', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $branchA = Branch::factory()->create(['tenant_id' => $tenant->id, 'name' => 'Main']);
    $branchB = Branch::factory()->create(['tenant_id' => $tenant->id, 'name' => 'Annex']);

    attachUserToTenant($user, $tenant);

    makeSale($tenant, $branchA, $user);
    makeSale($tenant, $branchB, $user);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/sales?branch_id='.$branchA->id)
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('sales.data', 1)
            ->where('sales.data.0.branch_name', 'Main'));
});

test('sales index searches by reference number', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $branch = Branch::factory()->create(['tenant_id' => $tenant->id]);

    attachUserToTenant($user, $tenant);

    $sale = makeSale($tenant, $branch, $user);
    makeSale($tenant, $branch, $user);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/sales?search='.$sale->reference_no)
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('sales.data', 1)
            ->where('sales.data.0.reference_no', $sale->reference_no));
});

test('sales index filters by date range', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $branch = Branch::factory()->create(['tenant_id' => $tenant->id]);

    attachUserToTenant($user, $tenant);

    makeSale($tenant, $branch, $user, ['sold_at' => now()->subDays(10)]);
    makeSale($tenant, $branch, $user);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/sales?from='.now()->startOfDay()->toDateString())
        ->assertOk()
        ->assertInertia(fn ($page) => $page->has('sales.data', 1));
});

test('sales index filters by payment method', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $branch = Branch::factory()->create(['tenant_id' => $tenant->id]);

    attachUserToTenant($user, $tenant);

    makeSale($tenant, $branch, $user);

    $method = PaymentMethod::query()->first();

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/sales?payment_method_id='.$method->id)
        ->assertOk()
        ->assertInertia(fn ($page) => $page->has('sales.data', 1));
});

test('sales index orders by total amount ascending', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $branch = Branch::factory()->create(['tenant_id' => $tenant->id]);

    attachUserToTenant($user, $tenant);

    $cheap = makeSale($tenant, $branch, $user, ['total_amount' => '50.0000', 'subtotal' => '50.0000', 'paid_amount' => '50.0000']);
    makeSale($tenant, $branch, $user, ['total_amount' => '500.0000', 'subtotal' => '500.0000', 'paid_amount' => '500.0000']);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/sales?sort=total_amount&direction=asc')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('sales.data.0.reference_no', $cheap->reference_no)
            ->where('sales.data.0.total_amount', 50));
});

test('sales index paginates the results', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $branch = Branch::factory()->create(['tenant_id' => $tenant->id]);

    attachUserToTenant($user, $tenant);

    for ($i = 0; $i < 25; $i++) {
        makeSale($tenant, $branch, $user);
    }

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/sales?per_page=10')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('sales.data', 10)
            ->where('sales.total', 25)
            ->where('sales.per_page', 10));
});

test('sales show renders the sale details', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $branch = Branch::factory()->create(['tenant_id' => $tenant->id]);

    attachUserToTenant($user, $tenant);

    $sale = makeSale($tenant, $branch, $user);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/sales/'.$sale->id)
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('sales/show')
            ->where('sale.reference_no', $sale->reference_no)
            ->has('sale.items', 1)
            ->has('sale.payments', 1));
});

test('sales show hides a sale from another tenant', function () {
    $tenant = Tenant::factory()->create();
    $otherTenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $otherBranch = Branch::factory()->create(['tenant_id' => $otherTenant->id]);

    attachUserToTenant($user, $tenant);

    $sale = makeSale($otherTenant, $otherBranch, $user);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/sales/'.$sale->id)
        ->assertNotFound();
});

test('sales receipt reprints a receipt for the sale', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $branch = Branch::factory()->create(['tenant_id' => $tenant->id]);

    attachUserToTenant($user, $tenant);

    $sale = makeSale($tenant, $branch, $user);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/sales/'.$sale->id.'/receipt')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('pos/receipt')
            ->where('sale.reference_no', $sale->reference_no));
});

test('sales receipt hides a sale from another tenant', function () {
    $tenant = Tenant::factory()->create();
    $otherTenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $otherBranch = Branch::factory()->create(['tenant_id' => $otherTenant->id]);

    attachUserToTenant($user, $tenant);

    $sale = makeSale($otherTenant, $otherBranch, $user);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/sales/'.$sale->id.'/receipt')
        ->assertNotFound();
});

test('sales index rejects an invalid sort column', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();

    attachUserToTenant($user, $tenant);

    actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/sales?sort=id&direction=asc')
        ->assertSessionHasErrors('sort');
});
