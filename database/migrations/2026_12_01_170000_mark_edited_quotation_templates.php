<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('quotation_templates', function (Blueprint $table) {
            $table->boolean('customized')->default(false)->after('active');
        });
    }

    public function down(): void
    {
        Schema::table('quotation_templates', function (Blueprint $table) {
            $table->dropColumn('customized');
        });
    }
};
