<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reel_likes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('reel_id')->constrained('reels')->onDelete('cascade');
            $table->timestamps();

            $table->unique(['user_id', 'reel_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reel_likes');
    }
};
