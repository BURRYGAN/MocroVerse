<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LfgPost;
use Illuminate\Http\Request;

class LfgController extends Controller
{
    public function index(Request $request)
    {
        $query = LfgPost::with('user:id,name,role')
            ->where('is_active', true)
            ->orderByDesc('created_at');

        if ($game = $request->query('game')) {
            $query->where('game', $game);
        }

        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'game' => 'required|string|max:60',
            'rank' => 'nullable|string|max:60',
            'party_code' => 'nullable|string|max:32',
            'description' => 'nullable|string|max:1000',
        ]);

        $post = LfgPost::create([
            'user_id' => $request->user()->id,
            'game' => $data['game'],
            'rank' => $data['rank'] ?? null,
            'party_code' => $data['party_code'] ?? null,
            'description' => $data['description'] ?? null,
            'is_active' => true,
        ]);

        $post->load('user:id,name,role');

        return response()->json([
            'message' => 'LFG created',
            'post' => $post,
        ], 201);
    }

    public function destroy(Request $request, $id)
    {
        $post = LfgPost::where('id', $id)
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        $post->delete();

        return response()->json(['message' => 'Deleted']);
    }
}
