<?php

namespace App\Support;

use App\Models\Customer;
use App\Models\DriveNode;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class DriveLibrary
{
    public static function seedFolders(Customer $customer, ?int $userId = null): void
    {
        foreach (Catalog::driveFolders() as $name) {
            DriveNode::query()->firstOrCreate(
                [
                    'customer_id' => $customer->id,
                    'parent_id' => null,
                    'name' => $name,
                    'kind' => 'folder',
                ],
                [
                    'locked' => true,
                    'uploaded_by' => $userId,
                    'size' => 0,
                ],
            );
        }
    }

    public static function folder(Customer $customer, string $name): DriveNode
    {
        self::seedFolders($customer);

        $folder = DriveNode::query()
            ->where('customer_id', $customer->id)
            ->whereNull('parent_id')
            ->where('kind', 'folder')
            ->where('name', $name)
            ->first();

        if (! $folder instanceof DriveNode) {
            throw new RuntimeException('Missing customer drive folder.');
        }

        return $folder;
    }

    public static function put(Customer $customer, string $folderName, string $filename, string $contents, string $mime, ?int $userId): DriveNode
    {
        $folder = self::folder($customer, $folderName);
        $base = Str::slug(pathinfo($filename, PATHINFO_FILENAME));
        $extension = pathinfo($filename, PATHINFO_EXTENSION);
        $path = 'drives/'.$customer->id.'/'.Str::uuid()->toString().'-'.$base;

        if ($extension !== '') {
            $path .= '.'.$extension;
        }

        Storage::disk('local')->put($path, $contents);

        return DriveNode::query()->create([
            'customer_id' => $customer->id,
            'parent_id' => $folder->id,
            'kind' => 'file',
            'name' => $filename,
            'mime' => $mime,
            'size' => strlen($contents),
            'disk_path' => $path,
            'uploaded_by' => $userId,
            'locked' => false,
        ]);
    }

    public static function replace(Customer $customer, string $folderName, string $filename, string $contents, string $mime, ?int $userId): DriveNode
    {
        self::release($customer, $folderName, $filename);

        return self::put($customer, $folderName, $filename, $contents, $mime, $userId);
    }

    public static function release(Customer $customer, string $folderName, string $filename): void
    {
        $folder = self::folder($customer, $folderName);

        DriveNode::query()
            ->where('customer_id', $customer->id)
            ->where('parent_id', $folder->id)
            ->where('kind', 'file')
            ->where('name', $filename)
            ->get()
            ->each(function (DriveNode $node): void {
                if (is_string($node->disk_path) && $node->disk_path !== '') {
                    Storage::disk('local')->delete($node->disk_path);
                }

                $node->delete();
            });
    }
}
