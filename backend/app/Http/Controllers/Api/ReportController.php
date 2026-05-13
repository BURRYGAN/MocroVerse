<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Report;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function store(Request $request)
    {
        $request->validate([
            'reported_user_id' => 'required|exists:users,id',
            'reason' => 'required|string|max:500',
        ]);

        $report = Report::create([
            'reporter_id' => $request->user()->id,
            'reported_user_id' => $request->reported_user_id,
            'reason' => $request->reason,
            'status' => 'pending',
        ]);

        return response()->json([
            'message' => 'Report submitted',
            'report' => $report,
        ]);
    }

    public function index()
    {
        return Report::latest()->get();
    }

    public function updateStatus(Request $request, $id)
    {
        $report = Report::findOrFail($id);

        $report->update([
            'status' => $request->status,
        ]);

        return response()->json([
            'message' => 'Report updated',
        ]);
    }
}