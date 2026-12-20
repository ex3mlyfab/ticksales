<?php

namespace App\Support;

use Generator;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use SimpleXMLElement;
use Throwable;
use XMLWriter;
use ZipArchive;

class ProductImportWorkbook
{
    private const SHEET_NAMESPACE = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';

    private const DOCUMENT_RELATIONSHIPS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

    private const PACKAGE_RELATIONSHIPS = 'http://schemas.openxmlformats.org/package/2006/relationships';

    /**
     * @return Generator<int, array<int, string|null>>
     */
    public function read(string $path, int $maxColumns): Generator
    {
        $zip = new ZipArchive;

        if ($zip->open($path, ZipArchive::RDONLY) !== true) {
            throw $this->invalid('The Excel file could not be opened. Save it as .xlsx and try again.');
        }

        try {
            $workbook = $this->xml($zip, 'xl/workbook.xml');
            $relationships = $this->xml($zip, 'xl/_rels/workbook.xml.rels');
            $sheet = $workbook->xpath('//*[local-name()="sheet"][@name="Products"]')[0] ?? null;

            if ($sheet === null) {
                throw $this->invalid('The workbook must contain a sheet named Products.');
            }

            $sheetId = (string) $sheet->attributes(self::DOCUMENT_RELATIONSHIPS)['id'];
            $sheetPath = null;
            $sharedStrings = [];

            foreach ($relationships->children() as $relationship) {
                $target = ltrim((string) $relationship['Target'], '/');
                $target = str_starts_with($target, 'xl/') ? $target : 'xl/'.$target;

                if ((string) $relationship['Id'] === $sheetId
                    && preg_match('#^xl/worksheets/[^/]+\.xml$#D', $target)) {
                    $sheetPath = $target;
                }

                if (str_ends_with((string) $relationship['Type'], '/sharedStrings')
                    && preg_match('#^xl/[^/]+\.xml$#D', $target)) {
                    foreach ($this->xml($zip, $target)->children() as $item) {
                        $sharedStrings[] = $this->cellText($item);
                    }
                }
            }

            if ($sheetPath === null) {
                throw $this->invalid('The Products sheet could not be read.');
            }

            $worksheet = $this->xml($zip, $sheetPath);

            foreach ($worksheet->sheetData->row ?? [] as $row) {
                $number = (int) $row['r'];
                $values = [];

                foreach ($row->c as $cell) {
                    $type = (string) $cell['t'];
                    $value = (string) $cell->v;

                    if (isset($cell->f) || $type === 'e') {
                        throw $this->invalid("Row {$number}: replace formulas or spreadsheet errors with plain values.");
                    }

                    $value = match ($type) {
                        's' => $sharedStrings[$value] ?? throw $this->invalid("Row {$number}: a cell could not be read."),
                        'inlineStr' => $this->cellText($cell->is),
                        default => $value,
                    };

                    if ($value === '') {
                        continue;
                    }

                    if (! preg_match('/^([A-Z]{1,3})[1-9][0-9]*$/D', (string) $cell['r'], $matches)) {
                        throw $this->invalid("Row {$number}: a cell has an invalid reference.");
                    }

                    $column = 0;

                    foreach (str_split($matches[1]) as $letter) {
                        $column = $column * 26 + ord($letter) - ord('A') + 1;
                    }

                    if ($column > $maxColumns) {
                        throw $this->invalid("Row {$number}: remove the extra columns and use the template headers.");
                    }

                    $values[$column - 1] = $value;
                }

                yield $number => $values;
            }
        } finally {
            $zip->close();
        }
    }

    private function cellText(SimpleXMLElement $cell): string
    {
        $segments = $cell->xpath('./*[local-name()="t"] | ./*[local-name()="r"]/*[local-name()="t"]');

        return implode('', array_map(strval(...), $segments ?: []));
    }

    private function xml(ZipArchive $zip, string $name): SimpleXMLElement
    {
        $limit = 8 * 1024 * 1024;
        $entry = $zip->statName($name);

        if ($entry && $entry['size'] <= $limit) {
            $content = $zip->getFromName($name, $limit + 1);

            if ($content !== false && ! str_contains($content, "\0") && ! str_contains($content, '<!DOCTYPE')) {
                $xml = @simplexml_load_string($content, options: LIBXML_NONET);

                if ($xml !== false) {
                    return $xml;
                }
            }
        }

        throw $this->invalid('The workbook is invalid or too large. Use a fresh template and split large imports into smaller files.');
    }

    /**
     * @param  array<string, iterable<array<int, string>>>  $sheets
     */
    public function create(array $sheets): string
    {
        $path = tempnam(sys_get_temp_dir(), 'product-import-');
        $zip = new ZipArchive;

        if ($path === false || $zip->open($path, ZipArchive::OVERWRITE) !== true) {
            if ($path !== false) {
                unlink($path);
            }

            throw new RuntimeException('Could not create the product import workbook.');
        }

        $workbook = '<workbook xmlns="'.self::SHEET_NAMESPACE.'" xmlns:r="'.self::DOCUMENT_RELATIONSHIPS.'">'
            .'<bookViews><workbookView/></bookViews><sheets>';
        $relationships = '<Relationships xmlns="'.self::PACKAGE_RELATIONSHIPS.'">';
        $types = '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            .'<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            .'<Default Extension="xml" ContentType="application/xml"/>'
            .'<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
            .'<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>';

        $number = 0;

        try {
            foreach ($sheets as $name => $rows) {
                $number++;
                $sheet = "worksheets/sheet{$number}.xml";
                $workbook .= '<sheet name="'.e($name)."\" sheetId=\"{$number}\" r:id=\"rId{$number}\"/>";
                $relationships .= "<Relationship Id=\"rId{$number}\" Type=\"".self::DOCUMENT_RELATIONSHIPS."/worksheet\" Target=\"{$sheet}\"/>";
                $types .= "<Override PartName=\"/xl/{$sheet}\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>";
                $zip->addFromString('xl/'.$sheet, $this->worksheet($rows, $name === 'Products'));
            }

            $zip->addFromString('[Content_Types].xml', $types.'</Types>');
            $zip->addFromString('_rels/.rels', '<Relationships xmlns="'.self::PACKAGE_RELATIONSHIPS.'"><Relationship Id="rId1" Type="'.self::DOCUMENT_RELATIONSHIPS.'/officeDocument" Target="xl/workbook.xml"/></Relationships>');
            $zip->addFromString('xl/workbook.xml', $workbook.'</sheets></workbook>');
            $zip->addFromString('xl/_rels/workbook.xml.rels', $relationships.'<Relationship Id="styles" Type="'.self::DOCUMENT_RELATIONSHIPS.'/styles" Target="styles.xml"/></Relationships>');
            $zip->addFromString('xl/styles.xml', '<styleSheet xmlns="'.self::SHEET_NAMESPACE.'">'
                .'<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>'
                .'<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
                .'<borders count="1"><border/></borders>'
                .'<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
                .'<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>'
                .'<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');

            if (! $zip->close()) {
                throw new RuntimeException('Could not save the product import workbook.');
            }

            clearstatcache(true, $path);

            return $path;
        } catch (Throwable $exception) {
            unset($zip);
            unlink($path);

            throw $exception;
        }
    }

    /**
     * @param  iterable<array<int, string>>  $rows
     */
    private function worksheet(iterable $rows, bool $products): string
    {
        $xml = new XMLWriter;
        $xml->openMemory();
        $xml->startDocument('1.0', 'UTF-8');
        $xml->startElementNS(null, 'worksheet', self::SHEET_NAMESPACE);
        $xml->startElement('sheetViews');
        $xml->startElement('sheetView');
        $xml->writeAttribute('workbookViewId', '0');
        $xml->startElement('pane');
        $xml->writeAttribute('ySplit', '1');
        $xml->writeAttribute('topLeftCell', 'A2');
        $xml->writeAttribute('activePane', 'bottomLeft');
        $xml->writeAttribute('state', 'frozen');
        $xml->endElement();
        $xml->endElement();
        $xml->endElement();
        $xml->startElement('cols');

        foreach ($products ? [[1, 1, 30, 0], [2, 3, 22, 1], [4, 4, 40, 0], [5, 13, 29, 0]] : [[1, 3, 32, 0]] as [$first, $last, $width, $style]) {
            $xml->startElement('col');
            $xml->writeAttribute('min', (string) $first);
            $xml->writeAttribute('max', (string) $last);
            $xml->writeAttribute('width', (string) $width);
            $xml->writeAttribute('style', (string) $style);
            $xml->writeAttribute('customWidth', '1');
            $xml->endElement();
        }

        $xml->endElement();
        $xml->startElement('sheetData');
        $number = 0;

        foreach ($rows as $row) {
            $number++;
            $xml->startElement('row');
            $xml->writeAttribute('r', (string) $number);

            foreach ($row as $column => $value) {
                $xml->startElement('c');
                $xml->writeAttribute('r', chr(ord('A') + $column).$number);
                $xml->writeAttribute('t', 'inlineStr');
                $xml->startElement('is');
                $xml->writeElement('t', $value);
                $xml->endElement();
                $xml->endElement();
            }

            $xml->endElement();
        }

        $xml->endElement();
        $xml->endElement();

        return $xml->outputMemory();
    }

    private function invalid(string $message): ValidationException
    {
        return ValidationException::withMessages(['file' => $message]);
    }
}
