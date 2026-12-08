<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $table->date('delivered_on')->nullable()->after('target_date');
            $table->boolean('requires_renewal')->default(false)->after('delivered_on');
            $table->unsignedSmallInteger('renewal_months')->default(12)->after('requires_renewal');
            $table->date('renewal_on')->nullable()->index()->after('renewal_months');
            $table->date('renewal_until')->nullable()->after('renewal_on');
            $table->date('renewal_opened_for')->nullable()->after('renewal_until');
        });

        Schema::table('leads', function (Blueprint $table) {
            $table->string('renewal_key')->nullable()->unique()->after('website_lead_id');
        });
    }

    public function down(): void
    {
        Schema::table('leads', function (Blueprint $table) {
            $table->dropUnique(['renewal_key']);
            $table->dropColumn('renewal_key');
        });

        Schema::table('projects', function (Blueprint $table) {
            $table->dropColumn([
                'delivered_on',
                'requires_renewal',
                'renewal_months',
                'renewal_on',
                'renewal_until',
                'renewal_opened_for',
            ]);
        });
    }
};
