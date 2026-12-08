<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Model;

class Sequences
{
    /**
     * @param  class-string<Model>  $modelClass
     */
    public static function next(string $prefix, string $modelClass, string $column, bool $fullYear = false): string
    {
        $year = $fullYear ? now()->format('Y') : now()->format('y');
        $like = $prefix.'-'.$year.'-%';
        $count = $modelClass::query()->where($column, 'like', $like)->count() + 1;

        return sprintf('%s-%s-%03d', $prefix, $year, $count);
    }
}
