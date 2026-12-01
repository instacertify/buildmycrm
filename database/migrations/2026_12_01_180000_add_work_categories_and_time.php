<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('work_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->decimal('hourly_rate', 12, 2)->default(0);
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        Schema::table('projects', function (Blueprint $table) {
            $table->foreignId('work_category_id')->nullable()->after('owner_id')->constrained()->nullOnDelete();
        });

        Schema::table('quotations', function (Blueprint $table) {
            $table->foreignId('work_category_id')->nullable()->after('project_id')->constrained()->nullOnDelete();
        });

        Schema::create('project_time_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->decimal('hours', 5, 2);
            $table->string('note')->nullable();
            $table->date('worked_on');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('project_time_entries');
        Schema::table('quotations', function (Blueprint $table) {
            $table->dropConstrainedForeignId('work_category_id');
        });
        Schema::table('projects', function (Blueprint $table) {
            $table->dropConstrainedForeignId('work_category_id');
        });
        Schema::dropIfExists('work_categories');
    }
};
