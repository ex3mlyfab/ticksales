<?php

namespace App\Http\Controllers\Web;

use App\Actions\ImportProducts;
use App\Http\Controllers\Controller;
use App\Http\Requests\Product\ImportProductsRequest;
use App\Models\Tenant;
use App\Support\ProductImportWorkbook;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProductImportController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('products/import', ['maxRows' => ImportProducts::MAX_ROWS]);
    }

    public function template(Request $request, string $format, ImportProducts $import, ProductImportWorkbook $workbook): BinaryFileResponse|StreamedResponse
    {
        if ($format === 'csv') {
            return $this->csv('product-import.csv', [ImportProducts::COLUMNS]);
        }

        $path = $workbook->create([
            'Products' => [ImportProducts::COLUMNS],
            'Relationships' => $import->relationships($this->tenant($request)),
        ]);

        return response()->download($path, 'product-import.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Cache-Control' => 'private, no-store',
        ])->deleteFileAfterSend();
    }

    public function relationships(Request $request, ImportProducts $import): StreamedResponse
    {
        return $this->csv('product-relationships.csv', $import->relationships($this->tenant($request)));
    }

    public function store(ImportProductsRequest $request, ImportProducts $import): RedirectResponse
    {
        $count = $import->handle($this->tenant($request), $request->validated('file'));

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => trans_choice(':count product imported.|:count products imported.', $count),
        ]);

        return to_route('products.import.create');
    }

    /**
     * @param  iterable<array<int, string>>  $rows
     */
    private function csv(string $filename, iterable $rows): StreamedResponse
    {
        return response()->streamDownload(function () use ($rows): void {
            $output = fopen('php://output', 'wb');
            fwrite($output, "\xEF\xBB\xBF");

            foreach ($rows as $row) {
                $cells = array_map(
                    fn (string $value): string => preg_match('/^\s*[=+\-@]/u', $value) ? "'".$value : $value,
                    $row,
                );

                fputcsv($output, $cells, escape: '');
            }

            fclose($output);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Cache-Control' => 'private, no-store',
        ]);
    }

    private function tenant(Request $request): Tenant
    {
        return $request->attributes->get('tenant');
    }
}
