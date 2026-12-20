<?php

namespace App\Actions;

use App\Models\Product;
use App\Models\ProductBrand;
use App\Models\ProductCategory;
use App\Models\ProductUnit;
use App\Models\TaxRate;
use App\Models\Tenant;
use App\Support\AuditService;
use App\Support\ProductImportWorkbook;
use Generator;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ImportProducts
{
    public const COLUMNS = [
        'name', 'sku', 'barcode', 'description', 'cost_price', 'selling_price',
        'category_id', 'brand_id', 'unit_id', 'tax_rate_id',
        'track_inventory', 'alert_quantity', 'is_active',
    ];

    public const MAX_ROWS = 1000;

    private const RELATIONSHIPS = [
        'category_id' => ProductCategory::class,
        'brand_id' => ProductBrand::class,
        'unit_id' => ProductUnit::class,
        'tax_rate_id' => TaxRate::class,
    ];

    public function __construct(
        private readonly ProductImportWorkbook $workbook,
        private readonly AuditService $audit,
    ) {}

    public function handle(Tenant $tenant, UploadedFile $file): int
    {
        $source = strtolower($file->getClientOriginalExtension()) === 'xlsx'
            ? $this->workbook->read($file->getPathname(), count(self::COLUMNS))
            : $this->readCsv($file->getPathname());

        $rows = $this->productRows($source);

        return DB::transaction(function () use ($tenant, $rows): int {
            Tenant::query()->lockForUpdate()->findOrFail($tenant->id);

            $unique = fn () => Rule::unique('products')->where('tenant_id', $tenant->id);
            $rules = [
                'name' => ['required', 'string', 'max:255', $unique()],
                'sku' => ['nullable', 'string', 'max:50', $unique()],
                'barcode' => ['nullable', 'string', 'max:100', $unique()],
                'description' => ['nullable', 'string', 'max:16000'],
                'cost_price' => ['required', 'regex:/^\d{1,11}(?:\.\d{1,4})?$/D'],
                'selling_price' => ['required', 'regex:/^\d{1,11}(?:\.\d{1,4})?$/D'],
                'track_inventory' => ['required', 'boolean'],
                'alert_quantity' => ['required', 'integer', 'min:0', 'max:2147483647'],
                'is_active' => ['required', 'boolean'],
            ];

            foreach (self::RELATIONSHIPS as $column => $model) {
                $rules[$column] = [
                    'nullable',
                    'ulid',
                    Rule::exists($model, 'id')
                        ->where('tenant_id', $tenant->id)
                        ->where('is_active', true)
                        ->withoutTrashed(),
                ];
            }

            foreach ($rows as $number => $row) {
                $validator = Validator::make($row, $rules, [
                    '*.unique' => 'The :attribute is already in use.',
                    '*.exists' => 'The :attribute must match an active ID from your Relationships reference.',
                    'cost_price.regex' => 'Cost price must have up to 11 whole digits and 4 decimal places.',
                    'selling_price.regex' => 'Selling price must have up to 11 whole digits and 4 decimal places.',
                ]);

                if ($validator->fails()) {
                    throw ValidationException::withMessages([
                        'file' => "Row {$number}: ".implode(' ', $validator->errors()->all()),
                    ]);
                }

                try {
                    $product = Product::query()->create([
                        ...$validator->validated(),
                        'tenant_id' => $tenant->id,
                        'has_variants' => false,
                        'is_storefront_published' => false,
                    ]);
                } catch (UniqueConstraintViolationException) {
                    throw ValidationException::withMessages(['file' => "Row {$number}: the product name or SKU is already in use."]);
                }

                $this->audit->created($product, ['event' => 'product.created']);
            }

            return count($rows);
        });
    }

    /**
     * @return Generator<int, array{string, string, string}>
     */
    public function relationships(Tenant $tenant): Generator
    {
        yield ['column', 'name', 'id'];

        foreach (self::RELATIONSHIPS as $column => $model) {
            $records = $model::query()
                ->where('tenant_id', $tenant->id)
                ->where('is_active', true)
                ->orderBy('name')
                ->cursor(['id', 'name']);

            foreach ($records as $record) {
                yield [$column, $record->name, $record->id];
            }
        }
    }

    /**
     * @return Generator<int, array<int, string|null>>
     */
    private function readCsv(string $path): Generator
    {
        $file = fopen($path, 'rb');

        if ($file === false) {
            throw ValidationException::withMessages(['file' => 'The CSV file could not be read.']);
        }

        try {
            if (fread($file, 3) !== "\xEF\xBB\xBF") {
                rewind($file);
            }

            $number = 0;

            while (($row = fgetcsv($file, escape: '')) !== false) {
                yield ++$number => $row;
            }
        } finally {
            fclose($file);
        }
    }

    /**
     * @param  iterable<int, array<int, string|null>>  $source
     * @return array<int, array<string, string|null>>
     */
    private function productRows(iterable $source): array
    {
        $rows = [];
        $columns = [];

        foreach ($source as $number => $cells) {
            $cells = array_filter(
                array_map(fn (?string $cell): string => trim($cell ?? ''), $cells),
                fn (string $cell): bool => $cell !== '',
            );

            if ($number === 1) {
                $columns = $cells;

                if (array_diff($columns, self::COLUMNS)
                    || array_diff(['name', 'cost_price', 'selling_price'], $columns)
                    || count($columns) !== count(array_unique($columns))) {
                    throw ValidationException::withMessages([
                        'file' => 'Row 1 must contain the template headers, including name, cost_price and selling_price.',
                    ]);
                }

                continue;
            }

            if ($cells === []) {
                continue;
            }

            if ($columns === [] || array_diff_key($cells, $columns) !== []) {
                throw ValidationException::withMessages(['file' => "Row {$number}: use the template headers and remove any extra values."]);
            }

            if (count($rows) >= self::MAX_ROWS) {
                throw ValidationException::withMessages(['file' => 'Each file can contain up to '.self::MAX_ROWS.' products.']);
            }

            $row = [];

            foreach ($columns as $index => $column) {
                $row[$column] = $cells[$index] ?? null;
            }

            foreach ($cells as $cell) {
                if (! mb_check_encoding($cell, 'UTF-8') || str_contains($cell, "\0")) {
                    throw ValidationException::withMessages(['file' => "Row {$number}: use UTF-8 text values."]);
                }
            }

            foreach (['track_inventory', 'is_active'] as $column) {
                $row[$column] = match (strtolower($row[$column] ?? '1')) {
                    'true', 'yes' => '1',
                    'false', 'no' => '0',
                    default => $row[$column] ?? '1',
                };
            }

            $row['alert_quantity'] ??= '0';
            $rows[$number] = $row;
        }

        if ($rows === []) {
            throw ValidationException::withMessages(['file' => 'Add at least one product below the header row.']);
        }

        return $rows;
    }
}
