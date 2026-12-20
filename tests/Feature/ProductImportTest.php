<?php

use App\Models\Product;
use App\Models\ProductBrand;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Http\UploadedFile;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\assertDatabaseHas;

beforeEach(function () {
    $this->tenant = Tenant::factory()->create();
    $this->user = User::factory()->create();

    attachUserToTenant($this->user, $this->tenant);

    actingAs($this->user)->withSession(['active_tenant_id' => $this->tenant->id]);
});

test('the import page offers downloadable csv templates and tenant relationship references', function () {
    $brand = ProductBrand::factory()->create(['tenant_id' => $this->tenant->id, 'is_active' => true, 'name' => 'Local Brand']);
    $foreign = ProductBrand::factory()->create(['is_active' => true]);
    $inactive = ProductBrand::factory()->create(['tenant_id' => $this->tenant->id, 'is_active' => false]);

    $this->get(route('products.import.create'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('products/import')->where('maxRows', 1000));

    $this->get(route('products.import.template', 'csv'))->assertDownload('product-import.csv')
        ->assertStreamedContent("\xEF\xBB\xBFname,sku,barcode,description,cost_price,selling_price,category_id,brand_id,unit_id,tax_rate_id,track_inventory,alert_quantity,is_active\n");

    $references = $this->get(route('products.import.relationships'))->assertDownload('product-relationships.csv');

    expect($references->streamedContent())
        ->toContain("brand_id,\"Local Brand\",{$brand->id}")
        ->not->toContain($foreign->id, $inactive->id);
});

test('products can be imported from a csv with quoted values and tenant relationships', function () {
    $brand = ProductBrand::factory()->create(['tenant_id' => $this->tenant->id, 'is_active' => true]);
    Product::factory()->create(['name' => 'Washcloth']);
    $content = "\xEF\xBB\xBFname,cost_price,selling_price,brand_id,barcode,track_inventory\n"
        ."\"Towel, white\",2.5,5,{$brand->id},00123,no\n"
        ."Washcloth,1,2,,,\n";

    $this->post(route('products.import.store'), ['file' => UploadedFile::fake()->createWithContent('products.csv', $content)])
        ->assertRedirect(route('products.import.create'))
        ->assertSessionHasNoErrors();

    assertDatabaseHas('products', [
        'tenant_id' => $this->tenant->id,
        'name' => 'Towel, white',
        'brand_id' => $brand->id,
        'barcode' => '00123',
        'track_inventory' => false,
        'is_active' => true,
        'is_storefront_published' => false,
    ]);

    assertDatabaseHas('audit_logs', ['tenant_id' => $this->tenant->id, 'event' => 'product.created']);
    assertDatabaseHas('products', ['tenant_id' => $this->tenant->id, 'name' => 'Washcloth', 'track_inventory' => true]);
});

test('duplicate product names reject the entire import', function (bool $existing) {
    if ($existing) {
        Product::factory()->create(['tenant_id' => $this->tenant->id, 'name' => 'Duplicate']);
    }

    $firstName = $existing ? 'New product' : 'Duplicate';
    $content = "name,cost_price,selling_price\n{$firstName},1,2\nDuplicate,1,2";

    $this->from(route('products.import.create'))
        ->post(route('products.import.store'), ['file' => UploadedFile::fake()->createWithContent('products.csv', $content)])
        ->assertSessionHasErrors(['file' => 'Row 3: The name is already in use.']);

    expect(Product::query()->where('tenant_id', $this->tenant->id)->count())->toBe($existing ? 1 : 0);
})->with(['already in catalogue' => [true], 'repeated in file' => [false]]);

test('a row error rolls back the entire import', function (string $invalidValue, string $message) {
    $foreignBrand = ProductBrand::factory()->create(['is_active' => true]);
    $content = "name,cost_price,selling_price,sku,brand_id\nFirst,1,2,SKU-1,\nSecond,1,2,"
        .str_replace('{foreign}', $foreignBrand->id, $invalidValue);

    $this->from(route('products.import.create'))
        ->post(route('products.import.store'), ['file' => UploadedFile::fake()->createWithContent('products.csv', $content)])
        ->assertRedirect(route('products.import.create'))
        ->assertSessionHasErrors(['file' => "Row 3: {$message}"]);

    expect(Product::query()->where('tenant_id', $this->tenant->id)->count())->toBe(0);
})->with([
    'duplicate SKU' => ['SKU-1,', 'The sku is already in use.'],
    'foreign relationship' => ['SKU-2,{foreign}', 'The brand id must match an active ID from your Relationships reference.'],
]);

test('the excel template has a relationship sheet and accepts an edited product sheet', function () {
    $brand = ProductBrand::factory()->create(['tenant_id' => $this->tenant->id, 'is_active' => true]);
    $foreignBrand = ProductBrand::factory()->create(['is_active' => true]);
    $download = $this->get(route('products.import.template', 'xlsx'))->assertDownload('product-import.xlsx');
    $path = $download->baseResponse->getFile()->getPathname();
    $zip = new ZipArchive;

    try {
        expect($zip->open($path))->toBeTrue();
        expect($zip->getFromName('xl/workbook.xml'))->toContain('name="Products"', 'name="Relationships"');
        expect($zip->getFromName('xl/worksheets/sheet2.xml'))
            ->toContain($brand->id)
            ->not->toContain($foreignBrand->id);

        $sheet = $zip->getFromName('xl/worksheets/sheet1.xml');
        $row = '<row r="2"><c r="A2" t="s"><v>0</v></c><c r="E2"><v>3</v></c><c r="F2"><v>4</v></c>'
            .'<c r="H2" t="inlineStr"><is><t>'.$brand->id.'</t></is></c></row>';

        $zip->addFromString('xl/worksheets/sheet1.xml', str_replace('</sheetData>', $row.'</sheetData>', $sheet));
        $zip->addFromString('xl/sharedStrings.xml', '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>Excel product</t></si></sst>');
        $relations = $zip->getFromName('xl/_rels/workbook.xml.rels');
        $zip->addFromString('xl/_rels/workbook.xml.rels', str_replace('</Relationships>',
            '<Relationship Id="shared" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>', $relations));
        $zip->close();

        $this->post(route('products.import.store'), [
            'file' => UploadedFile::fake()->createWithContent('products.xlsx', file_get_contents($path)),
        ])->assertRedirect(route('products.import.create'))->assertSessionHasNoErrors();

        assertDatabaseHas('products', ['tenant_id' => $this->tenant->id, 'name' => 'Excel product', 'brand_id' => $brand->id]);
    } finally {
        unlink($path);
    }
});

test('an invalid workbook gives an upload error', function () {
    $this->from(route('products.import.create'))
        ->post(route('products.import.store'), [
            'file' => UploadedFile::fake()->createWithContent('products.xlsx', 'invalid workbook'),
        ])
        ->assertRedirect(route('products.import.create'))
        ->assertSessionHasErrors('file');
});

test('a tenant member without product creation permission cannot use the importer', function () {
    $this->user->tenantUsers()->where('tenant_id', $this->tenant->id)->update(['role_id' => null, 'is_owner' => false]);

    $this->get(route('products.import.create'))->assertForbidden();
    $this->get(route('products.import.template', 'xlsx'))->assertForbidden();
    $this->get(route('products.import.relationships'))->assertForbidden();
    $this->post(route('products.import.store'))->assertForbidden();
});
