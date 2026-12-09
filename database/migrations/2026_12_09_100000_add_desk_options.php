<?php

use App\Support\DeskLists;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('desk_options', function (Blueprint $table) {
            $table->id();
            $table->string('kind', 20);
            $table->string('name', 80);
            $table->unique(['kind', 'name']);
            $table->timestamps();
        });

        DeskLists::seed();
    }

    public function down(): void
    {
        Schema::dropIfExists('desk_options');
    }
};
