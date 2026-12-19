<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'satusehat' => [
        'auth_url' => env('SATUSEHAT_AUTH_URL', 'https://api-satusehat.kemkes.go.id/oauth2/v1'),
        'fhir_url' => env('SATUSEHAT_FHIR_URL', 'https://api-satusehat.kemkes.go.id/fhir-r4/v1'),
        'org_id' => env('SATUSEHAT_ORG_ID', '1000122846'),
        'client_id' => env('SATUSEHAT_CLIENT_ID'),
        'client_secret' => env('SATUSEHAT_CLIENT_SECRET'),
    ],

    'medgemma' => [
        'provider' => env('MEDGEMMA_PROVIDER', 'ollama'),
        'base_url' => env('MEDGEMMA_BASE_URL', 'http://127.0.0.1:11434'),
        'model' => env('MEDGEMMA_MODEL', 'medgemma2'),
        'api_key' => env('MEDGEMMA_API_KEY', ''),
    ],

    'gemini' => [
        'api_key' => env('GEMINI_API_KEY', ''),
    ],

    'cnn' => [
        'gradcam_url' => env('CNN_GRADCAM_URL', 'http://127.0.0.1:8002'),
    ],

];
