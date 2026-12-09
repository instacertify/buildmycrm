<?php

use App\Support\LeadLists;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lead_options', function (Blueprint $table) {
            $table->id();
            $table->string('kind');
            $table->string('name');
            $table->timestamps();
            $table->unique(['kind', 'name']);
        });

        Schema::table('leads', function (Blueprint $table) {
            $table->string('country')->nullable()->after('city');
        });

        LeadLists::seed();
    }

    public function down(): void
    {
        Schema::table('leads', function (Blueprint $table) {
            $table->dropColumn('country');
        });

        Schema::dropIfExists('lead_options');
    }
};
