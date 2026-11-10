<?php

use App\Http\Controllers\Web\SaleController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'tenant'])->group(function () {
    // Sales records
    Route::get('sales', [SaleController::class, 'index'])->name('sales.index')->middleware('permission:sales.view');
    Route::get('sales/{sale}', [SaleController::class, 'show'])->name('sales.show')->middleware('permission:sales.view');
    Route::get('sales/{sale}/receipt', [SaleController::class, 'receipt'])->name('sales.receipt')->middleware('permission:sales.view');
});
