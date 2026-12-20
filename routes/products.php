<?php

use App\Http\Controllers\Web\ProductController;
use App\Http\Controllers\Web\ProductImportController;
use App\Http\Controllers\Web\ProductVariantController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'tenant'])->group(function () {
    Route::get('products', [ProductController::class, 'index'])->name('products.index')->middleware('permission:products.view');
    Route::get('products/create', [ProductController::class, 'create'])->name('products.create')->middleware('permission:products.create');
    Route::post('products', [ProductController::class, 'store'])->name('products.store')->middleware('permission:products.create');

    Route::prefix('products/import')->name('products.import.')->middleware('permission:products.create')->group(function () {
        Route::get('/', [ProductImportController::class, 'create'])->name('create');
        Route::get('/template/{format}', [ProductImportController::class, 'template'])->whereIn('format', ['csv', 'xlsx'])->name('template');
        Route::get('/relationships', [ProductImportController::class, 'relationships'])->name('relationships');
        Route::post('/', [ProductImportController::class, 'store'])->name('store');
    });
    Route::get('products/{product}/edit', [ProductController::class, 'edit'])->name('products.edit')->middleware('permission:products.update');
    Route::put('products/{product}', [ProductController::class, 'update'])->name('products.update')->middleware('permission:products.update');
    Route::delete('products/{product}', [ProductController::class, 'destroy'])->name('products.destroy')->middleware('permission:products.delete');

    Route::scopeBindings()->prefix('products/{product}/variants')->name('products.variants.')->middleware('permission:products.update')->group(function () {
        Route::get('/', [ProductVariantController::class, 'index'])->name('index');
        Route::get('/create', [ProductVariantController::class, 'create'])->name('create');
        Route::post('/', [ProductVariantController::class, 'store'])->name('store');
        Route::get('/{variant}/edit', [ProductVariantController::class, 'edit'])->name('edit');
        Route::put('/{variant}', [ProductVariantController::class, 'update'])->name('update');
        Route::delete('/{variant}', [ProductVariantController::class, 'destroy'])->name('destroy');
    });
});
