<?php

namespace App\Http\Controllers\Web;

use App\Actions\Storefront\CreateStorefrontOrderAction;
use App\Actions\Storefront\StorefrontCart;
use App\Http\Controllers\Controller;
use App\Http\Requests\StorefrontCheckoutRequest;
use App\Models\Branch;
use App\Models\Tenant;
use App\Notifications\StorefrontOrderStatusNotification;
use App\Support\Payments\PaystackPaymentException;
use App\Support\Payments\PaystackStorefrontCheckout;
use App\Support\StorefrontAnalytics;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class StorefrontCheckoutController extends Controller
{
    public function show(Request $request, Tenant $tenant, StorefrontCart $cart, StorefrontAnalytics $analytics): Response
    {
        $this->assertStorefrontEnabled($tenant);
        $analytics->record($request, $tenant, 'checkout_started');

        $idempotencyKey = 'storefront_checkout_idempotency_'.$tenant->id;
        $trackingTokenKey = 'storefront_checkout_tracking_'.$tenant->id;

        if (
            $request->session()->get('storefront_checkout_completed_'.$tenant->id, false)
            || ! $request->session()->has($idempotencyKey)
            || ! $request->session()->has($trackingTokenKey)
        ) {
            $request->session()->put($idempotencyKey, Str::uuid()->toString());
            $request->session()->put($trackingTokenKey, Str::random(64));
            $request->session()->forget('storefront_checkout_completed_'.$tenant->id);
        }

        $mainBranches = Branch::query()
            ->where('tenant_id', $tenant->id)
            ->where('is_main', true)
            ->where('is_active', true)
            ->get();

        $settings = $tenant->tenantSetting;

        return Inertia::render('storefront/checkout', [
            'store' => [
                'name' => $tenant->name,
                'slug' => $tenant->slug,
                'currency' => $tenant->currency,
            ],
            'items' => $cart->present($request, $tenant),
            'idempotencyKey' => $request->session()->get($idempotencyKey),
            'mainBranchReady' => $mainBranches->count() === 1,
            'deliveryFee' => $mainBranches->count() === 1
                ? $mainBranches->first()->local_delivery_fee
                : '0.0000',
            'bankTransferEnabled' => filled($settings?->bank_transfer_instructions),
            'bankTransferInstructions' => $settings?->bank_transfer_instructions,
            'pickupEnabled' => $settings === null || $settings->storefront_pickup_enabled,
            'deliveryEnabled' => $settings === null || $settings->storefront_delivery_enabled,
            'paystackEnabled' => $settings !== null && $settings->paystack_enabled,
        ]);
    }

    public function store(
        StorefrontCheckoutRequest $request,
        Tenant $tenant,
        StorefrontCart $cart,
        CreateStorefrontOrderAction $createOrder,
        PaystackStorefrontCheckout $paystack,
    ): RedirectResponse {
        $this->assertStorefrontEnabled($tenant);

        $data = $request->validated();
        $settings = $tenant->tenantSetting;
        if (
            ($data['fulfillment_method'] === 'pickup' && $settings !== null && ! $settings->storefront_pickup_enabled)
            || ($data['fulfillment_method'] === 'local_delivery' && $settings !== null && ! $settings->storefront_delivery_enabled)
        ) {
            throw ValidationException::withMessages([
                'fulfillment_method' => 'This fulfillment method is not currently available.',
            ]);
        }
        $expectedIdempotencyKey = $request->session()->get('storefront_checkout_idempotency_'.$tenant->id);
        $trackingToken = $request->session()->get('storefront_checkout_tracking_'.$tenant->id);

        if (
            ! is_string($expectedIdempotencyKey)
            || ! hash_equals($expectedIdempotencyKey, $data['idempotency_key'])
            || ! is_string($trackingToken)
        ) {
            throw ValidationException::withMessages([
                'idempotency_key' => 'Your checkout session expired. Please review your order and try again.',
            ]);
        }

        $order = $createOrder->execute(
            tenant: $tenant,
            customerData: $data,
            cart: $cart->lines($request, $tenant),
            customer: $request->user(),
            trackingToken: $trackingToken,
        );

        $request->session()->put('storefront_order_tracking_'.$order->id, $trackingToken);
        $request->session()->forget($cart->sessionKey($tenant));
        StorefrontOrderStatusNotification::sendForOrder($order, 'order_placed');

        if ($order->payment_method === 'paystack') {
            try {
                $authorizationUrl = $paystack->initialize(
                    $order,
                    $tenant->tenantSetting()->firstOrFail(),
                );
            } catch (PaystackPaymentException $exception) {
                throw ValidationException::withMessages([
                    'payment_method' => $exception->getMessage(),
                ]);
            }

            return redirect()->away($authorizationUrl);
        }

        $request->session()->put('storefront_checkout_completed_'.$tenant->id, true);

        return to_route('storefront.orders.show', [$tenant->slug, $order->id]);
    }

    private function assertStorefrontEnabled(Tenant $tenant): void
    {
        $settings = $tenant->tenantSetting;

        abort_unless(
            $tenant->is_active && ($settings === null || $settings->is_storefront_enabled),
            404,
        );
    }
}
