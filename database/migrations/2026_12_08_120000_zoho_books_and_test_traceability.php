<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->string('zoho_contact_id')->nullable()->after('external_id');
        });

        Schema::table('quotations', function (Blueprint $table) {
            $table->string('zoho_estimate_id')->nullable();
            $table->string('zoho_estimate_number')->nullable();
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->string('kind', 20)->default('tax')->after('number');
            $table->string('zoho_invoice_id')->nullable();
            $table->string('zoho_invoice_number')->nullable();
        });

        Schema::table('test_orders', function (Blueprint $table) {
            $table->string('share_token', 80)->nullable()->unique();
            $table->timestamp('product_shared_at')->nullable();
            $table->timestamp('product_received_at')->nullable();
            $table->json('product')->nullable();
        });

        Schema::table('samples', function (Blueprint $table) {
            $table->foreignId('test_order_id')->nullable()->after('project_id')->constrained()->nullOnDelete();
            $table->string('trf_number', 40)->nullable()->after('code');
        });
    }

    public function down(): void
    {
        Schema::table('samples', function (Blueprint $table) {
            $table->dropConstrainedForeignId('test_order_id');
            $table->dropColumn('trf_number');
        });

        Schema::table('test_orders', function (Blueprint $table) {
            $table->dropColumn(['share_token', 'product_shared_at', 'product_received_at', 'product']);
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->dropColumn(['kind', 'zoho_invoice_id', 'zoho_invoice_number']);
        });

        Schema::table('quotations', function (Blueprint $table) {
            $table->dropColumn(['zoho_estimate_id', 'zoho_estimate_number']);
        });

        Schema::table('customers', function (Blueprint $table) {
            $table->dropColumn('zoho_contact_id');
        });
    }
};
