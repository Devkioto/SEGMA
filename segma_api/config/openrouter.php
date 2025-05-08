<?php

return [
    'key' => env('OPENROUTER_API_KEY'),
    'model' => env('OPENROUTER_MODEL', 'deepseek/deepseek-r1:free'),
    'timeout' => env('OPENROUTER_TIMEOUT', 30),
];