<?php

namespace App\Support;

use App\Models\DeskOption;

final class DeskLists
{
    public const SOURCE = 'source';

    public const SERVICE = 'service';

    public static function seed(): void
    {
        foreach (self::builtinServices() as $name) {
            DeskOption::query()->firstOrCreate([
                'kind' => self::SERVICE,
                'name' => $name,
            ]);
        }
    }

    /**
     * @return list<string>
     */
    public static function builtinServices(): array
    {
        return [
            'AMC',
            'BIS',
            'BIS CRS',
            'BIS ISI',
            'BIS Registration',
            'Certification',
            'EPR',
            'EPR E-waste',
            'EPR Plastic',
            'LMPC',
            'Product testing',
            'Renewal',
            'WPC ETA',
        ];
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    public static function sources(): array
    {
        $sources = [];
        $seen = [];

        foreach (Catalog::map('lead_sources') as $key => $label) {
            $sources[] = ['value' => $key, 'label' => $label];
            $seen[strtolower($key)] = true;
            $seen[strtolower($label)] = true;
        }

        foreach (self::names(self::SOURCE) as $name) {
            if (isset($seen[strtolower($name)])) {
                continue;
            }

            $sources[] = ['value' => $name, 'label' => $name];
            $seen[strtolower($name)] = true;
        }

        return $sources;
    }

    /**
     * @return list<string>
     */
    public static function services(): array
    {
        return self::names(self::SERVICE);
    }

    public static function allowsSource(string $value): bool
    {
        foreach (self::sources() as $source) {
            if ($source['value'] === $value) {
                return true;
            }
        }

        return false;
    }

    public static function allowsService(string $value): bool
    {
        foreach (self::services() as $service) {
            if (strcasecmp($service, $value) === 0) {
                return true;
            }
        }

        return false;
    }

    public static function add(string $kind, string $name): string
    {
        $name = trim((string) preg_replace('/\s+/', ' ', $name));

        if ($name === '') {
            return '';
        }

        if ($kind === self::SOURCE) {
            foreach (Catalog::map('lead_sources') as $key => $label) {
                if (strcasecmp($key, $name) === 0 || strcasecmp($label, $name) === 0) {
                    return $key;
                }
            }
        }

        foreach (self::names($kind) as $existing) {
            if (strcasecmp($existing, $name) === 0) {
                return $existing;
            }
        }

        DeskOption::query()->create([
            'kind' => $kind,
            'name' => $name,
        ]);

        return $name;
    }

    /**
     * @return list<string>
     */
    private static function names(string $kind): array
    {
        $names = [];

        if ($kind === self::SERVICE) {
            foreach (self::builtinServices() as $name) {
                $names[] = $name;
            }
        }

        foreach (DeskOption::query()->where('kind', $kind)->orderBy('name')->get(['name']) as $option) {
            $known = false;

            foreach ($names as $name) {
                if (strcasecmp($name, $option->name) === 0) {
                    $known = true;
                    break;
                }
            }

            if (! $known) {
                $names[] = $option->name;
            }
        }

        if ($kind === self::SERVICE) {
            sort($names, SORT_FLAG_CASE | SORT_STRING);
        }

        return $names;
    }
}
