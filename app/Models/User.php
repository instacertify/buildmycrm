<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property string $role
 * @property string|null $title
 * @property string|null $phone
 * @property int $capacity_hours
 * @property string $accent
 * @property int|null $manager_id
 * @property array<string, string>|null $permissions
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'password', 'role', 'title', 'phone', 'capacity_hours', 'accent', 'manager_id', 'permissions'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            /* @chisel-2fa */
            'two_factor_confirmed_at' => 'datetime',
            /* @end-chisel-2fa */
            'capacity_hours' => 'integer',
            'permissions' => 'array',
        ];
    }

    public function canModule(string $module, bool $write = false): bool
    {
        $override = $this->permissionLevel($module);

        if ($override === 'none') {
            return false;
        }

        if ($override === 'write') {
            return true;
        }

        if ($override === 'read') {
            return ! $write;
        }

        $grants = self::grants()[$this->role] ?? self::grants()['consultant'];

        if (($grants['*'] ?? null) === 'write') {
            return true;
        }

        $level = $grants[$module] ?? null;

        if ($level === 'write') {
            return true;
        }

        return $level === 'read' && ! $write;
    }

    /**
     * @return array<string, array{view: bool, write: bool}>
     */
    public function abilityList(): array
    {
        $modules = array_keys(self::modules());
        $list = [];

        foreach ($modules as $module) {
            $list[$module] = [
                'view' => $this->canModule($module),
                'write' => $this->canModule($module, true),
            ];
        }

        return $list;
    }

    /**
     * @return HasMany<Lead, $this>
     */
    public function leads(): HasMany
    {
        return $this->hasMany(Lead::class, 'owner_id');
    }

    /**
     * @return HasMany<TestOrder, $this>
     */
    public function testOrders(): HasMany
    {
        return $this->hasMany(TestOrder::class, 'owner_id');
    }

    /**
     * @return HasMany<ProjectTask, $this>
     */
    public function tasks(): HasMany
    {
        return $this->hasMany(ProjectTask::class, 'assignee_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function manager(): BelongsTo
    {
        return $this->belongsTo(self::class, 'manager_id');
    }

    /**
     * @return HasMany<User, $this>
     */
    public function reports(): HasMany
    {
        return $this->hasMany(self::class, 'manager_id');
    }

    public const DESK_ADMIN = 'nikhil@instacertify.com';

    public function isDeskAdmin(): bool
    {
        return strcasecmp($this->email, self::DESK_ADMIN) === 0;
    }

    /**
     * @return list<array{label: string, items: list<array{key: string, label: string}>}>
     */
    public static function sections(): array
    {
        return [
            [
                'label' => 'Desk',
                'items' => [
                    ['key' => 'dashboard', 'label' => 'Dashboard'],
                    ['key' => 'leads', 'label' => 'Leads'],
                    ['key' => 'customers', 'label' => 'Customers and documents'],
                    ['key' => 'projects', 'label' => 'Projects'],
                ],
            ],
            [
                'label' => 'Laboratory',
                'items' => [
                    ['key' => 'testing', 'label' => 'Testing and samples'],
                    ['key' => 'labs', 'label' => 'Lab library'],
                    ['key' => 'certifications', 'label' => 'Certifications'],
                ],
            ],
            [
                'label' => 'Company',
                'items' => [
                    ['key' => 'team', 'label' => 'Team and calendar'],
                    ['key' => 'operations', 'label' => 'Operations'],
                    ['key' => 'finance', 'label' => 'Finance, quotations and library'],
                    ['key' => 'knowledge', 'label' => 'Knowledge'],
                    ['key' => 'seo', 'label' => 'SEO'],
                ],
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public static function modules(): array
    {
        $modules = [];

        foreach (self::sections() as $section) {
            foreach ($section['items'] as $item) {
                $modules[$item['key']] = $item['label'];
            }
        }

        return $modules;
    }

    /**
     * @return array<string, string>
     */
    public static function preset(string $role): array
    {
        $grants = self::grants()[$role] ?? self::grants()['consultant'];
        $preset = [];

        foreach (array_keys(self::modules()) as $module) {
            if (($grants['*'] ?? null) === 'write') {
                $preset[$module] = 'write';

                continue;
            }

            $level = $grants[$module] ?? 'none';
            $preset[$module] = in_array($level, ['read', 'write'], true) ? $level : 'none';
        }

        return $preset;
    }

    private function permissionLevel(string $module): ?string
    {
        if (! is_array($this->permissions) || ! array_key_exists($module, $this->permissions)) {
            return null;
        }

        $level = $this->permissions[$module];

        return in_array($level, ['none', 'read', 'write'], true) ? $level : null;
    }

    /**
     * @return array<string, array<string, string>>
     */
    private static function grants(): array
    {
        return [
            'director' => ['*' => 'write'],
            'manager' => ['*' => 'write'],
            'consultant' => [
                'dashboard' => 'write',
                'leads' => 'write',
                'customers' => 'write',
                'projects' => 'write',
                'testing' => 'write',
                'certifications' => 'write',
                'knowledge' => 'write',
                'labs' => 'read',
                'finance' => 'read',
                'team' => 'read',
            ],
            'finance' => [
                'dashboard' => 'read',
                'customers' => 'read',
                'finance' => 'write',
                'knowledge' => 'read',
                'team' => 'read',
            ],
            'lab_coordinator' => [
                'dashboard' => 'read',
                'customers' => 'read',
                'testing' => 'write',
                'labs' => 'write',
                'projects' => 'read',
                'certifications' => 'read',
                'knowledge' => 'read',
                'team' => 'read',
            ],
            'operations_manager' => [
                'dashboard' => 'write',
                'leads' => 'write',
                'customers' => 'write',
                'projects' => 'write',
                'testing' => 'write',
                'certifications' => 'write',
                'finance' => 'read',
                'knowledge' => 'read',
                'team' => 'read',
                'operations' => 'write',
            ],
            'operations_executive' => [
                'dashboard' => 'read',
                'customers' => 'read',
                'projects' => 'write',
                'testing' => 'write',
                'certifications' => 'read',
                'knowledge' => 'read',
                'operations' => 'write',
            ],
            'seo' => [
                'dashboard' => 'read',
                'seo' => 'write',
                'knowledge' => 'read',
            ],
            'hr' => [
                'dashboard' => 'read',
                'team' => 'read',
                'seo' => 'read',
                'knowledge' => 'read',
            ],
        ];
    }
}
