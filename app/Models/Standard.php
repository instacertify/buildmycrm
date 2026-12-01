<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $code
 * @property string $title
 * @property string $family
 * @property string $scheme
 * @property string|null $summary
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Standard extends Model
{
    protected $fillable = ['code', 'title', 'family', 'scheme', 'summary'];

    /**
     * @return HasMany<LabPrice, $this>
     */
    public function prices(): HasMany
    {
        return $this->hasMany(LabPrice::class);
    }
}
