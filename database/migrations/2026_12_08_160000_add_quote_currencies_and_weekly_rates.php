<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('quotations', function (Blueprint $table) {
            $table->string('currency', 3)->default('INR');
            $table->decimal('exchange_rate', 12, 4)->default(1);
        });

        Schema::create('exchange_rates', function (Blueprint $table) {
            $table->id();
            $table->string('currency', 3);
            $table->date('week_start');
            $table->decimal('inr_per_unit', 12, 4);
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();
            $table->unique(['currency', 'week_start']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('exchange_rates');

        Schema::table('quotations', function (Blueprint $table) {
            $table->dropColumn(['currency', 'exchange_rate']);
        });
    }
};
