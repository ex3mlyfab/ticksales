<?php

namespace App\Http\Requests\Sale;

use App\Http\Requests\Concerns\ScopesValidationToTenant;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexSaleRequest extends FormRequest
{
    use ScopesValidationToTenant;

    /**
     * Sorting is restricted to this allow list so a request can never order by
     * an arbitrary (or unindexed) column.
     *
     * @var array<int, string>
     */
    public const SORTABLE = [
        'sold_at',
        'reference_no',
        'total_amount',
        'paid_amount',
        'outstanding_amount',
        'status',
        'created_at',
    ];

    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $tenantId = $this->tenantId();

        return [
            'search' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', 'string', Rule::in(['completed', 'partially_refunded', 'refunded', 'pending'])],
            'branch_id' => ['nullable', 'string', Rule::exists('branches', 'id')->where(fn ($query) => $query->where('tenant_id', $tenantId))],
            'customer_id' => ['nullable', 'string', Rule::exists('customers', 'id')->where(fn ($query) => $query->where('tenant_id', $tenantId))],
            'payment_method_id' => ['nullable', 'string', Rule::exists('payment_methods', 'id')->where(fn ($query) => $query->where('tenant_id', $tenantId))],
            'sold_by' => ['nullable', 'string', Rule::exists('users', 'id')],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'sort' => ['nullable', 'string', Rule::in(self::SORTABLE)],
            'direction' => ['nullable', 'string', Rule::in(['asc', 'desc'])],
            'per_page' => ['nullable', 'integer', Rule::in([10, 20, 50, 100])],
        ];
    }

    /**
     * Resolve the requested sort column, falling back to the newest sales.
     */
    public function sortColumn(): string
    {
        $sort = $this->validated('sort');

        return in_array($sort, self::SORTABLE, true) ? $sort : 'sold_at';
    }

    /**
     * Resolve the requested sort direction, defaulting to descending.
     *
     * @return 'asc'|'desc'
     */
    public function sortDirection(): string
    {
        return $this->validated('direction') === 'asc' ? 'asc' : 'desc';
    }

    public function perPage(): int
    {
        return (int) ($this->validated('per_page') ?? 20);
    }
}
