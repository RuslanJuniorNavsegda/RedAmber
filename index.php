<?php
// Отдаёт index.html сразу с данными из админ-панели: поисковики и соцсети видят твой заголовок и описание.
declare(strict_types=1);
ini_set('display_errors', '0');
$h = (string)file_get_contents(__DIR__ . '/index.html');
try {
  require __DIR__ . '/lib.php'; $d = publicData(); $s = $d['settings']; $e = fn($t) => htmlspecialchars((string)$t, ENT_QUOTES, 'UTF-8');
  $h = preg_replace_callback('#<title>.*?</title>#s', fn() => '<title>' . $e($s['seoTitle'] ?: 'RedAmber') . '</title>', $h, 1);
  $h = preg_replace_callback('#<meta name="description" content="[^"]*">#', fn() => '<meta name="description" content="' . $e($s['seoText']) . '">' . "\n" . '<meta property="og:title" content="' . $e($s['seoTitle']) . '">' . "\n" . '<meta property="og:description" content="' . $e($s['seoText']) . '">', $h, 1);
  $h = str_replace('<script defer src="js/defaults.js">', '<script>window.RA_DATA=' . json_encode($d, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) . '</script>' . "\n" . '<script defer src="js/defaults.js">', $h);
} catch (Throwable $x) { error_log('RedAmber: ' . $x->getMessage()); }
// Тестовая версия закрыта от поисковиков, рабочая на хостинге - открыта
$h = str_replace('<meta name="robots" content="noindex">' . "\n", '', $h);
header('Content-Type: text/html; charset=utf-8'); header('Cache-Control: no-cache'); header('X-Frame-Options: SAMEORIGIN');
echo $h;
