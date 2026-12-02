<?php

use App\Services\Ledger;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('quotations', function (Blueprint $table) {
            $table->string('place_of_supply')->nullable()->after('tax_amount');
            $table->string('gst_code', 2)->nullable()->after('place_of_supply');
            $table->string('supply_kind', 8)->default('intra')->after('gst_code');
            $table->decimal('cgst_rate', 5, 2)->default(0)->after('supply_kind');
            $table->decimal('sgst_rate', 5, 2)->default(0)->after('cgst_rate');
            $table->decimal('igst_rate', 5, 2)->default(0)->after('sgst_rate');
            $table->decimal('cgst_amount', 12, 2)->default(0)->after('igst_rate');
            $table->decimal('sgst_amount', 12, 2)->default(0)->after('cgst_amount');
            $table->decimal('igst_amount', 12, 2)->default(0)->after('sgst_amount');
        });

        Schema::table('quotation_items', function (Blueprint $table) {
            $table->string('sac', 8)->default('998346')->after('description');
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->string('place_of_supply')->nullable()->after('tax_amount');
            $table->string('gst_code', 2)->nullable()->after('place_of_supply');
            $table->string('supply_kind', 8)->default('intra')->after('gst_code');
            $table->decimal('cgst_rate', 5, 2)->default(0)->after('supply_kind');
            $table->decimal('sgst_rate', 5, 2)->default(0)->after('cgst_rate');
            $table->decimal('igst_rate', 5, 2)->default(0)->after('sgst_rate');
            $table->decimal('cgst_amount', 12, 2)->default(0)->after('igst_rate');
            $table->decimal('sgst_amount', 12, 2)->default(0)->after('cgst_amount');
            $table->decimal('igst_amount', 12, 2)->default(0)->after('sgst_amount');
        });

        Schema::table('invoice_items', function (Blueprint $table) {
            $table->string('sac', 8)->default('998346')->after('description');
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->decimal('tds_amount', 12, 2)->default(0)->after('amount');
            $table->string('tds_section', 8)->nullable()->after('tds_amount');
        });

        Schema::create('accounts', function (Blueprint $table) {
            $table->id();
            $table->string('code', 8)->unique();
            $table->string('name');
            $table->string('nature', 16);
            $table->timestamps();
        });

        Schema::create('journal_entries', function (Blueprint $table) {
            $table->id();
            $table->date('entry_date');
            $table->string('voucher', 16);
            $table->string('reference', 40);
            $table->string('narration');
            $table->foreignId('invoice_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignId('payment_id')->nullable()->constrained()->cascadeOnDelete();
            $table->timestamps();
        });

        Schema::create('journal_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('journal_entry_id')->constrained()->cascadeOnDelete();
            $table->foreignId('account_id')->constrained()->restrictOnDelete();
            $table->decimal('debit', 14, 2)->default(0);
            $table->decimal('credit', 14, 2)->default(0);
            $table->timestamps();
        });

        Ledger::syncExisting();
    }

    public function down(): void
    {
        Schema::dropIfExists('journal_lines');
        Schema::dropIfExists('journal_entries');
        Schema::dropIfExists('accounts');

        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn(['tds_amount', 'tds_section']);
        });

        Schema::table('invoice_items', function (Blueprint $table) {
            $table->dropColumn('sac');
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->dropColumn([
                'place_of_supply', 'gst_code', 'supply_kind',
                'cgst_rate', 'sgst_rate', 'igst_rate',
                'cgst_amount', 'sgst_amount', 'igst_amount',
            ]);
        });

        Schema::table('quotation_items', function (Blueprint $table) {
            $table->dropColumn('sac');
        });

        Schema::table('quotations', function (Blueprint $table) {
            $table->dropColumn([
                'place_of_supply', 'gst_code', 'supply_kind',
                'cgst_rate', 'sgst_rate', 'igst_rate',
                'cgst_amount', 'sgst_amount', 'igst_amount',
            ]);
        });
    }
};
