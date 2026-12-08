<?php

namespace App\Support;

class Catalog
{
    /**
     * @return array<string, string>
     */
    public static function map(string $key): array
    {
        $value = config('meridian.'.$key);

        if (! is_array($value)) {
            return [];
        }

        $map = [];

        foreach ($value as $itemKey => $label) {
            if (is_string($itemKey) && is_string($label)) {
                $map[$itemKey] = $label;
            }
        }

        return $map;
    }

    /**
     * @return array<string, array{label: string, stages: array<string, string>}>
     */
    public static function certSchemes(): array
    {
        $value = config('meridian.cert_schemes');

        if (! is_array($value)) {
            return [];
        }

        $schemes = [];

        foreach ($value as $key => $scheme) {
            if (! is_string($key) || ! is_array($scheme)) {
                continue;
            }

            $label = $scheme['label'] ?? $key;
            $stages = [];

            if (isset($scheme['stages']) && is_array($scheme['stages'])) {
                foreach ($scheme['stages'] as $stageKey => $stageLabel) {
                    if (is_string($stageKey) && is_string($stageLabel)) {
                        $stages[$stageKey] = $stageLabel;
                    }
                }
            }

            $schemes[$key] = [
                'label' => is_string($label) ? $label : $key,
                'stages' => $stages,
            ];
        }

        return $schemes;
    }

    /**
     * Document names for each service, then each subtype. The star key is the list used when the subtype is not one of the named services.
     *
     * @return array<string, array<string, list<string>>>
     */
    public static function serviceDocuments(): array
    {
        $value = config('meridian.cert_schemes');

        if (! is_array($value)) {
            return [];
        }

        $documents = [];

        foreach ($value as $scheme => $definition) {
            if (! is_string($scheme) || ! is_array($definition) || ! isset($definition['documents']) || ! is_array($definition['documents'])) {
                continue;
            }

            $groups = [];

            foreach ($definition['documents'] as $subtype => $names) {
                if (! is_string($subtype) || ! is_array($names)) {
                    continue;
                }

                $lines = [];

                foreach ($names as $name) {
                    if (is_string($name) && trim($name) !== '') {
                        $lines[] = trim($name);
                    }
                }

                $groups[$subtype] = $lines;
            }

            $documents[$scheme] = $groups;
        }

        return $documents;
    }

    /**
     * @return list<string>
     */
    public static function documentsFor(string $scheme, ?string $subtype): array
    {
        $groups = self::serviceDocuments()[$scheme] ?? [];
        $subtype = trim((string) $subtype);

        if ($subtype !== '') {
            foreach ($groups as $key => $names) {
                if ($key !== '*' && strcasecmp($key, $subtype) === 0) {
                    return $names;
                }
            }
        }

        return $groups['*'] ?? [];
    }

    /**
     * @return list<string>
     */
    public static function driveFolders(): array
    {
        $value = config('meridian.drive_folders');

        if (! is_array($value)) {
            return [];
        }

        return array_values(array_filter($value, fn (mixed $name): bool => is_string($name)));
    }

    /**
     * @return list<string>
     */
    public static function knowledgeCategories(): array
    {
        $value = config('meridian.knowledge_categories');

        if (! is_array($value)) {
            return [];
        }

        return array_values(array_filter($value, fn (mixed $name): bool => is_string($name)));
    }

    public static function taxRate(): float
    {
        $rate = config('meridian.firm.tax_rate');

        return is_numeric($rate) ? (float) $rate : 18.0;
    }

    public static function terms(): string
    {
        $terms = config('meridian.firm.terms');

        return is_string($terms) ? $terms : '';
    }

    public static function in(string $key): string
    {
        return 'in:'.implode(',', array_keys(self::map($key)));
    }
}
