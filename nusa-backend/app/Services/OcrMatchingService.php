<?php

namespace App\Services;

use App\Models\TatalaksanaQueue;

class OcrMatchingService
{
    /**
     * Match OCR extracted name, birth_date, and village against ASIK Tatalaksana Queue.
     */
    public function findBestQueueMatch(string $name, ?string $birthDate = null, ?string $village = null, ?string $nik = null): ?array
    {
        if (!empty($nik)) {
            $byNik = TatalaksanaQueue::where('nik', $nik)->orderByDesc('id')->first();
            if ($byNik) {
                return [
                    'matched' => true,
                    'confidence' => 100.0,
                    'queue' => $byNik,
                ];
            }
        }

        $normalizedInput = strtoupper(trim($name));
        $candidates = TatalaksanaQueue::where('status', 'belum')->get();

        $bestMatch = null;
        $highestScore = 0;

        foreach ($candidates as $candidate) {
            $candidateName = strtoupper(trim($candidate->name));
            $maxLen = max(strlen($normalizedInput), strlen($candidateName), 1);
            $lev = levenshtein($normalizedInput, $candidateName);
            $nameSimilarity = max(0, 1 - ($lev / $maxLen));

            $birthMatch = ($birthDate && $candidate->birth_date && $candidate->birth_date->format('Y-m-d') === $birthDate) ? 1.0 : 0.0;
            $villageMatch = ($village && stripos($candidate->village_name, $village) !== false) ? 1.0 : 0.0;

            $score = (0.60 * $nameSimilarity) + (0.25 * $birthMatch) + (0.15 * $villageMatch);

            if ($score > $highestScore) {
                $highestScore = $score;
                $bestMatch = $candidate;
            }
        }

        if ($bestMatch && $highestScore >= 0.55) {
            return [
                'matched' => true,
                'confidence' => round($highestScore * 100, 1),
                'queue' => $bestMatch,
            ];
        }

        return null;
    }
}
