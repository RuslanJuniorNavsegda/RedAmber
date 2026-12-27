<?php
// Серверная часть RedAmber: вход, товары, заказы, настройки. Данные лежат в папке data.
declare(strict_types=1);
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
require __DIR__ . '/lib.php';

function out($d, int $code = 200): void { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function fail(string $t, int $code = 400): void { out(['error' => $t], $code); }
set_exception_handler(function (Throwable $e) { error_log('RedAmber: ' . $e->getMessage()); fail($e instanceof RuntimeException ? $e->getMessage() : 'Ошибка на сервере. Подробности в журнале ошибок хостинга.', 500); });

$a = (string)($_GET['a'] ?? '');
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
$type = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
$in = [];
if ($post && $a !== 'upload') {
  if ($type !== 'application/json') fail('Неверный формат запроса.', 415);
  $raw = (string)file_get_contents('php://input', false, null, 0, 600000);
  $in = json_decode($raw, true);
  if (!is_array($in)) fail('Неверный формат запроса.');
}
function str($v, int $max): string { $v = is_scalar($v) ? trim((string)$v) : ''; $v = preg_replace('/[\x00-\x09\x0B-\x1F\x7F]/u', '', str_replace("\r", '', $v)) ?? ''; return cut($v, $max); }
function cut(string $v, int $max): string { return preg_match('/^.{0,' . $max . '}/us', $v, $m) ? $m[0] : ''; }
function len(string $v): int { return (int)preg_match_all('/./us', $v); }
function needPost(): void { global $post; if (!$post) fail('Нужен POST-запрос.', 405); }

// ---- публичная часть
if ($a === 'public') out(publicData());
if ($a === 'order') { needPost(); out(['n' => newOrder($in)]); }

// ---- вход
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
session_name('ra_admin');
session_set_cookie_params(['lifetime' => 0, 'path' => rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/') . '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
ini_set('session.use_strict_mode', '1');
session_start();
$auth = readData('auth', []);
$setup = empty($auth['hash']) || !empty($CFG['reset']);
$admin = !$setup && !empty($_SESSION['ok']) && hash_equals(sha1($auth['hash']), (string)($_SESSION['v'] ?? '')) && time() - (int)($_SESSION['t'] ?? 0) < 43200;
if ($admin) $_SESSION['t'] = time();
if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(20));
function session(bool $admin, bool $setup): array { global $https; return ['admin' => $admin, 'setup' => $setup, 'token' => $_SESSION['csrf'], 'https' => $https]; }
function enter(string $hash): void { session_regenerate_id(true); $_SESSION = ['ok' => 1, 'v' => sha1($hash), 't' => time(), 'csrf' => bin2hex(random_bytes(20))]; }
function newHash($p): string {
  $p = is_string($p) ? $p : '';
  if (len($p) < 10) fail('Пароль должен быть не короче 10 символов.');
  if (strlen($p) > 72) fail('Пароль слишком длинный.');
  return password_hash($p, PASSWORD_BCRYPT);
}
if ($a === 'session') out(session($admin, $setup));
if ($a === 'setup' || $a === 'login') {
  needPost();
  if (!limit('login', 8, 900)) fail('Слишком много попыток. Подожди 15 минут.', 429);
  if ($a === 'setup') {
    if (!$setup) fail('Пароль уже задан.', 403);
    $key = (string)($CFG['setup_key'] ?? '');
    if (strlen($key) < 12 || !hash_equals($key, strtoupper(str($in['key'] ?? '', 60)))) fail('Код не подошёл. Он записан в файле config.php.', 403);
    $hash = newHash($in['password'] ?? '');
    change('auth', [], function (&$d) use ($hash) { $d = ['hash' => $hash]; });
  } else {
    if ($setup) fail('Сначала задай пароль.', 403);
    $hash = $auth['hash'];
    if (!password_verify(is_string($in['password'] ?? null) ? $in['password'] : '', $hash)) fail('Пароль не подошёл.', 403);
  }
  unlimit('login'); enter($hash);
  out(session(true, false));
}

// ---- дальше только администратор
if (!$admin) fail('Сессия закончилась. Войди ещё раз.', 401);
if ($post && !hash_equals($_SESSION['csrf'], (string)($_SERVER['HTTP_X_RA_TOKEN'] ?? ''))) fail('Обнови страницу и войди ещё раз.', 403);

switch ($a) {
  case 'all': out(shop());
  case 'orders': out(['list' => array_reverse(readData('orders', ['seq' => 0, 'list' => []])['list'])]);
  case 'notify': $t = readData('private', []); if (!$post) out(['chat' => $t['chat'] ?? '', 'hasToken' => !empty($t['token'])]); break;
}
needPost();
$id = str($in['id'] ?? '', 24);
switch ($a) {
  case 'logout': $_SESSION = []; session_destroy(); out(['admin' => false, 'token' => '']);
  case 'password':
    if (!limit('login', 8, 900)) fail('Слишком много попыток. Подожди 15 минут.', 429);
    if (!password_verify(is_string($in['old'] ?? null) ? $in['old'] : '', $auth['hash'])) fail('Текущий пароль не подошёл.', 403);
    $hash = newHash($in['password'] ?? '');
    change('auth', [], function (&$d) use ($hash) { $d['hash'] = $hash; });
    unlimit('login'); enter($hash); out(session(true, false));
  case 'product': $p = product($in); changeShop(function (&$d) use ($p) { foreach ($d['products'] as &$x) if ($x['id'] === $p['id']) { $x = $p; return; } unset($x); if (count($d['products']) >= 2000) fail('Достигнут предел в 2000 товаров.'); $d['products'][] = $p; }); sweep(); out(['ok' => 1]);
  case 'product-delete': changeShop(function (&$d) use ($id) { $d['products'] = array_values(array_filter($d['products'], fn($x) => $x['id'] !== $id)); }); sweep(); out(['ok' => 1]);
  case 'settings': $s = settings($in); changeShop(function (&$d) use ($s) { $d['settings'] = $s; }); out(['ok' => 1]);
  case 'cats':
    $l = []; foreach (array_slice(is_array($in['list'] ?? null) ? $in['list'] : [], 0, 60) as $c) { $cid = str($c['id'] ?? '', 24); $n = str($c['name'] ?? '', 60); if (preg_match('/^[a-z0-9]+$/', $cid) && $n !== '') $l[] = ['id' => $cid, 'name' => $n, 'on' => !empty($c['on'])]; }
    if (!$l) fail('Нужна хотя бы одна категория.');
    changeShop(function (&$d) use ($l) { $d['cats'] = $l; }); out(['ok' => 1]);
  case 'upload': out(['photo' => upload()]);
  case 'order-status':
    if (!in_array($in['status'] ?? '', ['new', 'ok', 'done', 'no'], true)) fail('Неизвестный статус.');
    change('orders', ['seq' => 0, 'list' => []], function (&$d) use ($in) { foreach ($d['list'] as &$o) if ($o['n'] === (int)($in['n'] ?? 0)) $o['status'] = $in['status']; }); out(['ok' => 1]);
  case 'order-delete': change('orders', ['seq' => 0, 'list' => []], function (&$d) use ($in) { $d['list'] = array_values(array_filter($d['list'], fn($o) => $o['n'] !== (int)($in['n'] ?? 0))); }); out(['ok' => 1]);
  case 'notify':
    $tok = str($in['token'] ?? '', 100); $chat = str($in['chat'] ?? '', 40);
    if ($tok !== '' && !preg_match('/^\d+:[\w-]{20,}$/', $tok)) fail('Токен бота выглядит неправильно. Скопируй его целиком из @BotFather.');
    if ($chat !== '' && !preg_match('/^(-?\d+|@\w{4,})$/', $chat)) fail('ID чата - это число, например 123456789.');
    change('private', [], function (&$d) use ($tok, $chat) { if ($chat === '') { $d = []; return; } $d['chat'] = $chat; if ($tok !== '') $d['token'] = $tok; });
    if ($chat === '') out(['ok' => 1, 'text' => 'Уведомления выключены.']);
    if (!telegram('Проверка: уведомления о заказах RedAmber включены.')) fail('Сохранено, но сообщение не дошло. Проверь токен, ID чата и что ты нажал Start у бота.');
    out(['ok' => 1, 'text' => 'Проверочное сообщение отправлено.']);
}
fail('Неизвестное действие.', 404);

// ---- проверка данных
function price($v): float { if (!is_numeric($v) || $v < 0 || $v > 10000000) fail('Цена должна быть числом от 0.'); return round((float)$v, 2); }
function product(array $p): array {
  $id = str($p['id'] ?? '', 24); if (!preg_match('/^[a-z0-9]+$/', $id)) fail('Неверный номер товара.');
  $name = str($p['name'] ?? '', 120); if ($name === '') fail('Напиши название товара.');
  $listed = !empty($p['listed']); $photo = str($p['photo'] ?? '', 80);
  if ($photo !== '' && !preg_match('#^uploads/[a-z0-9]+\.(webp|jpg|png)$#', $photo)) $photo = '';
  $cat = str($p['cat'] ?? '', 24);
  if (!$listed && !in_array($cat, array_column(shop()['cats'], 'id'), true)) fail('Выбери категорию.');
  return ['id' => $id, 'name' => $name, 'note' => str($p['note'] ?? '', 400), 'price' => price($p['price'] ?? null), 'cat' => $listed ? '' : $cat,
    'art' => preg_replace('/[^a-z]/', '', str($p['art'] ?? 'mix', 12)), 'v' => max(0, min(9, (int)($p['v'] ?? 0))), 'photo' => $listed ? '' : $photo, 'fit' => !empty($p['fit']),
    'stock' => in_array($p['stock'] ?? '', ['yes', 'no', 'order'], true) ? $p['stock'] : 'yes', 'pickup' => $listed || !empty($p['pickup']), 'fresh' => !$listed && !empty($p['fresh']), 'listed' => $listed, 'on' => !empty($p['on']), 'pos' => (int)($p['pos'] ?? 0)];
}
function settings(array $in): array {
  $s = [];
  foreach (defaults()['settings'] as $k => $v) {
    $x = $in[$k] ?? $v;
    if ($k === 'faq') { $s[$k] = []; foreach (array_slice(is_array($x) ? $x : [], 0, 30) as $f) { $q = str($f['q'] ?? '', 200); $t = str($f['a'] ?? '', 2000); if ($q !== '' && $t !== '') $s[$k][] = ['q' => $q, 'a' => $t]; } }
    elseif (is_bool($v)) $s[$k] = !empty($x);
    elseif (is_int($v) || is_float($v)) $s[$k] = price($x === '' ? 0 : $x);
    else $s[$k] = str($x, 1500);
  }
  $s['metrika'] = preg_replace('/\D/', '', $s['metrika']);
  foreach (['instagram', 'telegram'] as $k) $s[$k] = preg_replace('/[^\w.]/', '', $s[$k]);
  if (!$s['pickup'] && !$s['delivery']) fail('Оставь хотя бы один способ получения.');
  return $s;
}
function upload(): string {
  if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 8388608) fail('Фото больше 8 МБ.', 413);
  $b = (string)file_get_contents('php://input', false, null, 0, 8388609); $i = @getimagesizefromstring($b);
  $ext = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'][$i[2] ?? 0] ?? '';
  if (!$ext || $i[0] > 6000 || $i[1] > 6000) fail('Подойдёт фото JPG, PNG или WebP до 6000 пикселей.');
  if (function_exists('imagecreatefromstring') && ($g = @imagecreatefromstring($b))) { imagepalettetotruecolor($g); imagealphablending($g, false); imagesavealpha($g, true); ob_start(); $ext === 'png' ? imagepng($g) : ($ext === 'webp' ? imagewebp($g, null, 86) : imagejpeg($g, null, 86)); $n = (string)ob_get_clean(); if ($n !== '') $b = $n; }
  $f = 'uploads/' . bin2hex(random_bytes(10)) . '.' . $ext;
  if (@file_put_contents(__DIR__ . '/' . $f, $b) === false) fail('Папка uploads недоступна для записи. Дай ей права 755 или 775.', 500);
  return $f;
}
// Удаляет фото, которые больше не стоят ни у одного товара (старше суток)
function sweep(): void { $used = array_column(shop()['products'], 'photo'); foreach (glob(__DIR__ . '/uploads/*.{jpg,png,webp}', GLOB_BRACE) ?: [] as $f) if (!in_array('uploads/' . basename($f), $used, true) && filemtime($f) < time() - 86400) @unlink($f); }

function newOrder(array $in): int {
  if (!empty($in['website'])) fail('Заказ не принят.');
  $d = shop(); $s = $d['settings'];
  if (!$s['ordersOn']) fail($s['ordersOffText'] ?: 'Заказы сейчас не принимаем.');
  $name = str($in['name'] ?? '', 80); $contact = str($in['contact'] ?? '', 80); $way = ($in['way'] ?? '') === 'delivery' ? 'delivery' : 'pickup'; $addr = str($in['addr'] ?? '', 200);
  if ($name === '' || len($contact) < 4) fail('Укажи имя и контакт для связи.');
  if (!$s[$way]) fail('Этот способ получения сейчас недоступен.');
  if ($way === 'delivery' && $addr === '') fail('Укажи адрес доставки.');
  $by = []; foreach (publicData()['products'] as $p) $by[$p['id']] = $p;
  $items = []; $sum = 0.0;
  foreach (array_slice(is_array($in['items'] ?? null) ? $in['items'] : [], 0, 100) as $i) {
    $p = $by[str($i['id'] ?? '', 24)] ?? null; $n = (int)($i['n'] ?? 0);
    if (!$p || $p['stock'] === 'no') fail('Один из товаров закончился. Обнови страницу и проверь заказ.', 409);
    if ($n < 1 || $n > 99) fail('Проверь количество товаров.');
    if ($way === 'delivery' && ($p['listed'] || $p['pickup'])) fail('В заказе есть товары только с самовывозом.');
    $items[] = ['id' => $p['id'], 'n' => $n, 'name' => $p['name'], 'price' => $p['price']]; $sum += $p['price'] * $n;
  }
  if (!$items) fail('Заказ пустой.');
  $sum = round($sum, 2);
  if (isset($in['sum']) && abs((float)$in['sum'] - $sum) > 0.01) fail('Цены изменились. Обнови страницу и проверь заказ.', 409);
  if ($way === 'delivery' && $sum < $s['minDelivery']) fail('Сумма меньше минимальной для доставки.');
  if (!limit('order', 10, 3600)) fail('Слишком много заказов подряд. Попробуй через час или напиши магазину.', 429);
  $o = ['n' => 0, 'at' => (int)round(microtime(true) * 1000), 'status' => 'new', 'name' => $name, 'contact' => $contact, 'way' => $way, 'addr' => $way === 'delivery' ? $addr : '', 'note' => str($in['note'] ?? '', 500), 'items' => $items, 'sum' => $sum, 'currency' => $s['currency']];
  change('orders', ['seq' => 0, 'list' => []], function (&$d) use (&$o) { $o['n'] = ++$d['seq']; $d['list'][] = $o; $d['list'] = array_slice($d['list'], -3000); });
  $t = "Новый заказ №{$o['n']}\n\n"; foreach ($items as $i) $t .= "- {$i['name']}, {$i['n']} шт.\n";
  $t .= "\nИтого: $sum {$s['currency']}\n" . ($way === 'delivery' ? "Доставка: $addr" : 'Самовывоз') . "\n$name, $contact" . ($o['note'] !== '' ? "\n{$o['note']}" : '');
  telegram(cut($t, 3900));
  return $o['n'];
}
function telegram(string $text): bool {
  global $CFG; $t = readData('private', []); if (empty($t['token']) || empty($t['chat'])) return false;
  $url = rtrim($CFG['telegram_api'] ?? 'https://api.telegram.org', '/') . '/bot' . $t['token'] . '/sendMessage'; $body = json_encode(['chat_id' => $t['chat'], 'text' => $text]);
  if (function_exists('curl_init')) { $c = curl_init($url); curl_setopt_array($c, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $body, CURLOPT_HTTPHEADER => ['Content-Type: application/json'], CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 6, CURLOPT_CONNECTTIMEOUT => 4]); $r = curl_exec($c); curl_close($c); }
  else $r = @file_get_contents($url, false, stream_context_create(['http' => ['method' => 'POST', 'header' => 'Content-Type: application/json', 'content' => $body, 'timeout' => 6, 'ignore_errors' => true]]));
  return !empty(json_decode((string)$r, true)['ok']);
}
