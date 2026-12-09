<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $kind
 * @property string $name
 */
class DeskOption extends Model
{
    protected $fillable = [
        'kind', 'name',
    ];
}
