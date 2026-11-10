<?php

use App\Models\Branch;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\Register;
use App\Models\RegisterSession;
use App\Models\Tenant;
use App\Models\User;

test('pos index returns the open register session to the page', function () {
    $tenant = Tenant::factory()->create();
    $user = User::factory()->create();
    $branch = Branch::factory()->create(['tenant_id' => $tenant->id]);
    $register = Register::factory()->create(['tenant_id' => $tenant->id, 'branch_id' => $branch->id]);
    $product = Product::factory()->create(['tenant_id' => $tenant->id, 'selling_price' => 10.00]);
    $method = PaymentMethod::query()->create([
        'tenant_id' => $tenant->id,
        'name' => 'Cash',
        'type' => 'cash',
        'is_active' => true,
        'sort_order' => 1,
    ]);

    attachUserToTenant($user, $tenant);

    // No session yet: openSession should be null.
    $before = $this->actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/pos');
    $before->assertOk()
        ->assertInertia(fn ($page) => $page->component('pos/index')->where('openSession', null));

    // Open a register via the controller.
    $this->actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->post('/register-sessions', [
            'register_id' => $register->id,
            'branch_id' => $branch->id,
            'opening_balance' => 100.00,
        ])
        ->assertRedirect(route('pos.index'));

    $session = RegisterSession::query()->where('register_id', $register->id)->first();
    expect($session)->not->toBeNull()
        ->and($session->status)->toBe('open')
        ->and($session->opened_by)->toBe($user->getKey());

    // Reload /pos: openSession should now be present, with payment methods and products.
    $this->actingAs($user)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/pos')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('pos/index')
            ->has('openSession')
            ->has('paymentMethods', 1)
            ->has('products', 1));

    // A different user in the same tenant (e.g. an owner or manager) must also
    // see the open register session — a register only holds one open session,
    // so it is a tenant-level resource rather than a per-user one.
    $other = User::factory()->create();
    attachUserToTenant($other, $tenant);

    $this->actingAs($other)
        ->withSession(['active_tenant_id' => $tenant->id])
        ->get('/pos')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('openSession', fn ($s) => $s->where('id', $session->id)->where('status', 'open')->etc())
            ->has('paymentMethods', 1)
            ->has('products', 1));
});
