<?php

use App\Models\Certification;
use App\Support\ServiceDocuments;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('document_requests', function (Blueprint $table) {
            $table->foreignId('certification_id')->nullable()->after('project_id')->constrained()->nullOnDelete();
            $table->unique('certification_id');
        });

        Certification::query()->orderBy('id')->each(function (Certification $certification): void {
            ServiceDocuments::openFor($certification);
        });
    }

    public function down(): void
    {
        Schema::table('document_requests', function (Blueprint $table) {
            $table->dropUnique(['certification_id']);
            $table->dropConstrainedForeignId('certification_id');
        });
    }
};
