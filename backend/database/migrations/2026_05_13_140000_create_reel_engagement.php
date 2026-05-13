<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reel_comments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('reel_id')->constrained('reels')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->text('content');
            $table->timestamps();

            $table->index(['reel_id', 'created_at']);
        });

        Schema::create('reel_saves', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('reel_id')->constrained('reels')->onDelete('cascade');
            $table->timestamps();

            $table->unique(['user_id', 'reel_id']);
        });

        Schema::table('reels', function (Blueprint $table) {
            if (! Schema::hasColumn('reels', 'comments_count')) {
                $table->unsignedInteger('comments_count')->default(0)->after('likes_count');
            }
            if (! Schema::hasColumn('reels', 'saves_count')) {
                $table->unsignedInteger('saves_count')->default(0)->after('comments_count');
            }
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reel_comments');
        Schema::dropIfExists('reel_saves');
        Schema::table('reels', function (Blueprint $table) {
            if (Schema::hasColumn('reels', 'comments_count')) {
                $table->dropColumn('comments_count');
            }
            if (Schema::hasColumn('reels', 'saves_count')) {
                $table->dropColumn('saves_count');
            }
        });
    }
};
