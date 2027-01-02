<?php
/**
 * Plugin Name: wolmuti Software (download, statistiche, segnalazioni)
 * Description: Download dei programmi wolmuti senza passare da GitHub, statistiche anonime di installazione, segnalazioni dai programmi a support@wolmuti.com, avviso nuove versioni. Pannello in Bacheca > Software wolmuti.
 * Version: 1.0.0
 * Author: wolmuti
 *
 * Si può usare come plugin (cartella wp-content/plugins/wolmuti-software/) oppure incollato in Code Snippets
 * (senza la prima riga "<?php"), con "Esegui ovunque".
 *
 * API REST (namespace wolmuti/v1):
 *   POST   /wp-json/wolmuti/v1/installazione   evento anonimo di installazione/aggiornamento
 *   POST   /wp-json/wolmuti/v1/ping            statistiche d'uso giornaliere (solo con consenso nel programma)
 *   DELETE /wp-json/wolmuti/v1/ping?id=...     cancellazione dati di un'installazione
 *   POST   /wp-json/wolmuti/v1/feedback        segnalazione -> email a support@wolmuti.com + archivio
 *   GET    /wp-json/wolmuti/v1/versione?app=   ultima versione pubblicata
 * Download: https://wolmuti.com/scarica/<file> (il file arriva da GitHub Releases ma l'utente resta su wolmuti.com).
 * Pagine: shortcode [wolmuti_download app="gestionale-base" lang="it|en"].
 * Nessun indirizzo IP viene salvato.
 */

if (!defined('ABSPATH')) {
	exit;
}

const WOLMUTI_SW_DB_VERSION = 2;
const WOLMUTI_SW_SUPPORT = 'support@wolmuti.com';

/* ------------------------------------------------------------------ */
/* Configurazione dei programmi (modificabile da Bacheca > Software wolmuti > Impostazioni) */
/* ------------------------------------------------------------------ */

function wolmuti_sw_default_config() {
	return [
		'gestionale-base' => [
			'nome'     => 'Wolmuti Gestionale Base',
			'nome_en'  => 'Wolmuti Gestionale Base',
			'versione' => '0.5.0-beta.3',
			'data'     => '2027-01-02',
			'repo'     => 'wolmuti/wolmuti-gestionale-base-releases',
			'tag'      => 'v0.5.0-beta.3',
			'pagina'   => 'https://wolmuti.com/gestionale-base/',
			'youtube_it' => 'https://youtu.be/z6w1X27iUWw',
			'youtube_en' => 'https://youtu.be/HLsbcnPoquo',
			'file' => [
				['os' => 'windows', 'nome' => 'WolmutiGestionaleBase_0.5.0-beta.3_windows_x64-setup.exe', 'it' => 'Windows 10/11 (64 bit) - installer .exe', 'en' => 'Windows 10/11 (64-bit) - .exe installer'],
				['os' => 'windows', 'nome' => 'WolmutiGestionaleBase_0.5.0-beta.3_windows_x64.zip', 'it' => 'Windows - installer compresso .zip con istruzioni', 'en' => 'Windows - compressed .zip installer with instructions'],
				['os' => 'macos', 'nome' => 'WolmutiGestionaleBase_0.5.0-beta.3_macos_universal.dmg', 'it' => 'macOS (Apple Silicon e Intel) - .dmg', 'en' => 'macOS (Apple Silicon and Intel) - .dmg'],
				['os' => 'macos', 'nome' => 'WolmutiGestionaleBase_0.5.0-beta.3_macos_universal.zip', 'it' => 'macOS - compresso .zip con istruzioni', 'en' => 'macOS - compressed .zip with instructions'],
				['os' => 'linux', 'nome' => 'WolmutiGestionaleBase_0.5.0-beta.3_linux_x64.deb', 'it' => 'Linux - .deb (Ubuntu, Debian, Mint)', 'en' => 'Linux - .deb (Ubuntu, Debian, Mint)'],
				['os' => 'linux', 'nome' => 'WolmutiGestionaleBase_0.5.0-beta.3_linux_x64.rpm', 'it' => 'Linux - .rpm (Fedora, openSUSE)', 'en' => 'Linux - .rpm (Fedora, openSUSE)'],
				['os' => 'linux', 'nome' => 'WolmutiGestionaleBase_0.5.0-beta.3_linux_x64.AppImage', 'it' => 'Linux - AppImage (tutte le distribuzioni)', 'en' => 'Linux - AppImage (any distribution)'],
				['os' => 'linux', 'nome' => 'WolmutiGestionaleBase_0.5.0-beta.3_linux_x64.zip', 'it' => 'Linux - compresso .zip con istruzioni', 'en' => 'Linux - compressed .zip with instructions'],
				['os' => 'manuale', 'lingua' => 'it', 'nome' => 'Manuale-Wolmuti-Gestionale-Base-0.5.0-beta.3-IT.pdf', 'it' => 'Manuale d\'uso in italiano (PDF)', 'en' => 'User guide in Italian (PDF)'],
				['os' => 'manuale', 'lingua' => 'en', 'nome' => 'User-Guide-Wolmuti-Gestionale-Base-0.5.0-beta.3-EN.pdf', 'it' => 'Manuale d\'uso in inglese (PDF)', 'en' => 'User guide in English (PDF)'],
			],
		],
	];
}

function wolmuti_sw_config() {
	$c = get_option('wolmuti_sw_config');
	return is_array($c) && $c ? $c : wolmuti_sw_default_config();
}

/* ------------------------------------------------------------------ */
/* Database                                                            */
/* ------------------------------------------------------------------ */

function wolmuti_sw_table($name) {
	global $wpdb;
	return $wpdb->prefix . 'wolmuti_' . $name;
}

function wolmuti_sw_install_db() {
	if ((int) get_option('wolmuti_sw_db') === WOLMUTI_SW_DB_VERSION) {
		return;
	}
	global $wpdb;
	require_once ABSPATH . 'wp-admin/includes/upgrade.php';
	$cs = $wpdb->get_charset_collate();
	$i = wolmuti_sw_table('installazioni');
	$p = wolmuti_sw_table('utilizzo');
	$d = wolmuti_sw_table('download');
	$f = wolmuti_sw_table('segnalazioni');
	dbDelta("CREATE TABLE $i (
		id bigint unsigned NOT NULL AUTO_INCREMENT,
		giorno date NOT NULL,
		app varchar(40) NOT NULL,
		evento varchar(20) NOT NULL,
		versione varchar(30) NOT NULL,
		versione_precedente varchar(30) NOT NULL DEFAULT '',
		os varchar(10) NOT NULL,
		arch varchar(20) NOT NULL DEFAULT '',
		lingua varchar(5) NOT NULL DEFAULT '',
		paese char(2) NOT NULL DEFAULT '',
		PRIMARY KEY  (id),
		KEY app_giorno (app, giorno)
	) $cs;");
	dbDelta("CREATE TABLE $p (
		id varchar(64) NOT NULL,
		app varchar(40) NOT NULL,
		versione varchar(30) NOT NULL,
		os varchar(10) NOT NULL,
		arch varchar(20) NOT NULL DEFAULT '',
		modalita varchar(10) NOT NULL DEFAULT '',
		paese char(2) NOT NULL DEFAULT '',
		prima_vista date NOT NULL,
		ultima_vista date NOT NULL,
		PRIMARY KEY  (id),
		KEY app_ultima (app, ultima_vista)
	) $cs;");
	dbDelta("CREATE TABLE $d (
		id bigint unsigned NOT NULL AUTO_INCREMENT,
		giorno date NOT NULL,
		app varchar(40) NOT NULL,
		file varchar(120) NOT NULL,
		os varchar(10) NOT NULL,
		paese char(2) NOT NULL DEFAULT '',
		PRIMARY KEY  (id),
		KEY app_giorno (app, giorno)
	) $cs;");
	dbDelta("CREATE TABLE $f (
		id bigint unsigned NOT NULL AUTO_INCREMENT,
		creata datetime NOT NULL,
		app varchar(40) NOT NULL,
		tipo varchar(20) NOT NULL,
		nome varchar(120) NOT NULL DEFAULT '',
		email varchar(190) NOT NULL DEFAULT '',
		versione varchar(30) NOT NULL DEFAULT '',
		os varchar(10) NOT NULL DEFAULT '',
		lingua varchar(5) NOT NULL DEFAULT '',
		messaggio text NOT NULL,
		testo longtext NOT NULL,
		stato varchar(20) NOT NULL DEFAULT 'nuova',
		email_inviata tinyint(1) NOT NULL DEFAULT 0,
		PRIMARY KEY  (id),
		KEY creata (creata)
	) $cs;");
	update_option('wolmuti_sw_db', WOLMUTI_SW_DB_VERSION);
}
add_action('init', 'wolmuti_sw_install_db');

/* ------------------------------------------------------------------ */
/* Utilità                                                             */
/* ------------------------------------------------------------------ */

function wolmuti_sw_clean($v, $max = 40) {
	return is_string($v) ? mb_substr(trim(wp_strip_all_tags($v)), 0, $max) : '';
}

function wolmuti_sw_os($v) {
	$v = strtolower(wolmuti_sw_clean($v, 10));
	return in_array($v, ['windows', 'linux', 'macos'], true) ? $v : '';
}

function wolmuti_sw_country($v) {
	$v = strtoupper(wolmuti_sw_clean($v, 2));
	return preg_match('/^[A-Z]{2}$/', $v) ? $v : '';
}

function wolmuti_sw_app($v) {
	$v = wolmuti_sw_clean($v, 40);
	return preg_match('/^[a-z0-9-]{2,40}$/', $v) ? $v : '';
}

/** Limite di richieste per minuto per indirizzo (l'IP è usato solo come chiave temporanea in forma di hash, non viene salvato). */
function wolmuti_sw_rate_limited($bucket, $max) {
	$ip = isset($_SERVER['REMOTE_ADDR']) ? (string) $_SERVER['REMOTE_ADDR'] : '';
	$key = 'wolmuti_rl_' . $bucket . '_' . substr(hash('sha256', $ip . wp_salt('nonce')), 0, 20);
	$n = (int) get_transient($key);
	if ($n >= $max) {
		return true;
	}
	set_transient($key, $n + 1, HOUR_IN_SECONDS);
	return false;
}

/** Paese del visitatore dalla lingua del browser (es. it-IT -> IT), senza usare l'IP. */
function wolmuti_sw_country_from_browser() {
	$al = isset($_SERVER['HTTP_ACCEPT_LANGUAGE']) ? (string) $_SERVER['HTTP_ACCEPT_LANGUAGE'] : '';
	if (preg_match('/^[a-z]{2,3}[-_]([A-Za-z]{2})\b/', $al, $m)) {
		return strtoupper($m[1]);
	}
	return '';
}

function wolmuti_sw_os_from_ua() {
	$ua = isset($_SERVER['HTTP_USER_AGENT']) ? (string) $_SERVER['HTTP_USER_AGENT'] : '';
	if (preg_match('/Android/i', $ua)) return 'android';
	if (preg_match('/iPhone|iPad|iPod/i', $ua)) return 'ios';
	if (preg_match('/Windows/i', $ua)) return 'windows';
	if (preg_match('/Mac OS X|Macintosh/i', $ua)) return 'macos';
	if (preg_match('/Linux|X11|BSD/i', $ua)) return 'linux';
	return 'altro';
}

/* ------------------------------------------------------------------ */
/* API REST                                                            */
/* ------------------------------------------------------------------ */

add_action('rest_api_init', function () {
	register_rest_route('wolmuti/v1', '/installazione', [
		'methods' => 'POST',
		'permission_callback' => '__return_true',
		'callback' => 'wolmuti_sw_api_installazione',
	]);
	register_rest_route('wolmuti/v1', '/ping', [
		['methods' => 'POST', 'permission_callback' => '__return_true', 'callback' => 'wolmuti_sw_api_ping'],
		['methods' => 'DELETE', 'permission_callback' => '__return_true', 'callback' => 'wolmuti_sw_api_ping_delete'],
	]);
	register_rest_route('wolmuti/v1', '/feedback', [
		'methods' => 'POST',
		'permission_callback' => '__return_true',
		'callback' => 'wolmuti_sw_api_feedback',
	]);
	register_rest_route('wolmuti/v1', '/aggiornamento', [
		'methods' => 'GET',
		'permission_callback' => '__return_true',
		'callback' => 'wolmuti_sw_api_aggiornamento',
	]);
	register_rest_route('wolmuti/v1', '/versione', [
		'methods' => 'GET',
		'permission_callback' => '__return_true',
		'callback' => 'wolmuti_sw_api_versione',
	]);
});

function wolmuti_sw_api_installazione(WP_REST_Request $r) {
	if (wolmuti_sw_rate_limited('inst', 30)) {
		return new WP_REST_Response(['error' => 'troppe richieste'], 429);
	}
	$app = wolmuti_sw_app($r->get_param('app'));
	$os = wolmuti_sw_os($r->get_param('os'));
	$evento = wolmuti_sw_clean($r->get_param('evento'), 20);
	if (!$app || !$os || !in_array($evento, ['installazione', 'aggiornamento'], true)) {
		return new WP_REST_Response(['error' => 'dati non validi'], 400);
	}
	global $wpdb;
	$wpdb->insert(wolmuti_sw_table('installazioni'), [
		'giorno' => current_time('Y-m-d', true),
		'app' => $app,
		'evento' => $evento,
		'versione' => wolmuti_sw_clean($r->get_param('versione'), 30) ?: '?',
		'versione_precedente' => wolmuti_sw_clean($r->get_param('versione_precedente'), 30),
		'os' => $os,
		'arch' => wolmuti_sw_clean($r->get_param('arch'), 20),
		'lingua' => wolmuti_sw_clean($r->get_param('lingua'), 5),
		'paese' => wolmuti_sw_country($r->get_param('paese')),
	]);
	return ['ok' => true];
}

function wolmuti_sw_api_ping(WP_REST_Request $r) {
	if (wolmuti_sw_rate_limited('ping', 30)) {
		return new WP_REST_Response(['error' => 'troppe richieste'], 429);
	}
	$id = wolmuti_sw_clean($r->get_param('id'), 64);
	$app = wolmuti_sw_app($r->get_param('app'));
	$os = wolmuti_sw_os($r->get_param('os'));
	if (!preg_match('/^[0-9a-f-]{16,64}$/i', $id) || !$app || !$os) {
		return new WP_REST_Response(['error' => 'dati non validi'], 400);
	}
	global $wpdb;
	$t = wolmuti_sw_table('utilizzo');
	$oggi = current_time('Y-m-d', true);
	$wpdb->query($wpdb->prepare(
		"INSERT INTO $t (id, app, versione, os, arch, modalita, paese, prima_vista, ultima_vista)
		 VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
		 ON DUPLICATE KEY UPDATE versione = VALUES(versione), os = VALUES(os), arch = VALUES(arch),
		   modalita = VALUES(modalita), paese = IF(VALUES(paese) = '', paese, VALUES(paese)), ultima_vista = VALUES(ultima_vista)",
		$id, $app, wolmuti_sw_clean($r->get_param('versione'), 30) ?: '?', $os, wolmuti_sw_clean($r->get_param('arch'), 20),
		wolmuti_sw_clean($r->get_param('modalita'), 10), wolmuti_sw_country($r->get_param('paese')), $oggi, $oggi
	));
	return ['ok' => true];
}

function wolmuti_sw_api_ping_delete(WP_REST_Request $r) {
	$id = wolmuti_sw_clean($r->get_param('id'), 64);
	if (!preg_match('/^[0-9a-f-]{16,64}$/i', $id)) {
		return new WP_REST_Response(['error' => 'dati non validi'], 400);
	}
	global $wpdb;
	$wpdb->delete(wolmuti_sw_table('utilizzo'), ['id' => $id]);
	return ['ok' => true];
}

function wolmuti_sw_api_feedback(WP_REST_Request $r) {
	if (wolmuti_sw_rate_limited('fb', 10)) {
		return new WP_REST_Response(['error' => 'troppe segnalazioni, riprova più tardi'], 429);
	}
	$app = wolmuti_sw_app($r->get_param('app'));
	$tipo = wolmuti_sw_clean($r->get_param('tipo'), 20);
	$messaggio = is_string($r->get_param('messaggio')) ? trim(mb_substr($r->get_param('messaggio'), 0, 10000)) : '';
	$testo = is_string($r->get_param('testo')) ? mb_substr($r->get_param('testo'), 0, 120000) : '';
	if (!$app || !in_array($tipo, ['problema', 'feedback', 'idea'], true) || mb_strlen($messaggio) < 5) {
		return new WP_REST_Response(['error' => 'dati non validi'], 400);
	}
	$email = sanitize_email((string) $r->get_param('email'));
	$nome = wolmuti_sw_clean($r->get_param('nome'), 120);
	$versione = wolmuti_sw_clean($r->get_param('versione'), 30);
	global $wpdb;
	$wpdb->insert(wolmuti_sw_table('segnalazioni'), [
		'creata' => current_time('mysql', true),
		'app' => $app,
		'tipo' => $tipo,
		'nome' => $nome,
		'email' => $email,
		'versione' => $versione,
		'os' => wolmuti_sw_os($r->get_param('os')),
		'lingua' => wolmuti_sw_clean($r->get_param('lingua'), 5),
		'messaggio' => $messaggio,
		'testo' => $testo,
	]);
	$id = (int) $wpdb->insert_id;
	$cfg = wolmuti_sw_config();
	$nomeApp = isset($cfg[$app]['nome']) ? $cfg[$app]['nome'] : $app;
	$oggetto = sprintf('[%s %s BETA] %s #%d', $nomeApp, $versione, $tipo, $id);
	$headers = ['Content-Type: text/plain; charset=UTF-8'];
	if ($email && is_email($email)) {
		$headers[] = 'Reply-To: ' . ($nome ? str_replace(["\r", "\n", '<', '>'], '', $nome) . ' ' : '') . '<' . $email . '>';
	}
	$corpo = $testo ?: $messaggio;
	$corpo .= "\n\n--\nArchivio: " . admin_url('admin.php?page=wolmuti-software&tab=segnalazioni&id=' . $id);
	$ok = wp_mail(WOLMUTI_SW_SUPPORT, $oggetto, $corpo, $headers);
	if ($ok) {
		$wpdb->update(wolmuti_sw_table('segnalazioni'), ['email_inviata' => 1], ['id' => $id]);
	}
	// La segnalazione è comunque salvata nell'archivio, anche se l'email non parte.
	return ['ok' => true, 'id' => $id];
}

/**
 * Aggiornamento automatico (plugin updater di Tauri). Nella configurazione del programma, 'aggiornamento' elenca
 * per piattaforma ("windows-x86_64", "darwin-aarch64", "darwin-x86_64", "linux-x86_64") il file da scaricare
 * (uno di quelli in 'file') e la sua firma ('sig'). Senza aggiornamenti risponde 204.
 */
function wolmuti_sw_api_aggiornamento(WP_REST_Request $r) {
	$app = wolmuti_sw_app($r->get_param('app'));
	$cfg = wolmuti_sw_config();
	if (!$app || empty($cfg[$app])) {
		return new WP_REST_Response(['error' => 'programma sconosciuto'], 404);
	}
	$c = $cfg[$app];
	$piattaforma = preg_replace('/[^a-z0-9_-]/', '', strtolower((string) $r->get_param('target'))) . '-' . preg_replace('/[^a-z0-9_]/', '', strtolower((string) $r->get_param('arch')));
	$attuale = preg_replace('/[^0-9A-Za-z.+-]/', '', (string) $r->get_param('current_version'));
	$voce = $c['aggiornamento'][$piattaforma] ?? null;
	if (!$voce || empty($voce['file']) || empty($voce['sig']) || ($attuale && version_compare($c['versione'], $attuale, '<='))) {
		return new WP_REST_Response(null, 204);
	}
	return [
		'version' => $c['versione'],
		'notes' => $c['note'] ?? '',
		'pub_date' => gmdate('Y-m-d\TH:i:s\Z', strtotime(($c['data'] ?? 'now') . ' 12:00:00 UTC')),
		'url' => home_url('/scarica/' . rawurlencode($voce['file'])),
		'signature' => $voce['sig'],
	];
}

function wolmuti_sw_api_versione(WP_REST_Request $r) {
	$app = wolmuti_sw_app($r->get_param('app'));
	$cfg = wolmuti_sw_config();
	if (!$app || empty($cfg[$app])) {
		return new WP_REST_Response(['error' => 'programma sconosciuto'], 404);
	}
	return ['versione' => $cfg[$app]['versione'], 'pagina' => $cfg[$app]['pagina'], 'note' => ''];
}

/* ------------------------------------------------------------------ */
/* Download: https://wolmuti.com/scarica/<file>                        */
/* Il file viene preso una volta da GitHub Releases, tenuto in cache   */
/* in wp-content/uploads/wolmuti-download/ e servito da wolmuti.com.   */
/* ------------------------------------------------------------------ */

add_action('init', function () {
	add_rewrite_rule('^scarica/([A-Za-z0-9._-]+)/?$', 'index.php?wolmuti_scarica=$matches[1]', 'top');
	if ((int) get_option('wolmuti_sw_rewrite') !== 1) {
		flush_rewrite_rules(false);
		update_option('wolmuti_sw_rewrite', 1);
	}
});
add_filter('query_vars', function ($v) {
	$v[] = 'wolmuti_scarica';
	return $v;
});

function wolmuti_sw_find_file($nome) {
	foreach (wolmuti_sw_config() as $app => $c) {
		foreach ($c['file'] as $f) {
			if ($f['nome'] === $nome) {
				return [$app, $c, $f];
			}
		}
	}
	return null;
}

function wolmuti_sw_cache_dir() {
	$u = wp_upload_dir();
	$dir = trailingslashit($u['basedir']) . 'wolmuti-download';
	if (!is_dir($dir)) {
		wp_mkdir_p($dir);
		// Niente elenco dei file e niente accesso diretto: si scarica solo da /scarica/.
		@file_put_contents($dir . '/index.html', '');
		@file_put_contents($dir . '/.htaccess', "Require all denied\nDeny from all\n");
	}
	return $dir;
}

/** Scarica il file da GitHub nella cache (una sola volta per versione). */
function wolmuti_sw_cached_file($c, $f) {
	// 'rev' (facoltativo) nel file della configurazione forza un nuovo download dopo aver sostituito il file con lo stesso nome.
	$dir = wolmuti_sw_cache_dir() . '/' . sanitize_file_name($c['tag'] . (empty($f['rev']) ? '' : '-r' . $f['rev']));
	wp_mkdir_p($dir);
	$path = $dir . '/' . $f['nome'];
	if (is_file($path) && filesize($path) > 0) {
		return $path;
	}
	// Prima la release GitHub, poi la cartella <tag>/ nel ramo main del repository dei rilasci.
	$urls = [
		'https://github.com/' . $c['repo'] . '/releases/download/' . rawurlencode($c['tag']) . '/' . rawurlencode($f['nome']),
		'https://raw.githubusercontent.com/' . $c['repo'] . '/main/' . rawurlencode($c['tag']) . '/' . rawurlencode($f['nome']),
	];
	@set_time_limit(600);
	foreach ($urls as $url) {
		$tmp = $path . '.part' . wp_generate_password(6, false);
		$res = wp_remote_get($url, ['timeout' => 600, 'stream' => true, 'filename' => $tmp, 'redirection' => 5, 'user-agent' => 'wolmuti.com']);
		if (!is_wp_error($res) && wp_remote_retrieve_response_code($res) === 200 && is_file($tmp) && filesize($tmp) > 0) {
			rename($tmp, $path);
			return $path;
		}
		@unlink($tmp);
	}
	return null;
}

add_action('template_redirect', function () {
	$nome = get_query_var('wolmuti_scarica');
	if (!$nome) {
		return;
	}
	$found = wolmuti_sw_find_file($nome);
	if (!$found) {
		status_header(404);
		nocache_headers();
		echo 'File non trovato / File not found';
		exit;
	}
	[$app, $c, $f] = $found;
	$path = wolmuti_sw_cached_file($c, $f);
	if (!$path) {
		status_header(503);
		nocache_headers();
		echo 'Download momentaneamente non disponibile, riprova tra poco. / Download temporarily unavailable, please try again shortly.';
		exit;
	}
	$ua = isset($_SERVER['HTTP_USER_AGENT']) ? (string) $_SERVER['HTTP_USER_AGENT'] : '';
	if (!preg_match('/bot|crawl|spider|preview|curl|wget/i', $ua) && (!isset($_SERVER['REQUEST_METHOD']) || $_SERVER['REQUEST_METHOD'] !== 'HEAD')) {
		global $wpdb;
		$wpdb->insert(wolmuti_sw_table('download'), [
			'giorno' => current_time('Y-m-d', true),
			'app' => $app,
			'file' => $f['nome'],
			'os' => wolmuti_sw_os_from_ua(),
			'paese' => wolmuti_sw_country_from_browser(),
		]);
	}
	while (ob_get_level()) {
		ob_end_clean();
	}
	@set_time_limit(0);
	if (substr($f['nome'], -4) === '.pdf') {
		header('Content-Type: application/pdf');
		header('Content-Disposition: inline; filename="' . $f['nome'] . '"');
	} else {
		header('Content-Type: application/octet-stream');
		header('Content-Disposition: attachment; filename="' . $f['nome'] . '"');
	}
	header('Content-Length: ' . filesize($path));
	header('X-Content-Type-Options: nosniff');
	header('Cache-Control: public, max-age=3600');
	if ($_SERVER['REQUEST_METHOD'] !== 'HEAD') {
		readfile($path);
	}
	exit;
});

/* ------------------------------------------------------------------ */
/* Shortcode della pagina download                                     */
/* ------------------------------------------------------------------ */

add_shortcode('wolmuti_download', function ($atts) {
	$a = shortcode_atts(['app' => 'gestionale-base', 'lang' => 'it'], $atts);
	$cfg = wolmuti_sw_config();
	if (empty($cfg[$a['app']])) {
		return '';
	}
	$c = $cfg[$a['app']];
	$en = $a['lang'] === 'en';
	$L = function ($it, $e) use ($en) {
		return $en ? $e : $it;
	};
	$nome = ($en && !empty($c['nome_en'])) ? $c['nome_en'] : $c['nome'];
	$os_nomi = ['windows' => 'Windows', 'macos' => 'macOS', 'linux' => 'Linux'];
	ob_start();
	?>
	<div class="wolmuti-dl">
		<style>
			.wolmuti-dl{--wp:#0f766e;--wa:#f6c945;font-family:inherit}
			.wolmuti-dl .wd-beta{display:inline-block;background:var(--wa);color:#1c2330;font-weight:800;font-size:12px;letter-spacing:.08em;padding:2px 8px;border-radius:4px;vertical-align:middle}
			.wolmuti-dl .wd-note{background:#fff8e1;border-left:4px solid var(--wa);padding:12px 16px;border-radius:6px;margin:16px 0;font-size:15px}
			.wolmuti-dl .wd-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px;margin:16px 0}
			.wolmuti-dl .wd-card{border:1px solid #dfe5e8;border-radius:12px;padding:16px;background:#fff}
			.wolmuti-dl .wd-card h3{margin:0 0 10px}
			.wolmuti-dl a.wd-btn{display:block;background:var(--wp);color:#fff;text-decoration:none;padding:10px 12px;border-radius:8px;margin:8px 0;font-weight:600;font-size:14px}
			.wolmuti-dl a.wd-btn.alt{background:#e6f4f1;color:#0b5b54}
			.wolmuti-dl .wd-video{position:relative;padding-top:56.25%;margin:16px 0;border-radius:12px;overflow:hidden}
			.wolmuti-dl .wd-video iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
			.wolmuti-dl small{color:#667085}
		</style>
		<h2><?php echo esc_html($nome); ?> <span class="wd-beta">BETA</span> <small><?php echo esc_html($L('versione', 'version') . ' ' . $c['versione']); ?></small></h2>
		<p><?php echo esc_html((!empty($c[$en ? 'descrizione_en' : 'descrizione_it']) ? $c[$en ? 'descrizione_en' : 'descrizione_it'] : $L(
			'Gestionale gratuito per micro e piccole imprese: clienti e fornitori, magazzino, preventivi, DDT, fatture e fattura elettronica XML (FatturaPA), scadenzario, backup automatico, uso su un PC o in rete (anche misto: server Windows con postazioni Mac o Linux, e viceversa). In italiano e inglese.',
			'Free management software for micro and small businesses: customers and suppliers, warehouse, quotes, delivery notes, invoices and Italian e-invoice XML (FatturaPA), due dates, automatic backup, single PC or network use (also mixed: a Windows server with Mac or Linux workstations, and vice versa). In Italian and English.'
		))); ?></p>
		<div class="wd-note">
			<strong>BETA.</strong>
			<?php echo esc_html($L(
				'Questa è una versione di prova gratuita: può contenere errori. È fornita senza garanzie e wolmuti non si assume responsabilità per problemi o danni al computer o ai dati, nei limiti di legge. Fai backup regolari. Il programma non è ancora firmato digitalmente: Windows e macOS possono mostrare un avviso; la firma arriverà con la versione ufficiale. A ogni installazione o aggiornamento il programma invia un messaggio anonimo per le nostre statistiche interne (disattivabile).',
				'This is a free test version: it may contain bugs. It is provided without warranty and wolmuti accepts no liability for problems or damage to your computer or data, within the limits of the law. Make regular backups. The program is not digitally signed yet: Windows and macOS may show a warning; signing will come with the official release. On every installation or update the program sends an anonymous message for our internal statistics (can be turned off).'
			)); ?>
		</div>
		<?php $yt = $en ? $c['youtube_en'] : $c['youtube_it']; if ($yt && preg_match('~(?:v=|youtu\.be/|embed/)([A-Za-z0-9_-]{11})~', $yt, $m)) : ?>
			<div class="wd-video"><iframe src="https://www.youtube-nocookie.com/embed/<?php echo esc_attr($m[1]); ?>" title="<?php echo esc_attr($nome); ?>" allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>
			<p><a href="<?php echo esc_url($yt); ?>" target="_blank" rel="noopener"><?php echo esc_html($L('Guarda il video su YouTube', 'Watch the video on YouTube')); ?></a></p>
		<?php endif; ?>
		<div class="wd-grid">
			<?php foreach ($os_nomi as $os => $label) : ?>
				<div class="wd-card">
					<h3><?php echo esc_html($label); ?></h3>
					<?php $first = true; foreach ($c['file'] as $f) : if ($f['os'] !== $os) continue; ?>
						<a class="wd-btn<?php echo $first ? '' : ' alt'; ?>" href="<?php echo esc_url(home_url('/scarica/' . $f['nome'])); ?>"><?php echo esc_html($en ? $f['en'] : $f['it']); ?></a>
					<?php $first = false; endforeach; ?>
				</div>
			<?php endforeach; ?>
		</div>
		<?php
		$manuali = array_values(array_filter($c['file'], function ($f) { return $f['os'] === 'manuale'; }));
		usort($manuali, function ($x, $y) use ($a) { return (($y['lingua'] ?? '') === $a['lang']) - ((($x['lingua'] ?? '') === $a['lang'])); });
		if ($manuali) : ?>
			<div class="wd-card" style="margin:16px 0">
				<h3><?php echo esc_html($L('Manuale d\'uso', 'User guide')); ?></h3>
				<?php foreach ($manuali as $i => $f) : ?>
					<a class="wd-btn<?php echo $i ? ' alt' : ''; ?>" href="<?php echo esc_url(home_url('/scarica/' . $f['nome'])); ?>" target="_blank" rel="noopener"><?php echo esc_html($en ? $f['en'] : $f['it']); ?></a>
				<?php endforeach; ?>
			</div>
		<?php endif; ?>
		<p><small><?php echo esc_html($L(
			'Scaricando e installando accetti la licenza d\'uso e le condizioni della beta, mostrate durante l\'installazione e al primo avvio. Assistenza e segnalazioni: ',
			'By downloading and installing you accept the license and beta terms, shown during installation and on first launch. Support and reports: '
		)); ?><a href="mailto:<?php echo esc_attr(WOLMUTI_SW_SUPPORT); ?>"><?php echo esc_html(WOLMUTI_SW_SUPPORT); ?></a></small></p>
	</div>
	<?php
	return ob_get_clean();
});

/* ------------------------------------------------------------------ */
/* Pannello in Bacheca: statistiche, segnalazioni, impostazioni        */
/* ------------------------------------------------------------------ */

add_action('admin_menu', function () {
	add_menu_page('Software wolmuti', 'Software wolmuti', 'manage_options', 'wolmuti-software', 'wolmuti_sw_admin', 'dashicons-chart-bar', 3);
});

function wolmuti_sw_rows($sql) {
	global $wpdb;
	return $wpdb->get_results($sql, ARRAY_A);
}

function wolmuti_sw_bars($rows, $title) {
	$max = 1;
	foreach ($rows as $r) {
		$max = max($max, (int) $r['n']);
	}
	echo '<div class="postbox" style="padding:12px 16px;min-width:280px;flex:1"><h3 style="margin-top:0">' . esc_html($title) . '</h3>';
	if (!$rows) {
		echo '<p class="description">Nessun dato</p>';
	}
	echo '<table class="widefat striped"><tbody>';
	foreach ($rows as $r) {
		$w = round(100 * (int) $r['n'] / $max);
		echo '<tr><td style="width:40%">' . esc_html($r['k'] === '' ? '?' : $r['k']) . '</td><td><div style="background:#0f766e;height:10px;border-radius:3px;width:' . (int) $w . '%"></div></td><td style="width:60px;text-align:right">' . (int) $r['n'] . '</td></tr>';
	}
	echo '</tbody></table></div>';
}

/** Esportazione CSV (prima che WordPress stampi la pagina). */
add_action('admin_init', function () {
	if (!isset($_GET['page'], $_GET['wolmuti_csv']) || $_GET['page'] !== 'wolmuti-software') {
		return;
	}
	if (!current_user_can('manage_options') || !wp_verify_nonce(isset($_GET['_wpnonce']) ? $_GET['_wpnonce'] : '', 'wolmuti_csv')) {
		wp_die('Non autorizzato');
	}
	$tab = sanitize_key($_GET['wolmuti_csv']);
	$map = ['installazioni' => 'installazioni', 'download' => 'download', 'utilizzo' => 'utilizzo', 'segnalazioni' => 'segnalazioni'];
	if (!isset($map[$tab])) {
		wp_die('Tabella sconosciuta');
	}
	$t = wolmuti_sw_table($map[$tab]);
	$cols = $tab === 'segnalazioni' ? 'id, creata, app, tipo, nome, email, versione, os, lingua, stato, messaggio' : '*';
	$rows = wolmuti_sw_rows("SELECT $cols FROM $t ORDER BY 1 DESC LIMIT 100000");
	header('Content-Type: text/csv; charset=utf-8');
	header('Content-Disposition: attachment; filename="wolmuti-' . $tab . '-' . gmdate('Y-m-d') . '.csv"');
	$out = fopen('php://output', 'w');
	fwrite($out, "\xEF\xBB\xBF");
	if ($rows) {
		fputcsv($out, array_keys($rows[0]), ';');
		foreach ($rows as $r) {
			fputcsv($out, $r, ';');
		}
	}
	exit;
});

function wolmuti_sw_admin() {
	if (!current_user_can('manage_options')) {
		return;
	}
	global $wpdb;
	$tab = isset($_GET['tab']) ? sanitize_key($_GET['tab']) : 'statistiche';
	$base = admin_url('admin.php?page=wolmuti-software');
	echo '<div class="wrap"><h1>Software wolmuti</h1><nav class="nav-tab-wrapper">';
	foreach (['statistiche' => 'Statistiche', 'segnalazioni' => 'Segnalazioni', 'impostazioni' => 'Impostazioni'] as $k => $v) {
		echo '<a class="nav-tab' . ($tab === $k ? ' nav-tab-active' : '') . '" href="' . esc_url($base . '&tab=' . $k) . '">' . esc_html($v) . '</a>';
	}
	echo '</nav>';
	if ($tab === 'segnalazioni') {
		wolmuti_sw_admin_segnalazioni($base);
	} elseif ($tab === 'impostazioni') {
		wolmuti_sw_admin_impostazioni();
	} else {
		wolmuti_sw_admin_statistiche($base);
	}
	echo '</div>';
}

function wolmuti_sw_admin_statistiche($base) {
	global $wpdb;
	$giorni = isset($_GET['giorni']) ? max(7, min(3650, (int) $_GET['giorni'])) : 90;
	$app = isset($_GET['app']) ? wolmuti_sw_app($_GET['app']) : '';
	$dal = gmdate('Y-m-d', time() - $giorni * DAY_IN_SECONDS);
	$i = wolmuti_sw_table('installazioni');
	$u = wolmuti_sw_table('utilizzo');
	$d = wolmuti_sw_table('download');
	$wa = $app ? $wpdb->prepare(' AND app = %s', $app) : '';
	$w = $wpdb->prepare(' WHERE giorno >= %s', $dal) . $wa;
	$tot_inst = (int) $wpdb->get_var("SELECT COUNT(*) FROM $i $w AND evento = 'installazione'");
	$tot_agg = (int) $wpdb->get_var("SELECT COUNT(*) FROM $i $w AND evento = 'aggiornamento'");
	$tot_dl = (int) $wpdb->get_var("SELECT COUNT(*) FROM $d $w");
	$attive = (int) $wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM $u WHERE ultima_vista >= %s", gmdate('Y-m-d', time() - 30 * DAY_IN_SECONDS)) . $wa);
	$csv = function ($t) use ($base) {
		return esc_url(wp_nonce_url($base . '&wolmuti_csv=' . $t, 'wolmuti_csv'));
	};
	echo '<form method="get" style="margin:14px 0"><input type="hidden" name="page" value="wolmuti-software">';
	echo 'Periodo: <select name="giorni">';
	foreach ([7 => '7 giorni', 30 => '30 giorni', 90 => '90 giorni', 365 => '1 anno', 3650 => 'Tutto'] as $k => $v) {
		echo '<option value="' . (int) $k . '"' . selected($giorni, $k, false) . '>' . esc_html($v) . '</option>';
	}
	echo '</select> Programma: <select name="app"><option value="">Tutti</option>';
	foreach (array_unique(array_merge(array_keys(wolmuti_sw_config()), $wpdb->get_col("SELECT DISTINCT app FROM $i"))) as $k) {
		echo '<option value="' . esc_attr($k) . '"' . selected($app, $k, false) . '>' . esc_html($k) . '</option>';
	}
	echo '</select> <button class="button">Aggiorna</button></form>';
	echo '<div style="display:flex;gap:12px;flex-wrap:wrap">';
	foreach ([['Nuove installazioni', $tot_inst], ['Aggiornamenti', $tot_agg], ['Download dal sito', $tot_dl], ['Installazioni attive (30 gg, con consenso)', $attive]] as $card) {
		echo '<div class="postbox" style="padding:12px 18px;min-width:200px"><div class="description">' . esc_html($card[0]) . '</div><div style="font-size:28px;font-weight:600;margin-top:6px">' . (int) $card[1] . '</div></div>';
	}
	echo '</div>';
	echo '<p>Esporta CSV: <a href="' . $csv('installazioni') . '">installazioni</a> · <a href="' . $csv('download') . '">download</a> · <a href="' . $csv('utilizzo') . '">utilizzo</a> · <a href="' . $csv('segnalazioni') . '">segnalazioni</a></p>';
	echo '<div style="display:flex;gap:12px;flex-wrap:wrap">';
	wolmuti_sw_bars(wolmuti_sw_rows("SELECT os k, COUNT(*) n FROM $i $w GROUP BY os ORDER BY n DESC"), 'Installazioni per sistema operativo');
	wolmuti_sw_bars(wolmuti_sw_rows("SELECT paese k, COUNT(*) n FROM $i $w GROUP BY paese ORDER BY n DESC LIMIT 30"), 'Installazioni per paese');
	wolmuti_sw_bars(wolmuti_sw_rows("SELECT versione k, COUNT(*) n FROM $i $w GROUP BY versione ORDER BY n DESC LIMIT 15"), 'Installazioni per versione');
	wolmuti_sw_bars(wolmuti_sw_rows("SELECT lingua k, COUNT(*) n FROM $i $w GROUP BY lingua ORDER BY n DESC"), 'Installazioni per lingua');
	wolmuti_sw_bars(wolmuti_sw_rows("SELECT giorno k, COUNT(*) n FROM $i $w GROUP BY giorno ORDER BY giorno DESC LIMIT 60"), 'Installazioni e aggiornamenti per giorno');
	wolmuti_sw_bars(wolmuti_sw_rows("SELECT os k, COUNT(*) n FROM $d $w GROUP BY os ORDER BY n DESC"), 'Download per sistema del visitatore');
	wolmuti_sw_bars(wolmuti_sw_rows("SELECT file k, COUNT(*) n FROM $d $w GROUP BY file ORDER BY n DESC LIMIT 20"), 'Download per file');
	wolmuti_sw_bars(wolmuti_sw_rows("SELECT paese k, COUNT(*) n FROM $d $w GROUP BY paese ORDER BY n DESC LIMIT 30"), 'Download per paese (lingua del browser)');
	echo '</div><p class="description">Nessun indirizzo IP viene salvato. Il paese delle installazioni è quello impostato sul computer dell\'utente; quello dei download è ricavato dalla lingua del browser.</p>';
}

function wolmuti_sw_admin_segnalazioni($base) {
	global $wpdb;
	$t = wolmuti_sw_table('segnalazioni');
	if (isset($_POST['wolmuti_stato'], $_POST['id']) && check_admin_referer('wolmuti_stato')) {
		$stato = sanitize_key($_POST['wolmuti_stato']);
		if (in_array($stato, ['nuova', 'in-corso', 'risolta', 'archiviata'], true)) {
			$wpdb->update($t, ['stato' => $stato], ['id' => (int) $_POST['id']]);
			echo '<div class="notice notice-success"><p>Stato aggiornato.</p></div>';
		}
	}
	if (!empty($_GET['id'])) {
		$r = $wpdb->get_row($wpdb->prepare("SELECT * FROM $t WHERE id = %d", (int) $_GET['id']), ARRAY_A);
		if ($r) {
			echo '<p><a href="' . esc_url($base . '&tab=segnalazioni') . '">&larr; Tutte le segnalazioni</a></p>';
			echo '<h2>#' . (int) $r['id'] . ' · ' . esc_html($r['tipo']) . ' · ' . esc_html($r['app'] . ' ' . $r['versione']) . '</h2>';
			echo '<p>' . esc_html($r['creata']) . ' UTC · ' . esc_html($r['os']) . ' · ' . esc_html($r['lingua']) . ' · ' . esc_html($r['nome']) . ' ' . ($r['email'] ? '<a href="mailto:' . esc_attr($r['email']) . '">' . esc_html($r['email']) . '</a>' : '') . ' · email a support: ' . ($r['email_inviata'] ? 'inviata' : '<strong>non inviata</strong>') . '</p>';
			echo '<form method="post">';
			wp_nonce_field('wolmuti_stato');
			echo '<input type="hidden" name="id" value="' . (int) $r['id'] . '"><select name="wolmuti_stato">';
			foreach (['nuova', 'in-corso', 'risolta', 'archiviata'] as $s) {
				echo '<option' . selected($r['stato'], $s, false) . '>' . esc_html($s) . '</option>';
			}
			echo '</select> <button class="button button-primary">Salva stato</button></form>';
			echo '<h3>Messaggio</h3><div style="background:#fff;border:1px solid #ddd;padding:12px;white-space:pre-wrap">' . esc_html($r['messaggio']) . '</div>';
			echo '<h3>Dettagli e log</h3><pre style="background:#0b1d24;color:#cfe7e3;padding:12px;max-height:500px;overflow:auto;white-space:pre-wrap">' . esc_html($r['testo']) . '</pre>';
			return;
		}
	}
	$rows = wolmuti_sw_rows("SELECT id, creata, app, tipo, nome, email, versione, os, stato, email_inviata, LEFT(messaggio, 140) messaggio FROM $t ORDER BY id DESC LIMIT 300");
	echo '<p>Le segnalazioni inviate dai programmi arrivano anche per email a ' . esc_html(WOLMUTI_SW_SUPPORT) . '.</p>';
	echo '<table class="widefat striped"><thead><tr><th>#</th><th>Data (UTC)</th><th>Programma</th><th>Tipo</th><th>Da</th><th>Messaggio</th><th>Stato</th></tr></thead><tbody>';
	if (!$rows) {
		echo '<tr><td colspan="7">Nessuna segnalazione.</td></tr>';
	}
	foreach ($rows as $r) {
		$link = esc_url($base . '&tab=segnalazioni&id=' . (int) $r['id']);
		echo '<tr><td><a href="' . $link . '">' . (int) $r['id'] . '</a></td><td>' . esc_html($r['creata']) . '</td><td>' . esc_html($r['app'] . ' ' . $r['versione'] . ' · ' . $r['os']) . '</td><td>' . esc_html($r['tipo']) . '</td><td>' . esc_html(trim($r['nome'] . ' ' . $r['email'])) . '</td><td><a href="' . $link . '">' . esc_html($r['messaggio']) . '</a></td><td>' . esc_html($r['stato']) . ($r['email_inviata'] ? '' : ' <span title="email non partita">⚠</span>') . '</td></tr>';
	}
	echo '</tbody></table>';
}

function wolmuti_sw_admin_impostazioni() {
	if (isset($_POST['wolmuti_config']) && check_admin_referer('wolmuti_config')) {
		$json = json_decode(wp_unslash($_POST['wolmuti_config']), true);
		if (is_array($json)) {
			update_option('wolmuti_sw_config', $json);
			echo '<div class="notice notice-success"><p>Impostazioni salvate.</p></div>';
		} else {
			echo '<div class="notice notice-error"><p>JSON non valido: niente salvato.</p></div>';
		}
	}
	if (isset($_POST['wolmuti_test_mail']) && check_admin_referer('wolmuti_config')) {
		$ok = wp_mail(WOLMUTI_SW_SUPPORT, 'Prova invio segnalazioni wolmuti', 'Se leggi questa email, le segnalazioni dei programmi arrivano correttamente.');
		echo '<div class="notice ' . ($ok ? 'notice-success' : 'notice-error') . '"><p>' . ($ok ? 'Email di prova inviata a ' : 'Invio non riuscito verso ') . esc_html(WOLMUTI_SW_SUPPORT) . '.</p></div>';
	}
	echo '<p>Per pubblicare una nuova versione: carica i file in una nuova release su GitHub, poi aggiorna qui <code>versione</code>, <code>tag</code> e i nomi dei file. I programmi già installati vedranno l\'avviso di aggiornamento.</p>';
	echo '<form method="post">';
	wp_nonce_field('wolmuti_config');
	echo '<textarea name="wolmuti_config" rows="30" style="width:100%;font-family:monospace">' . esc_textarea(wp_json_encode(wolmuti_sw_config(), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) . '</textarea>';
	echo '<p><button class="button button-primary">Salva</button> <button class="button" name="wolmuti_test_mail" value="1">Invia email di prova a ' . esc_html(WOLMUTI_SW_SUPPORT) . '</button></p></form>';
}
