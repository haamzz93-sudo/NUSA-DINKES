<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\AsikImportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ImportAsikController extends Controller
{
    public function status(AsikImportService $asik): JsonResponse
    {
        return response()->json([
            'inbox_path' => $asik->getInboxPath(),
            'history' => $asik->getHistory(),
        ]);
    }

    public function import(Request $request, AsikImportService $asik): JsonResponse
    {
        if ($request->hasFile('file')) {
            $request->validate([
                'file' => 'required|file|mimes:xlsx|max:20480',
            ]);

            $file = $request->file('file');
            $originalName = $file->getClientOriginalName();
            $targetPath = $asik->getInboxPath() . DIRECTORY_SEPARATOR . $originalName;
            $file->move($asik->getInboxPath(), $originalName);

            $res = $asik->importFile($targetPath, 'MANUAL_UPLOAD', $originalName);
            if (!($res['ok'] ?? false)) {
                return response()->json([
                    'message' => 'Gagal memproses file Excel ASIK.',
                    'error' => $res['error'] ?? 'Format tidak sesuai.',
                ], 422);
            }

            return response()->json([
                'message' => 'Data Excel SehatIndonesiaku (ASIK) berhasil diimpor ke database & Peta GIS.',
                'result' => $res['entry'],
            ]);
        }

        $result = $asik->syncInbox();
        return response()->json([
            'message' => 'Pemindaian otomatis folder asik_inbox selesai.',
            'result' => $result,
        ], $result['ok'] ? 200 : 422);
    }
}
