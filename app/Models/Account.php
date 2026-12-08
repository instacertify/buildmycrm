<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $code
 * @property string $name
 * @property string $nature
 */
class Account extends Model
{
    protected $fillable = ['code', 'name', 'nature'];
}
