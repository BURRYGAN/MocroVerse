<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lfg_posts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('game');
            $table->string('rank')->nullable();
            $table->string('city')->nullable();
            $table->text('description')->nullable();
            $table->string('availability')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['is_active', 'created_at']);
            $table->index('game');
            $table->index('city');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lfg_posts');
    }
};
