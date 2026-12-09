<?php

namespace App\Support;

use App\Models\Customer;
use App\Models\DocumentRequest;
use App\Models\DocumentRequestItem;
use App\Models\DriveNode;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class CustomerDocuments
{
    public static function storeUpload(DocumentRequestItem $item, UploadedFile $upload): void
    {
        $request = $item->request()->first();

        if (! $request instanceof DocumentRequest) {
            throw new RuntimeException('This document is not on a request.');
        }

        $customer = $request->customer()->first();

        if (! $customer instanceof Customer) {
            throw new RuntimeException('This request is not on a customer.');
        }

        if (is_string($item->disk_path) && $item->disk_path !== '') {
            Storage::disk('local')->delete($item->disk_path);
        }

        $previous = $item->driveNode()->first();

        if ($previous instanceof DriveNode) {
            $previous->delete();
        }

        $folder = DriveNode::query()->firstOrCreate(
            [
                'customer_id' => $customer->id,
                'parent_id' => null,
                'kind' => 'folder',
                'name' => 'Document requests',
            ],
            [
                'uploaded_by' => null,
                'size' => 0,
                'locked' => true,
            ],
        );

        $path = $upload->store('drives/'.$customer->id, 'local');

        if (! is_string($path) || $path === '') {
            throw new RuntimeException('The file could not be saved.');
        }

        $original = basename(str_replace(['\\', '/'], '', $upload->getClientOriginalName()));
        $name = $original !== '' ? $original : 'upload';
        $storedName = mb_substr($request->code.' · '.$item->name.' · '.$name, 0, 180);
        $node = DriveNode::query()->create([
            'customer_id' => $customer->id,
            'parent_id' => $folder->id,
            'kind' => 'file',
            'name' => $storedName,
            'mime' => $upload->getClientMimeType(),
            'size' => $upload->getSize() ?: 0,
            'disk_path' => $path,
            'uploaded_by' => null,
            'locked' => false,
        ]);

        $item->update([
            'received' => true,
            'file_name' => $name,
            'disk_path' => $path,
            'drive_node_id' => $node->id,
        ]);

        $request->syncStatus();
        ActivityLogger::log(
            $customer->id,
            'documents',
            'Customer uploaded '.$item->name.' on '.$request->code.'.',
            $request,
        );
    }
}
