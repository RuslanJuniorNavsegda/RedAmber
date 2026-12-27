<?php
// Общие функции: чтение и запись данных. Файлы в data начинаются с PHP-заглушки, поэтому их нельзя открыть по ссылке.
declare(strict_types=1);
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'lib.php') { http_response_code(404); exit; }
$CFG = is_file(__DIR__ . '/config.php') ? (array)require __DIR__ . '/config.php' : [];
const STUB = "<?php http_response_code(404);exit;?>\n";

function path(string $n): string { return __DIR__ . "/data/$n.php"; }
function readData(string $n, array $def): array {
  if (!is_file(path($n))) return $def;
  $d = json_decode(substr((string)file_get_contents(path($n)), strlen(STUB)), true);
  if (!is_array($d)) throw new RuntimeException("Файл data/$n.php повреждён. Восстанови его из копии.");
  return $d;
}
// Меняет файл под блокировкой, чтобы два сохранения не затёрли друг друга
function change(string $n, array $def, callable $f): void {
  $l = @fopen(__DIR__ . '/data/lock.php', 'c'); if (!$l) throw new RuntimeException('Папка data недоступна для записи. Дай ей права 755 или 775.');
  flock($l, LOCK_EX);
  try {
    $d = readData($n, $def); $f($d);
    $j = json_encode($d, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_THROW_ON_ERROR); $t = path($n) . '.' . bin2hex(random_bytes(4)) . '.php';
    if (@file_put_contents($t, STUB . $j) === false || !@rename($t, path($n))) throw new RuntimeException('Не удалось записать данные. Проверь права папки data и место на диске.');
    if (function_exists('opcache_invalidate')) @opcache_invalidate(path($n), true);
  } finally { flock($l, LOCK_UN); fclose($l); }
}
function defaults(): array { static $d; if (!$d) { $t = (string)file_get_contents(__DIR__ . '/js/defaults.js'); $a = strpos($t, 'window.RA_DEFAULTS=') + 19; $d = json_decode(rtrim(substr($t, $a), "; \r\n"), true); } return $d; }
function shop(): array { $d = readData('shop', defaults()); $d['settings'] += defaults()['settings']; return $d; }
function changeShop(callable $f): void { change('shop', defaults(), $f); }
function publicData(): array {
  $d = shop(); $cats = array_values(array_filter($d['cats'], fn($c) => $c['on'])); $ids = array_column($cats, 'id'); $list = $d['settings']['listOn'];
  $d['products'] = array_values(array_filter($d['products'], fn($p) => $p['on'] && ($p['listed'] ? $list : in_array($p['cat'], $ids, true)))); $d['cats'] = $cats;
  return $d;
}
function who(string $k): string { return $k . ':' . substr(sha1(($_SERVER['REMOTE_ADDR'] ?? '') . __DIR__), 0, 16); }
function limit(string $k, int $max, int $sec): bool {
  $ok = true; $k = who($k);
  change('rate', [], function (&$d) use ($k, $max, $sec, &$ok) { $now = time(); foreach ($d as $x => $t) { $d[$x] = array_values(array_filter($t, fn($v) => $v > $now - 3600)); if (!$d[$x]) unset($d[$x]); }
    $n = count(array_filter($d[$k] ?? [], fn($v) => $v > $now - $sec)); $ok = $n < $max; if ($ok) $d[$k][] = $now; });
  return $ok;
}
function unlimit(string $k): void { $k = who($k); change('rate', [], function (&$d) use ($k) { unset($d[$k]); }); }
