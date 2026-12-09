<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\Catalog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PeopleController extends Controller
{
    use AuthorizesModules;

    public function index(): Response
    {
        $this->admin();

        $presets = [];

        foreach (array_keys(Catalog::map('roles')) as $role) {
            $presets[$role] = User::preset($role);
        }

        return Inertia::render('settings/people', [
            'sections' => User::sections(),
            'modules' => User::modules(),
            'presets' => $presets,
            'adminEmail' => User::DESK_ADMIN,
            'people' => User::query()->orderBy('name')->get(['id', 'name', 'email', 'role', 'title', 'manager_id', 'permissions']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->admin();
        $data = $this->validated($request);
        $data['capacity_hours'] = 40;
        $data['accent'] = '#225175';
        $member = User::query()->create($data);
        $member->forceFill(['email_verified_at' => now()])->save();
        $this->toast($member->name.' can now sign in.');

        return back();
    }

    public function update(Request $request, User $member): RedirectResponse
    {
        $admin = $this->admin();
        abort_if($member->id === $admin->id, 403);
        $data = $this->validated($request, $member);

        if ($member->isDeskAdmin()) {
            $data['role'] = 'director';
            $data['email'] = User::DESK_ADMIN;
            $data['permissions'] = null;
        }

        $member->update($data);
        $this->toast($member->name.' was updated.');

        return back();
    }

    public function destroy(User $member): RedirectResponse
    {
        $admin = $this->admin();
        abort_if($member->id === $admin->id || $member->isDeskAdmin(), 403);

        if ($member->role === 'director' && User::query()->where('role', 'director')->count() < 2) {
            abort(403);
        }

        $name = $member->name;
        $member->delete();
        $this->toast($name.' was removed.');

        return back();
    }

    private function admin(): User
    {
        $user = auth()->user();
        abort_unless($user instanceof User && $user->role === 'director', 403);

        return $user;
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?User $member = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'email' => ['required', 'email', 'max:160', Rule::unique('users', 'email')->ignore($member?->id)],
            'password' => [$member === null ? 'required' : 'nullable', 'string', 'min:8', 'confirmed'],
            'role' => ['required', Catalog::in('roles')],
            'title' => ['nullable', 'string', 'max:120'],
            'manager_id' => ['nullable', 'exists:users,id'],
            'permissions' => ['required', 'array'],
        ]);

        $permissions = [];

        foreach (array_keys(User::modules()) as $module) {
            $level = $request->input('permissions.'.$module);
            $permissions[$module] = in_array($level, ['read', 'write'], true) ? $level : 'none';
        }

        $data['permissions'] = $permissions;

        if ($member !== null && ($data['password'] ?? null) === null) {
            unset($data['password']);
        }

        if (($data['manager_id'] ?? null) === $member?->id) {
            $data['manager_id'] = null;
        }

        return $data;
    }
}
