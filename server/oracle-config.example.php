<?php
// Copy to .private/oracle-config.php OUTSIDE public_html. Use a newly rotated key.
return [
    'openrouter_key' => '',
    'model' => 'nex-agi/nex-n2.5-mini:free',
    'fallback_models' => ['nex-agi/nex-n2.5-pro:free', 'openrouter/free'],
    'origins' => ['https://oraculoluzrey.com', 'https://www.oraculoluzrey.com'],
    'daily_limit' => 30,
    'per_address_limit' => 3,
];
