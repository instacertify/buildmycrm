<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\WorkCategory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class WorkCategoryController extends Controller
{
    use AuthorizesModules;

    public function store(Request $request): RedirectResponse
    {
        $this->director();
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120', 'unique:work_categories,name'],
            'hourly_rate' => ['required', 'numeric', 'min:0', 'max:1000000'],
        ]);
        $data['active'] = true;
        WorkCategory::query()->create($data);
        $this->toast('Category of work added.');

        return back();
    }

    public function update(Request $request, WorkCategory $category): RedirectResponse
    {
        $this->director();
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120', 'unique:work_categories,name,'.$category->id],
            'hourly_rate' => ['sometimes', 'numeric', 'min:0', 'max:1000000'],
        ]);
        $category->update($data);
        $this->toast('Category price updated.');

        return back();
    }

    private function director(): void
    {
        $user = $this->authorizeModule('projects');
        abort_unless($user->role === 'director', 403);
    }
}
