<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('document_requests', function (Blueprint $table) {
            $table->string('share_token')->nullable()->unique()->after('code');
            $table->timestamp('shared_at')->nullable()->after('notes');
            $table->foreignId('test_order_id')->nullable()->after('certification_id')->constrained()->nullOnDelete();
            $table->unique('test_order_id');
        });

        Schema::table('document_request_items', function (Blueprint $table) {
            $table->string('file_name')->nullable()->after('notes');
            $table->string('disk_path')->nullable()->after('file_name');
            $table->foreignId('drive_node_id')->nullable()->after('disk_path')->constrained('drive_nodes')->nullOnDelete();
        });

        foreach (DB::table('document_requests')->pluck('id') as $id) {
            DB::table('document_requests')->where('id', $id)->update([
                'share_token' => Str::random(48),
            ]);
        }
    }

    public function down(): void
    {
        Schema::table('document_request_items', function (Blueprint $table) {
            $table->dropConstrainedForeignId('drive_node_id');
            $table->dropColumn(['file_name', 'disk_path']);
        });

        Schema::table('document_requests', function (Blueprint $table) {
            $table->dropUnique(['test_order_id']);
            $table->dropConstrainedForeignId('test_order_id');
            $table->dropColumn(['share_token', 'shared_at']);
        });
    }
};
