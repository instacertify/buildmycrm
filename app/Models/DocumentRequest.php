<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $code
 * @property string|null $share_token
 * @property int $customer_id
 * @property int|null $project_id
 * @property int|null $certification_id
 * @property int|null $test_order_id
 * @property string $title
 * @property string $status
 * @property string|null $category
 * @property Carbon|null $due_on
 * @property string|null $notes
 * @property Carbon|null $shared_at
 * @property string|null $share_url
 */
class DocumentRequest extends Model
{
    protected $fillable = [
        'code', 'share_token', 'customer_id', 'project_id', 'certification_id', 'test_order_id',
        'title', 'status', 'category', 'due_on', 'notes', 'shared_at',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = ['share_token'];

    /**
     * @var list<string>
     */
    protected $appends = ['share_url'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'due_on' => 'date',
            'shared_at' => 'datetime',
        ];
    }

    /**
     * @return Attribute<string|null, never>
     */
    protected function shareUrl(): Attribute
    {
        return Attribute::get(function (): ?string {
            $token = $this->share_token;

            if (! is_string($token) || $token === '') {
                return null;
            }

            return url('/d/'.$token);
        });
    }

    public function syncStatus(): void
    {
        $total = $this->items()->count();
        $received = $this->items()->where('received', true)->count();
        $status = 'sent';

        if ($total > 0 && $received >= $total) {
            $status = 'complete';
        } elseif ($received > 0) {
            $status = 'partial';
        } elseif ($this->shared_at === null) {
            $status = 'draft';
        }

        $this->update(['status' => $status]);
    }

    /**
     * @return BelongsTo<Customer, $this>
     */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * @return BelongsTo<Certification, $this>
     */
    public function certification(): BelongsTo
    {
        return $this->belongsTo(Certification::class);
    }

    /**
     * @return BelongsTo<TestOrder, $this>
     */
    public function testOrder(): BelongsTo
    {
        return $this->belongsTo(TestOrder::class);
    }

    /**
     * @return HasMany<DocumentRequestItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(DocumentRequestItem::class)->orderBy('sort');
    }
}
