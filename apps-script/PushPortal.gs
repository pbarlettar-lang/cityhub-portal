/**
 * Notificaciones del portal CityHub (Web Push con VAPID, sin Firebase). Copiado de Water App (Push.gs) y adaptado.
 * Archivo nuevo "PushPortal" en el proyecto de Apps Script del portal. NO toca nada de Water App.
 *
 * Instalar (en el editor del portal, recargado justo antes):
 *  1. Crear archivo PushPortal y pegar esto.
 *  2. En doGet(e), al principio:  if (q.api === 'pushUltimo') return pushUltimoGet_(q.ep);
 *  3. Revisar que sesion_(tok) devuelva {codigo, correo, nombre, rol}; si no, ajustar usuarioPush_().
 *  4. En Index.html: botón «Activar avisos» que llama apiPushClave(tok) y manda al padre
 *     {ch:1,op:"pushActivar",clave}; al recibir {op:"pushSub",ok,sub,disp} llamar apiPushGuardar(tok, sub, disp).
 *     En la app de iPhone (ses.app==1) no mostrar el botón: allá van las nativas (APNs) cuando haya cuenta de Apple.
 *  5. Ejecutar probarPushPortal() una vez (crea las claves y las pestañas Push y Avisos en la hoja del portal).
 * Nada sale a clientes sin OK de Paolo: pushA_() solo se llama desde donde él apruebe (recibo nuevo, pedido VH a recepción).
 */
const PUSH_SUJETO = 'https://portal.cityhub.com.co';
const PUSH_COLS = ['Fecha', 'Código', 'Correo', 'Nombre', 'Endpoint', 'Clave p256dh', 'Clave auth', 'Dispositivo', 'Activo (Sí/No)', 'Último error'];
const AVISO_COLS = ['Fecha', 'ID', 'Título', 'Mensaje', 'Ruta', 'Para', 'Enviados', 'Fallidos', 'Enviado por'];
const PUSH_HOSTS = /^https:\/\/([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com|wns2-[a-z0-9-]+\.notify\.windows\.com)\//i;
const ZONA_PUSH = 'America/Bogota';

function hojaPush_(nombre, cols) {
  const ss = pss_(); let sh = ss.getSheetByName(nombre);
  if (!sh) { sh = ss.insertSheet(nombre); sh.appendRow(cols); sh.setFrozenRows(1); }
  return sh;
}
const pushHoja_ = () => hojaPush_('Push', PUSH_COLS);
const avisosHoja_ = () => hojaPush_('Avisos', AVISO_COLS);
const pushFilas_ = () => { const sh = pushHoja_(), n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, PUSH_COLS.length).getValues(); };
const siPush_ = v => /^s/i.test(String(v));
const hoyPush_ = () => Utilities.formatDate(new Date(), ZONA_PUSH, 'yyyy-MM-dd HH:mm');
function usuarioPush_(tok) { const u = sesion_(tok); if (!u) throw new Error('Sesión vencida'); return u; }

/* ---------- API del portal ---------- */
function apiPushClave(tok) { usuarioPush_(tok); return { ok: true, clave: clavesPush_().publica }; }

function apiPushGuardar(tok, sub, disp) {
  const u = usuarioPush_(tok), ep = String(sub && sub.endpoint || '');
  if (!PUSH_HOSTS.test(ep) || ep.length > 1000) return { ok: false, error: 'Suscripción no válida.' };
  const k = sub.keys || {}, lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = pushHoja_(), filas = pushFilas_(), i = filas.findIndex(r => r[4] === ep);
    const fila = [hoyPush_(), u.codigo || '', u.correo || '', u.nombre || '', ep, String(k.p256dh || '').slice(0, 200), String(k.auth || '').slice(0, 100), String(disp || '').slice(0, 30), 'Sí', ''];
    if (i >= 0) sh.getRange(i + 2, 1, 1, fila.length).setValues([fila]); else sh.appendRow(fila);
  } finally { lock.releaseLock(); }
  return { ok: true };
}

function apiPushQuitar(tok, ep) {
  const u = usuarioPush_(tok), filas = pushFilas_(), i = filas.findIndex(r => r[4] === String(ep) && r[2] === u.correo);
  if (i >= 0) pushHoja_().getRange(i + 2, 9).setValue('No');
  return { ok: true };
}

/** Lo pide el celular (sw.js) al recibir el toque: el último aviso que es para ese celular. Sin datos de otros. */
function pushUltimoGet_(ep) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  const sub = pushFilas_().find(r => String(r[4]) === String(ep || ''));
  if (!sub) return out({ ok: true, aviso: null });
  const sh = avisosHoja_(), n = sh.getLastRow(); if (n < 2) return out({ ok: true, aviso: null });
  const filas = sh.getRange(Math.max(2, n - 49), 1, Math.min(50, n - 1), AVISO_COLS.length).getValues().reverse();
  const r = filas.find(x => String(x[5]).split(',').map(s => s.trim()).some(p => p === 'Todos' || p === String(sub[1]) || p === String(sub[2])));
  return out({ ok: true, aviso: r ? { id: String(r[1]), titulo: String(r[2]), texto: String(r[3]), ruta: String(r[4] || '') } : null });
}

/** Envía un aviso. para = lista de códigos de cliente (C1, VH2…) y/o correos, o ['Todos']. */
function pushA_(para, titulo, texto, ruta, quien) {
  para = (para || []).map(String);
  const subs = pushFilas_().map((r, i) => ({ fila: i + 2, codigo: String(r[1]), correo: String(r[2]), ep: String(r[4]), activo: siPush_(r[8]) }))
    .filter(s => s.activo && (para.indexOf('Todos') >= 0 || para.indexOf(s.codigo) >= 0 || para.indexOf(s.correo) >= 0));
  if (!subs.length) return { ok: false, enviados: 0 };
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const sh = avisosHoja_(), id = 'AV-' + Utilities.formatDate(new Date(), ZONA_PUSH, 'yyyyMMddHHmmss');
    sh.appendRow([hoyPush_(), id, String(titulo).slice(0, 60), String(texto).slice(0, 200), String(ruta || ''), para.join(', '), '', '', quien || 'Portal']);
    const filaAviso = sh.getLastRow(); SpreadsheetApp.flush();
    const res = enviarPush_(subs.map(s => s.ep)), ph = pushHoja_();
    res.forEach((r, i) => { if (!r.ok && (r.code === 404 || r.code === 410)) ph.getRange(subs[i].fila, 9, 1, 2).setValues([['No', 'Vencida ' + hoyPush_()]]); else if (!r.ok) ph.getRange(subs[i].fila, 10).setValue(r.code + ' ' + hoyPush_()); });
    const enviados = res.filter(r => r.ok).length;
    sh.getRange(filaAviso, 7, 1, 2).setValues([[enviados, res.length - enviados]]);
    return { ok: true, enviados, fallidos: res.length - enviados };
  } finally { lock.releaseLock(); }
}

/** Para probar desde el editor: crea claves y pestañas y cuenta suscritos. */
function probarPushPortal() { console.log('Clave pública: ' + clavesPush_().publica); console.log('Suscritos activos: ' + pushFilas_().filter(r => siPush_(r[8])).length); avisosHoja_(); }

/* ---------- Envío ---------- */
function enviarPush_(endpoints) {
  const k = clavesPush_(), jwts = {}, out = [];
  for (let i = 0; i < endpoints.length; i += 50) {
    const lote = endpoints.slice(i, i + 50);
    const reqs = lote.map(ep => {
      const aud = ep.match(/^https:\/\/[^\/]+/)[0]; jwts[aud] = jwts[aud] || jwtVapid_(aud, k);
      const headers = { Authorization: 'vapid t=' + jwts[aud] + ', k=' + k.publica, TTL: '86400', Urgency: 'high' };
      if (!/push\.apple\.com/i.test(aud)) headers.Topic = 'aviso';   // Apple rechaza Topic (lección de Water App)
      return { url: ep, method: 'post', muteHttpExceptions: true, followRedirects: false, headers };
    });
    let resp; try { resp = UrlFetchApp.fetchAll(reqs); } catch (e) { console.error(e); resp = lote.map(() => null); }
    resp.forEach(r => { const c = r ? r.getResponseCode() : 0; out.push({ ok: c >= 200 && c < 300, code: c }); });
  }
  return out;
}

function jwtVapid_(aud, k) {
  const b64 = s => pushB64u_(pushUtf8_(s));
  const datos = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' +
    b64(JSON.stringify({ aud: aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: PUSH_SUJETO }));
  return datos + '.' + pushB64u_(p256Firmar_(pushUtf8_(datos), BigInt('0x' + pushHex_(pushB64uDec_(k.privada)))));
}

function clavesPush_() {
  const props = PropertiesService.getScriptProperties();
  let pub = props.getProperty('PUSH_VAPID_PUBLICA'), priv = props.getProperty('PUSH_VAPID_PRIVADA');
  if (pub && priv) return { publica: pub, privada: priv };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    pub = props.getProperty('PUSH_VAPID_PUBLICA'); priv = props.getProperty('PUSH_VAPID_PRIVADA');
    if (pub && priv) return { publica: pub, privada: priv };
    // 256 bits al azar: UUID v4 de Java (SecureRandom) pasados por SHA-256
    let semilla = '';
    for (let i = 0; i < 6; i++) semilla += Utilities.getUuid();
    const d = BigInt('0x' + pushHex_(pushSha256_(pushUtf8_(semilla + Date.now())))) % (P256.n - B1_) + B1_;
    const Q = p256Mul_(d, [P256.gx, P256.gy]);
    priv = pushB64u_(pushBytes_(d, 32));
    pub = pushB64u_([4].concat(pushBytes_(Q[0], 32), pushBytes_(Q[1], 32)));
    props.setProperties({ PUSH_VAPID_PUBLICA: pub, PUSH_VAPID_PRIVADA: priv });
    return { publica: pub, privada: priv };
  } finally { lock.releaseLock(); }
}

/* ---------- ECDSA P-256 (ES256) con BigInt ---------- */
// Apps Script no acepta literales BigInt (1n), por eso se crean así
const B0_ = BigInt(0), B1_ = BigInt(1), B2_ = BigInt(2), B3_ = BigInt(3), B4_ = BigInt(4), B8_ = BigInt(8);

const P256 = {
  p: BigInt('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff'),
  n: BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'),
  gx: BigInt('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'),
  gy: BigInt('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')
};
const pushMod_ = (a, m) => { const r = a % m; return r < B0_ ? r + m : r; };
function pushInv_(a, m) {   // inverso modular (Euclides extendido)
  let [r0, r1, s0, s1] = [pushMod_(a, m), m, B1_, B0_];
  while (r1 !== B0_) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; }
  return pushMod_(s0, m);
}
// Coordenadas jacobianas [X, Y, Z]; Z = 0 es el punto al infinito
function jDoble_(P) {
  const p = P256.p, [X, Y, Z] = P;
  if (Z === B0_ || Y === B0_) return [B0_, B1_, B0_];
  const YY = Y * Y % p, S = B4_ * X * YY % p, ZZ = Z * Z % p;
  const M = B3_ * (X - ZZ) * (X + ZZ) % p;   // a = -3
  const X3 = pushMod_(M * M - B2_ * S, p);
  return [X3, pushMod_(M * (S - X3) - B8_ * YY * YY, p), B2_ * Y * Z % p];
}
function jSuma_(P, Q) {
  const p = P256.p;
  if (P[2] === B0_) return Q; if (Q[2] === B0_) return P;
  const Z1Z1 = P[2] * P[2] % p, Z2Z2 = Q[2] * Q[2] % p;
  const U1 = P[0] * Z2Z2 % p, U2 = Q[0] * Z1Z1 % p;
  const S1 = P[1] * Q[2] % p * Z2Z2 % p, S2 = Q[1] * P[2] % p * Z1Z1 % p;
  if (U1 === U2) return S1 === S2 ? jDoble_(P) : [B0_, B1_, B0_];
  const H = pushMod_(U2 - U1, p), R = pushMod_(S2 - S1, p), HH = H * H % p, HHH = H * HH % p, V = U1 * HH % p;
  const X3 = pushMod_(R * R - HHH - B2_ * V, p);
  return [X3, pushMod_(R * (V - X3) - S1 * HHH, p), P[2] * Q[2] % p * H % p];
}
function p256Mul_(k, G) {
  let R = [B0_, B1_, B0_], A = [G[0], G[1], B1_];
  while (k > B0_) { if (k & B1_) R = jSuma_(R, A); A = jDoble_(A); k >>= B1_; }
  const zi = pushInv_(R[2], P256.p), zi2 = zi * zi % P256.p;
  return [R[0] * zi2 % P256.p, R[1] * zi2 % P256.p * zi % P256.p];
}
/** Firma ES256: devuelve r||s (64 bytes). k determinístico según RFC 6979. */
function p256Firmar_(msg, d) {
  const n = P256.n, h = pushSha256_(msg), e = BigInt('0x' + pushHex_(h)) % n;
  const x = pushBytes_(d, 32), h1 = pushBytes_(e, 32);
  let V = new Array(32).fill(1), K = new Array(32).fill(0);
  K = pushHmac_(K, V.concat([0], x, h1)); V = pushHmac_(K, V);
  K = pushHmac_(K, V.concat([1], x, h1)); V = pushHmac_(K, V);
  for (;;) {
    V = pushHmac_(K, V);
    const k = BigInt('0x' + pushHex_(V));
    if (k > B0_ && k < n) {
      const r = p256Mul_(k, [P256.gx, P256.gy])[0] % n;
      const s = pushInv_(k, n) * (e + r * d) % n;
      if (r !== B0_ && s !== B0_) return pushBytes_(r, 32).concat(pushBytes_(s, 32));
    }
    K = pushHmac_(K, V.concat([0])); V = pushHmac_(K, V);
  }
}

/* ---------- bytes (0..255) ---------- */
const pushSgn_ = a => a.map(b => b > 127 ? b - 256 : b);
const pushUns_ = a => Array.from(a, b => b & 255);
const pushUtf8_ = s => pushUns_(Utilities.newBlob(s).getBytes());
const pushSha256_ = a => pushUns_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, pushSgn_(a)));
const pushHmac_ = (k, a) => pushUns_(Utilities.computeHmacSha256Signature(pushSgn_(a), pushSgn_(k)));
const pushHex_ = a => a.map(b => ('0' + b.toString(16)).slice(-2)).join('');
const pushBytes_ = (x, len) => { const h = x.toString(16).padStart(len * 2, '0'); const o = []; for (let i = 0; i < len * 2; i += 2) o.push(parseInt(h.substr(i, 2), 16)); return o; };
const pushB64u_ = a => Utilities.base64EncodeWebSafe(pushSgn_(a)).replace(/=+$/, '');
const pushB64uDec_ = s => pushUns_(Utilities.base64DecodeWebSafe(s + '==='.slice((s.length + 3) % 4)));

