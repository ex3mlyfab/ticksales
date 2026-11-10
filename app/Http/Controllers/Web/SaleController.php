<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Requests\Sale\IndexSaleRequest;
use App\Http\Resources\SaleResource;
use App\Models\Branch;
use App\Models\Customer;
use App\Models\PaymentMethod;
use App\Models\Sale;
use App\Models\SalePayment;
use App\Models\Tenant;
use App\Models\TenantBranding;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SaleController extends Controller
{
    public function index(IndexSaleRequest $request): Response
    {
        $tenant = $request->attributes->get('tenant');
        $tenant = $tenant instanceof Tenant ? $tenant : null;

        $sales = Sale::query()
            ->where('tenant_id', $tenant?->id)
            ->when($request->validated('search'), function ($query, string $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('reference_no', 'like', "%{$search}%")
                        ->orWhere('note', 'like', "%{$search}%")
                        ->orWhereHas('customer', fn ($customer) => $customer->where('name', 'like', "%{$search}%"))
                        ->orWhereHas('soldBy', fn ($cashier) => $cashier->where('name', 'like', "%{$search}%"));
                });
            })
            ->when($request->validated('status'), fn ($query, string $status) => $query->where('status', $status))
            ->when($request->validated('branch_id'), fn ($query, string $branchId) => $query->where('branch_id', $branchId))
            ->when($request->validated('customer_id'), fn ($query, string $customerId) => $query->where('customer_id', $customerId))
            ->when($request->validated('payment_method_id'), fn ($query, string $paymentMethodId) => $query->whereHas(
                'payments',
                fn ($payment) => $payment->where('payment_method_id', $paymentMethodId),
            ))
            ->when($request->validated('sold_by'), fn ($query, string $soldBy) => $query->where('sold_by', $soldBy))
            ->when($request->validated('from'), fn ($query, string $from) => $query->whereDate('sold_at', '>=', $from))
            ->when($request->validated('to'), fn ($query, string $to) => $query->whereDate('sold_at', '<=', $to))
            ->with(['customer:id,name,phone', 'branch:id,name', 'soldBy:id,name', 'payments.paymentMethod:id,name'])
            ->withCount('items')
            ->orderBy($request->sortColumn(), $request->sortDirection())
            ->paginate($request->perPage())
            ->withQueryString();

        return Inertia::render('sales/index', [
            'sales' => $sales->through(fn (Sale $sale): array => [
                'id' => $sale->id,
                'reference_no' => $sale->reference_no,
                'status' => $sale->status,
                'sold_at' => $sale->sold_at->toIso8601String(),
                'customer_name' => $sale->customer?->name,
                'branch_name' => $sale->branch?->name,
                'sold_by_name' => $sale->soldBy?->name,
                'total_amount' => (float) $sale->total_amount,
                'paid_amount' => (float) $sale->paid_amount,
                'outstanding_amount' => (float) $sale->outstanding_amount,
                'items_count' => $sale->items_count,
                'payment_methods' => $sale->payments
                    ->map(fn (SalePayment $payment): ?string => $payment->paymentMethod?->name)
                    ->filter()
                    ->unique()
                    ->values()
                    ->all(),
            ]),
            'filters' => $this->filters($request),
            'branches' => $this->branches($tenant?->id),
            'customers' => $this->customers($tenant?->id),
            'cashiers' => $this->cashiers($tenant?->id),
            'paymentMethods' => $this->paymentMethods($tenant?->id),
            'statusOptions' => ['completed', 'partially_refunded', 'refunded', 'pending'],
        ]);
    }

    public function show(Request $request, Sale $sale): Response
    {
        $tenant = $request->attributes->get('tenant');
        $tenant = $tenant instanceof Tenant ? $tenant : null;

        abort_unless($sale->tenant_id === $tenant?->id, 404);

        $sale->load(['items', 'payments.paymentMethod', 'returns', 'customer', 'branch', 'soldBy']);

        return Inertia::render('sales/show', [
            'sale' => (new SaleResource($sale))->resolve(),
        ]);
    }

    public function receipt(Request $request, Sale $sale): Response
    {
        $tenant = $request->attributes->get('tenant');
        $tenant = $tenant instanceof Tenant ? $tenant : null;

        abort_unless($sale->tenant_id === $tenant?->id, 404);

        $sale->load(['items.product', 'payments.paymentMethod', 'customer', 'branch', 'soldBy']);

        $branding = TenantBranding::query()
            ->where('tenant_id', $tenant->id)
            ->first();

        return Inertia::render('pos/receipt', [
            'sale' => $sale,
            'branding' => $branding,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function filters(IndexSaleRequest $request): array
    {
        return [
            'search' => $request->validated('search'),
            'status' => $request->validated('status'),
            'branch_id' => $request->validated('branch_id'),
            'customer_id' => $request->validated('customer_id'),
            'payment_method_id' => $request->validated('payment_method_id'),
            'sold_by' => $request->validated('sold_by'),
            'from' => $request->validated('from'),
            'to' => $request->validated('to'),
            'sort' => $request->sortColumn(),
            'direction' => $request->sortDirection(),
            'per_page' => $request->perPage(),
        ];
    }

    /**
     * @return Collection<int, Branch>
     */
    private function branches(?string $tenantId): Collection
    {
        return Branch::query()
            ->where('tenant_id', $tenantId)
            ->orderBy('name')
            ->get(['id', 'name']);
    }

    /**
     * @return Collection<int, Customer>
     */
    private function customers(?string $tenantId): Collection
    {
        return Customer::query()
            ->where('tenant_id', $tenantId)
            ->orderBy('name')
            ->get(['id', 'name']);
    }

    /**
     * @return Collection<int, User>
     */
    private function cashiers(?string $tenantId): Collection
    {
        return User::query()
            ->whereHas('tenantUsers', fn ($query) => $query->where('tenant_id', $tenantId))
            ->orderBy('name')
            ->get(['id', 'name']);
    }

    /**
     * @return Collection<int, PaymentMethod>
     */
    private function paymentMethods(?string $tenantId): Collection
    {
        return PaymentMethod::query()
            ->where('tenant_id', $tenantId)
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name']);
    }
}
