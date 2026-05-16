<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tournaments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('title');
            $table->string('game');
            $table->string('mode')->nullable();
            $table->string('format')->nullable();
            $table->string('prize')->nullable();
            $table->text('description')->nullable();
            $table->unsignedSmallInteger('max_participants')->default(16);
            $table->timestamp('starts_at')->nullable();
            $table->enum('status', ['open', 'ongoing', 'completed', 'cancelled'])
                ->default('open');
            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index('game');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tournaments');
    }
};
