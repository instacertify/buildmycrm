<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\AuthorizesModules;
use App\Models\Customer;
use App\Models\DriveNode;
use App\Support\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DriveController extends Controller
{
    use AuthorizesModules;

    public function storeFolder(Request $request, Customer $customer): RedirectResponse
    {
        $user = $this->authorizeModule('customers', true);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'parent_id' => ['nullable', 'exists:drive_nodes,id'],
        ]);

        $parentId = $data['parent_id'] ?? null;

        if ($parentId !== null) {
            $parent = DriveNode::query()->where('customer_id', $customer->id)->where('kind', 'folder')->find($parentId);
            abort_unless($parent instanceof DriveNode, 422);
        }

        $customer->driveNodes()->create([
            'parent_id' => $parentId,
            'kind' => 'folder',
            'name' => $data['name'],
            'uploaded_by' => $user->id,
            'size' => 0,
            'locked' => false,
        ]);

        ActivityLogger::log($customer->id, 'drive', 'Folder created: '.$data['name'].'.');
        $this->toast('Folder created.');

        return back();
    }

    public function storeFile(Request $request, Customer $customer): RedirectResponse
    {
        $user = $this->authorizeModule('customers', true);
        $data = $request->validate([
            'folder_id' => ['required', 'exists:drive_nodes,id'],
            'file' => ['required', 'file', 'max:10240'],
        ]);

        $folder = DriveNode::query()
            ->where('customer_id', $customer->id)
            ->where('kind', 'folder')
            ->find($data['folder_id']);

        abort_unless($folder instanceof DriveNode, 422);

        $upload = $request->file('file');
        abort_unless($upload !== null, 422);

        $path = $upload->store('drives/'.$customer->id, 'local');
        $name = basename(str_replace(['\\', '/'], '', $upload->getClientOriginalName()));

        $customer->driveNodes()->create([
            'parent_id' => $folder->id,
            'kind' => 'file',
            'name' => $name !== '' ? $name : 'upload',
            'mime' => $upload->getClientMimeType(),
            'size' => $upload->getSize() ?: 0,
            'disk_path' => $path,
            'uploaded_by' => $user->id,
            'locked' => false,
        ]);

        ActivityLogger::log($customer->id, 'drive', 'Filed '.$name.' in '.$folder->name.'.');
        $this->toast('File saved to the customer drive.');

        return back();
    }

    public function download(DriveNode $node): StreamedResponse
    {
        $this->authorizeModule('customers');
        abort_unless($node->kind === 'file' && is_string($node->disk_path), 404);
        abort_unless(Storage::disk('local')->exists($node->disk_path), 404);

        return Storage::disk('local')->download($node->disk_path, $node->name);
    }

    public function destroy(DriveNode $node): RedirectResponse
    {
        $this->authorizeModule('customers', true);
        abort_if($node->locked, 422, 'This folder is part of the customer drive.');

        if ($node->kind === 'folder' && $node->children()->exists()) {
            abort(422, 'Move or remove the files in this folder first.');
        }

        if ($node->kind === 'file' && is_string($node->disk_path)) {
            Storage::disk('local')->delete($node->disk_path);
        }

        $customerId = $node->customer_id;
        $name = $node->name;
        $node->delete();
        ActivityLogger::log($customerId, 'drive', 'Removed '.$name.' from the drive.');
        $this->toast('Removed from the drive.');

        return back();
    }
}
