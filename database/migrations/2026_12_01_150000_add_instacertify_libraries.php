<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->string('external_id')->nullable()->unique();
            $table->string('company_size')->nullable();
            $table->string('country')->nullable();
            $table->text('factory_address')->nullable();
        });

        Schema::table('leads', function (Blueprint $table) {
            $table->string('external_id')->nullable()->unique();
            $table->string('website_lead_id')->nullable()->unique();
            $table->string('source_detail')->nullable();
            $table->string('request_category')->nullable();
            $table->string('project_type')->nullable();
            $table->string('pipeline_stage')->nullable();
            $table->string('whatsapp')->nullable();
            $table->string('job_title')->nullable();
        });

        Schema::create('quotation_templates', function (Blueprint $table) {
            $table->id();
            $table->string('external_id')->nullable()->unique();
            $table->string('name');
            $table->string('kind')->index();
            $table->string('family')->nullable();
            $table->string('service_name')->nullable();
            $table->string('certification_type')->nullable();
            $table->string('standard')->nullable();
            $table->string('timeline')->nullable();
            $table->unsignedSmallInteger('validity_days')->nullable();
            $table->boolean('active')->default(true);
            $table->json('sections');
            $table->json('cost_lines');
            $table->json('test_lines');
            $table->timestamps();
        });

        Schema::create('samples', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->foreignId('customer_id')->constrained()->cascadeOnDelete();
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('lab_id')->nullable()->constrained()->nullOnDelete();
            $table->string('status')->index();
            $table->string('description');
            $table->string('condition')->default('pending');
            $table->decimal('quantity', 10, 2)->default(1);
            $table->string('location')->nullable();
            $table->date('received_on')->nullable();
            $table->date('dispatch_on')->nullable();
            $table->date('expected_on')->nullable()->index();
            $table->string('courier')->nullable();
            $table->string('awb')->nullable();
            $table->text('remarks')->nullable();
            $table->timestamps();
        });

        Schema::create('document_requests', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->foreignId('customer_id')->constrained()->cascadeOnDelete();
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title');
            $table->string('status')->index();
            $table->string('category')->nullable();
            $table->date('due_on')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('document_request_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('document_request_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->boolean('required')->default(true);
            $table->boolean('received')->default(false);
            $table->string('notes')->nullable();
            $table->unsignedSmallInteger('sort')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('document_request_items');
        Schema::dropIfExists('document_requests');
        Schema::dropIfExists('samples');
        Schema::dropIfExists('quotation_templates');

        Schema::table('leads', function (Blueprint $table) {
            $table->dropUnique(['website_lead_id']);
            $table->dropUnique(['external_id']);
            $table->dropColumn([
                'external_id', 'website_lead_id', 'source_detail', 'request_category',
                'project_type', 'pipeline_stage', 'whatsapp', 'job_title',
            ]);
        });

        Schema::table('customers', function (Blueprint $table) {
            $table->dropUnique(['external_id']);
            $table->dropColumn(['external_id', 'company_size', 'country', 'factory_address']);
        });
    }
};
