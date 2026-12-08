<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('quotations', function (Blueprint $table) {
            $table->foreignId('quotation_template_id')->nullable()->constrained('quotation_templates')->nullOnDelete();
            $table->foreignId('lead_id')->nullable()->constrained('leads')->nullOnDelete();
            $table->string('service_name', 180)->nullable();
            $table->string('certification_type', 80)->nullable();
            $table->string('timeline', 120)->nullable();
            $table->json('sections')->nullable();
        });

        Schema::table('quotation_items', function (Blueprint $table) {
            $table->string('destination', 80)->nullable();
            $table->string('category', 40)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('quotation_items', function (Blueprint $table) {
            $table->dropColumn(['destination', 'category']);
        });

        Schema::table('quotations', function (Blueprint $table) {
            $table->dropConstrainedForeignId('quotation_template_id');
            $table->dropConstrainedForeignId('lead_id');
            $table->dropColumn(['service_name', 'certification_type', 'timeline', 'sections']);
        });
    }
};
