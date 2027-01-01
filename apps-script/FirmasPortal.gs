/**
 * Firma electrónica de documentos en el portal CityHub (1-ene-2027). COPIA DE REFERENCIA: editarla aquí no cambia
 * nada en vivo. Va como archivo nuevo «FirmasPortal» en el proyecto de la PÁGINA del portal (el de la cuenta personal,
 * el que atiende google.script.run). No toca nada de lo que ya existe; usa sus funciones: sesion_, codigoDe_, hojaP_,
 * pss_, partner_, carpetaCliente_, suceso_, acceso_, bandeja_, sha_, ahora_, t_, dig_, correo_ y, si están, enviarCodigo_,
 * correoDeNit_ y pushA_.
 *
 * Flujo (aprobado por Paolo el 1-ene-2027):
 *  1. Un admin sube el PDF → queda «Borrador» (el cliente NO lo ve). Se guarda su huella SHA-256.
 *  2. Alguien de FIRMA_APRUEBAN (propiedad del script) lo aprueba → «Pendiente de firma» y aparece en la app del cliente.
 *  3. El cliente lo abre (queda registrado), escribe su nombre y documento, marca «Leí y acepto» y toca Firmar.
 *  4. Le llega un código de 6 dígitos al correo del contrato; lo escribe y queda «Firmado».
 *  5. Se genera el «Certificado de firma» (PDF) con quién, cuándo, a qué correo fue el código y la huella del documento.
 *     El original no se toca: si alguien lo cambia después, la huella ya no coincide y se nota.
 *  Todo queda en la pestaña «Firmas» (una fila por documento) y en «Accesos» / «Sucesos».
 *
 * Prueba: con la Cocina Demo (código DEMO). Un admin que usa «Ver como lo ve el cliente» puede firmar de prueba SOLO en DEMO
 * (en un cliente real se bloquea): el código le llega a SU correo y el certificado dice «PRUEBA — SIN VALIDEZ».
 *
 * Instalar (editor recargado justo antes):
 *  1. Crear archivo FirmasPortal y pegar esto.
 *  2. Propiedades del script: FIRMA_APRUEBAN = correos (separados por coma) de quienes pueden aprobar. Sin ella nadie aprueba.
 *     Opcional FIRMA_PUSH = SI para mandar también notificación al celular al aprobar (solo si Paolo lo pide).
 *  3. Pegar FirmasPortal_pantalla.html en Index.html (ver instrucciones en ese archivo).
 *  4. En el proyecto de admin@ (CorreoCodigo.gs, doPost) permitir también el asunto 'Tu código para firmar en CityHub'
 *     para que el código salga desde admin@; si no, sale por el respaldo (MailApp).
 *  5. Correr probarFirmas() desde el editor: crea la pestaña Firmas y un documento de MUESTRA en Borrador para DEMO.
 */
var FIRMA = {
  hoja: 'Firmas', version: 'F1',
  cols: ['ID', 'Creado', 'Cliente', 'Título', 'Tipo', 'Archivo (Drive)', 'SHA-256 documento', 'Estado', 'Subido por',
    'Aprobado por', 'Fecha aprobación', 'Abierto por el cliente', 'Firmante (nombre)', 'Firmante (documento)', 'Usuario',
    'Código enviado a', 'Fecha firma', 'Dispositivo', 'Certificado (Drive)', 'SHA-256 certificado', 'Prueba', 'Nota interna'],
  tipos: ['Otrosí', 'Contrato', 'Renovación', 'Acta de entrega', 'Acta de recibo', 'Otro'],
  aceptacion: 'Leí el documento completo, estoy de acuerdo con su contenido y lo firmo electrónicamente. Sé que esta ' +
    'firma tiene la misma validez que mi firma a mano (Ley 527 de 1999 y Decreto 2364 de 2012, compilado en el Decreto 1074 de 2015).'
};
var FC_ = {};  // posición (desde 1) de cada columna
FIRMA.cols.forEach(function (c, i) { FC_[c] = i + 1; });

/* ------------------------------------------------------------------ utilidades */
function firmasHoja_() {
  var ss = pss_(), sh = ss.getSheetByName(FIRMA.hoja);
  if (!sh) { sh = ss.insertSheet(FIRMA.hoja); sh.appendRow(FIRMA.cols); sh.setFrozenRows(1); }
  return sh;
}
function firmaFila_(id) {
  var sh = firmasHoja_(), v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) if (t_(v[i][0]) === id) {
    var o = { fila: i + 1 }; FIRMA.cols.forEach(function (c, j) { o[c] = v[i][j] instanceof Date ? t_(v[i][j]) : v[i][j]; });
    return o;
  }
  return null;
}
function firmaPoner_(fila, campos) {
  var sh = firmasHoja_();
  Object.keys(campos).forEach(function (c) { sh.getRange(fila, FC_[c]).setValue(campos[c]); });
}
function hashArchivo_(fid) {
  var b = DriveApp.getFileById(fid).getBlob().getBytes();
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, b).map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('');
}
function enmascarar_(c) {
  var p = String(c || '').split('@'); if (p.length !== 2) return '';
  return p[0].slice(0, 2) + '•••' + p[0].slice(-1) + '@' + p[1];
}
function aprueba_(u) {
  var l = String(PropertiesService.getScriptProperties().getProperty('FIRMA_APRUEBAN') || '').toLowerCase().split(/[,;\s]+/).filter(String);
  return u.rol === 'Admin' && l.indexOf(correo_(u.correo)) > -1;
}
function esDemoF_(cod) { return typeof esDemo_ === 'function' ? esDemo_(cod) : String(cod || '').toUpperCase() === 'DEMO'; }
function soloAdminFirma_(token) { var u = sesion_(token); if (u.rol !== 'Admin') throw new Error('No autorizado'); return u; }
function publicoFirma_(r) {   // lo que ve el cliente (nunca la nota interna ni quién subió)
  return { id: t_(r['ID']), titulo: t_(r['Título']), tipo: t_(r['Tipo']), estado: t_(r['Estado']), aprobado: t_(r['Fecha aprobación']),
    firmado: t_(r['Fecha firma']), firmante: t_(r['Firmante (nombre)']), huella: t_(r['SHA-256 documento']),
    certificado: !!t_(r['Certificado (Drive)']), prueba: /^si/i.test(t_(r['Prueba'])) };
}
/** Correo al que va el código: el del contrato del cliente. Nunca uno que escriba el usuario en la pantalla. */
function correoFirma_(u, cod) {
  if (u.rol === 'Admin') return correo_(u.correo);                    // prueba de un admin: a su propio correo
  if (/@/.test(u.correo || '')) return correo_(u.correo);             // usuario con correo registrado
  if (typeof correoDeNit_ === 'function') { var c = correoDeNit_(u.correo); if (c) return correo_(c); }   // usuario = NIT
  var p = partner_(cod); return p && /@/.test(p.correo || '') ? correo_(String(p.correo).split(/[,;\s]+/)[0]) : '';
}
function mandarCorreoFirma_(to, asunto, html) {
  if (typeof enviarCodigo_ === 'function') return enviarCodigo_({ to: to, subject: asunto, htmlBody: html });
  MailApp.sendEmail({ to: to, name: 'CityHub', subject: asunto, htmlBody: html });
  return true;
}

/* ------------------------------------------------------------------ admin */
/** Sube el PDF de un documento para firma. Queda en Borrador: el cliente no lo ve hasta que se apruebe. */
function apiFirmaCrear(token, cod, titulo, tipo, nombre, mime, b64, nota) {
  var u = soloAdminFirma_(token); cod = String(cod || '').toUpperCase();
  if (mime !== 'application/pdf') throw new Error('Solo PDF.');
  if (!partner_(cod) && !esDemoF_(cod)) throw new Error('Cliente no existe.');
  titulo = String(titulo || '').trim().slice(0, 120); if (!titulo) throw new Error('Falta el título.');
  if (FIRMA.tipos.indexOf(tipo) < 0) tipo = 'Otro';
  var f = guardarArchivo_(cod, nombre || titulo + '.pdf', mime, b64, 'Para firma');
  var id = 'F' + Date.now().toString(36).toUpperCase(), fila = new Array(FIRMA.cols.length).fill('');
  fila[FC_['ID'] - 1] = id; fila[FC_['Creado'] - 1] = ahora_(); fila[FC_['Cliente'] - 1] = cod; fila[FC_['Título'] - 1] = titulo;
  fila[FC_['Tipo'] - 1] = tipo; fila[FC_['Archivo (Drive)'] - 1] = f.getId(); fila[FC_['SHA-256 documento'] - 1] = hashArchivo_(f.getId());
  fila[FC_['Estado'] - 1] = 'Borrador'; fila[FC_['Subido por'] - 1] = u.correo; fila[FC_['Nota interna'] - 1] = String(nota || '').slice(0, 300);
  firmasHoja_().appendRow(fila);
  acceso_(u, cod, 'firma: documento subido (borrador)', id + ' ' + titulo);
  return { ok: true, id: id };
}

/** Aprobar = el documento aparece en la app del cliente para que lo firme. Solo quien esté en FIRMA_APRUEBAN. */
function apiFirmaAprobar(token, id) {
  var u = soloAdminFirma_(token);
  if (!aprueba_(u)) return { ok: false, msg: 'Solo Paolo puede aprobar documentos para firma.' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var r = firmaFila_(id); if (!r) throw new Error('No existe.');
    if (r['Estado'] !== 'Borrador') return { ok: false, msg: 'Este documento ya está ' + r['Estado'].toLowerCase() + '.' };
    if (hashArchivo_(t_(r['Archivo (Drive)'])) !== t_(r['SHA-256 documento'])) return { ok: false, msg: 'El PDF cambió después de subirlo. Súbelo de nuevo.' };
    firmaPoner_(r.fila, { 'Estado': 'Pendiente de firma', 'Aprobado por': u.nombre || u.correo, 'Fecha aprobación': ahora_() });
    var cod = t_(r['Cliente']);
    suceso_(cod, 'Documento para firmar', r['Título'] + ' — ya lo puedes leer y firmar en la app.', '', 'Equipo');
    acceso_(u, cod, 'firma: aprobado para el cliente', id);
    if (/^si/i.test(PropertiesService.getScriptProperties().getProperty('FIRMA_PUSH') || '') && typeof pushA_ === 'function')
      try { pushA_([cod], 'Documento para firmar', r['Título'] + ': tócalo para leerlo y firmarlo.', '#firmas'); } catch (e) { console.error(e); }
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function apiFirmaAnular(token, id, motivo) {
  var u = soloAdminFirma_(token), r = firmaFila_(id); if (!r) throw new Error('No existe.');
  if (r['Estado'] === 'Firmado') return { ok: false, msg: 'Ya está firmado; no se puede anular desde aquí.' };
  firmaPoner_(r.fila, { 'Estado': 'Anulado', 'Nota interna': (t_(r['Nota interna']) + ' · Anulado ' + ahora_() + ' por ' + u.correo + ': ' + String(motivo || '')).slice(0, 500) });
  acceso_(u, t_(r['Cliente']), 'firma: anulado', id);
  return { ok: true };
}

/** Lista para admins (todos los clientes o uno), con estado y quién aprobó. */
function apiFirmasAdmin(token, cod) {
  soloAdminFirma_(token); cod = String(cod || '').toUpperCase();
  var v = firmasHoja_().getDataRange().getValues(), out = [];
  for (var i = v.length - 1; i >= 1; i--) {
    if (cod && t_(v[i][FC_['Cliente'] - 1]).toUpperCase() !== cod) continue;
    var o = {}; FIRMA.cols.forEach(function (c, j) { o[c] = v[i][j]; });
    var p = publicoFirma_(o); p.cliente = t_(o['Cliente']); p.aprobadoPor = t_(o['Aprobado por']); p.abierto = t_(o['Abierto por el cliente']);
    p.nota = t_(o['Nota interna']); p.creado = t_(o['Creado']); out.push(p);
  }
  return { ok: true, firmas: out, puedeAprobar: aprueba_(sesion_(token)), tipos: FIRMA.tipos };
}

/* ------------------------------------------------------------------ cliente */
function firmaDelCliente_(u, pedido, id) {
  var cod = codigoDe_(u, pedido), r = firmaFila_(id);
  if (!r || t_(r['Cliente']).toUpperCase() !== cod || (r['Estado'] === 'Borrador' && u.rol !== 'Admin') || r['Estado'] === 'Anulado') {
    acceso_(u, cod, 'BLOQUEADO: firma ajena o no disponible', id); throw new Error('No autorizado');
  }
  return { cod: cod, r: r };
}

/** Documentos por firmar y firmados del cliente (los borradores y anulados no se ven). */
function apiFirmas(token, pedido) {
  var u = sesion_(token), cod = codigoDe_(u, pedido), v = firmasHoja_().getDataRange().getValues(), out = [];
  for (var i = v.length - 1; i >= 1; i--) {
    var est = t_(v[i][FC_['Estado'] - 1]);
    if (t_(v[i][FC_['Cliente'] - 1]).toUpperCase() !== cod || !/pendiente|firmado/i.test(est)) continue;
    var o = {}; FIRMA.cols.forEach(function (c, j) { o[c] = v[i][j]; }); out.push(publicoFirma_(o));
  }
  return { ok: true, firmas: out, aceptacion: FIRMA.aceptacion, pendientes: out.filter(function (x) { return x.estado === 'Pendiente de firma'; }).length };
}

/** Descarga el PDF (origen 'doc' = documento; 'cert' = certificado). Abrirlo queda registrado: es parte de la prueba. */
function apiFirmaVer(token, pedido, id, origen) {
  var u = sesion_(token), x = firmaDelCliente_(u, pedido, id), r = x.r;
  var fid = origen === 'cert' ? t_(r['Certificado (Drive)']) : t_(r['Archivo (Drive)']); if (!fid) throw new Error('No disponible.');
  var f = DriveApp.getFileById(fid), b = f.getBlob();
  if (origen !== 'cert' && u.rol === 'Cliente' && !t_(r['Abierto por el cliente'])) firmaPoner_(r.fila, { 'Abierto por el cliente': ahora_() });
  acceso_(u, x.cod, 'firma: abrió ' + (origen === 'cert' ? 'certificado' : 'documento'), id);
  return { nombre: f.getName(), mime: 'application/pdf', b64: Utilities.base64Encode(b.getBytes()) };
}

/** Paso 1 de firmar: valida los datos y manda el código al correo del contrato. */
function apiFirmaPedirCodigo(token, pedido, id, nombre, documento, acepto) {
  var u = sesion_(token), x = firmaDelCliente_(u, pedido, id), r = x.r;
  if (u.rol === 'Admin' && !esDemoF_(x.cod)) return { ok: false, msg: 'Un administrador solo puede firmar de prueba en la Cocina Demo.' };
  if (r['Estado'] !== 'Pendiente de firma' && !(u.rol === 'Admin' && r['Estado'] === 'Borrador')) return { ok: false, msg: 'Este documento ya no está pendiente de firma.' };
  if (u.rol === 'Cliente' && !t_(r['Abierto por el cliente'])) return { ok: false, msg: 'Primero abre y lee el documento.' };
  nombre = String(nombre || '').replace(/\s+/g, ' ').trim(); documento = dig_(documento);
  if (nombre.split(' ').length < 2) return { ok: false, msg: 'Escribe tu nombre completo.' };
  if (documento.length < 5) return { ok: false, msg: 'Escribe tu número de cédula.' };
  if (acepto !== true) return { ok: false, msg: 'Marca la casilla de aceptación.' };
  var to = correoFirma_(u, x.cod);
  if (!to) return { ok: false, msg: 'No tenemos un correo registrado para enviarte el código. Escríbenos por WhatsApp.' };
  var cache = CacheService.getScriptCache(), kn = 'fcn_' + sha_(id + '|' + u.correo), n = parseInt(cache.get(kn) || '0', 10);
  if (n >= 5) return { ok: false, msg: 'Pediste demasiados códigos. Intenta de nuevo en una hora.' };
  cache.put(kn, String(n + 1), 3600);
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Date.now());
  var c6 = ('000000' + String(((bytes[0] & 255) * 65536 + (bytes[1] & 255) * 256 + (bytes[2] & 255)) % 1000000)).slice(-6);
  cache.put('fc_' + sha_(id + '|' + u.correo), JSON.stringify({ h: sha_(id + '|' + c6), n: 0, nombre: nombre, documento: documento, to: to, huella: t_(r['SHA-256 documento']) }), 600);
  mandarCorreoFirma_(to, 'Tu código para firmar en CityHub: ' + c6,
    '<div style="font-family:Arial,sans-serif;font-size:15px;color:#111">Hola ' + nombre.split(' ')[0] + ',<br><br>' +
    'Estás firmando <b>' + String(r['Título']).replace(/[<>&]/g, '') + '</b> en la app de CityHub. Tu código es:' +
    '<div style="font-size:30px;font-weight:bold;letter-spacing:6px;margin:16px 0">' + c6 + '</div>' +
    'Vence en 10 minutos. Si no estás firmando nada, no lo compartas y avísanos.<br><br>CityHub · ILTS S.A.S.</div>');
  acceso_(u, x.cod, 'firma: código enviado', id + ' a ' + enmascarar_(to));
  return { ok: true, a: enmascarar_(to) };
}

/** Paso 2: con el código correcto queda firmado y se genera el certificado. */
function apiFirmaConfirmar(token, pedido, id, codigo, dispositivo) {
  var u = sesion_(token), x = firmaDelCliente_(u, pedido, id), r = x.r;
  var cache = CacheService.getScriptCache(), k = 'fc_' + sha_(id + '|' + u.correo), o = cache.get(k);
  if (!o) return { ok: false, msg: 'El código venció. Pide uno nuevo.' };
  o = JSON.parse(o);
  if (o.n >= 5) { cache.remove(k); return { ok: false, msg: 'Demasiados intentos. Pide un código nuevo.' }; }
  if (o.h !== sha_(id + '|' + dig_(codigo))) { o.n++; cache.put(k, JSON.stringify(o), 600); return { ok: false, msg: 'Código incorrecto.' }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    r = firmaFila_(id);
    if (u.rol === 'Admin' && !esDemoF_(x.cod)) return { ok: false, msg: 'Un administrador solo puede firmar de prueba en la Cocina Demo.' };
    if (r['Estado'] !== 'Pendiente de firma' && !(u.rol === 'Admin' && r['Estado'] === 'Borrador')) return { ok: false, msg: 'Este documento ya no está pendiente de firma.' };
    var huella = hashArchivo_(t_(r['Archivo (Drive)']));
    if (huella !== t_(r['SHA-256 documento']) || huella !== o.huella) {
      acceso_(u, x.cod, 'firma: BLOQUEADA, el PDF cambió', id);
      return { ok: false, msg: 'El documento cambió y no se puede firmar. Ya le avisamos al equipo.' };
    }
    cache.remove(k);
    var prueba = u.rol === 'Admin' || esDemoF_(x.cod);
    var cuando = Utilities.formatDate(new Date(), PORTAL.tz, "yyyy-MM-dd HH:mm:ss 'hora de Colombia'");
    var disp = String(dispositivo || '').replace(/[<>]/g, '').slice(0, 200);
    var cert = certificadoFirma_(r, { nombre: o.nombre, documento: o.documento, usuario: u.correo, a: enmascarar_(o.to), cuando: cuando, disp: disp, prueba: prueba, huella: huella, cod: x.cod });
    var fc = carpetaCliente_(x.cod).createFile(cert);
    var hc = hashArchivo_(fc.getId());
    firmaPoner_(r.fila, { 'Estado': 'Firmado', 'Firmante (nombre)': o.nombre, 'Firmante (documento)': o.documento, 'Usuario': u.correo,
      'Código enviado a': enmascarar_(o.to), 'Fecha firma': cuando, 'Dispositivo': disp, 'Certificado (Drive)': fc.getId(),
      'SHA-256 certificado': hc, 'Prueba': prueba ? 'SI' : '' });
    suceso_(x.cod, 'Documento firmado', r['Título'] + ' — firmado por ' + o.nombre + '.', '', 'Portal');
    acceso_(u, x.cod, 'firma: FIRMADO', id + ' ' + o.nombre + ' CC ' + o.documento);
    if (!prueba) try { bandeja_('DOCUMENTO', x.cod, u, { tipo: 'Documento firmado', titulo: r['Título'], firmante: o.nombre, id: id }, fc.getUrl()); } catch (e) { console.error(e); }
    return { ok: true, cuando: cuando };
  } finally { lock.releaseLock(); }
}

/* ------------------------------------------------------------------ certificado */
function certificadoFirma_(r, d) {
  var e = function (s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  var p = partner_(d.cod) || (typeof demoPartner_ === 'function' ? demoPartner_() : {}) || {};
  var fila = function (a, b) { return '<tr><td style="color:#555;width:36%;padding:6px 8px;border-bottom:1px solid #eee;vertical-align:top">' + a + '</td><td style="padding:6px 8px;border-bottom:1px solid #eee">' + b + '</td></tr>'; };
  var html = '<html><body style="font-family:Arial,sans-serif;font-size:12px;color:#111;margin:28px">' +
    (d.prueba ? '<div style="border:2px solid #E6442E;color:#E6442E;font-weight:bold;padding:8px;margin-bottom:12px;text-align:center">PRUEBA — SIN VALIDEZ</div>' : '') +
    '<div style="font-size:20px;font-weight:bold;color:#0A2F46">Certificado de firma electrónica</div>' +
    '<div style="color:#E6442E;font-weight:bold;margin-bottom:14px">CityHub · ILTS S.A.S. · NIT 901.085.717-5</div>' +
    '<table style="border-collapse:collapse;width:100%">' +
    fila('Documento', '<b>' + e(r['Título']) + '</b> (' + e(r['Tipo']) + ')') +
    fila('ID del documento', e(r['ID'])) +
    fila('Cliente', e(p.razon || p.nombre || d.cod) + (p.nit ? ' · NIT/CC ' + e(p.nit) : '')) +
    fila('Firmado por', '<b>' + e(d.nombre) + '</b> · C.C. ' + e(d.documento)) +
    fila('Usuario del portal', e(d.usuario)) +
    fila('Fecha y hora de la firma', e(d.cuando)) +
    fila('Cómo se confirmó', 'Código de un solo uso enviado a ' + e(d.a) + ', escrito por el firmante en la app.') +
    fila('Aprobado para firma por', e(r['Aprobado por'] || '—') + (r['Fecha aprobación'] ? ' el ' + e(r['Fecha aprobación']) : '')) +
    fila('Documento abierto por el firmante', e(r['Abierto por el cliente'] || (d.prueba ? 'prueba de administrador' : '—'))) +
    fila('Dispositivo', e(d.disp || '—')) +
    fila('Huella del documento (SHA-256)', '<span style="font-family:monospace;font-size:10px;word-break:break-all">' + e(d.huella) + '</span>') +
    '</table>' +
    '<div style="margin-top:14px;padding:10px;background:#f6f6f6">El firmante aceptó: «' + e(FIRMA.aceptacion) + '»</div>' +
    '<div style="margin-top:14px;color:#555;font-size:10.5px">Cómo comprobar que el documento no cambió: calcule la huella SHA-256 del PDF firmado ' +
    '(por ejemplo con el comando «shasum -a 256 archivo.pdf») y compárela con la de arriba. Si coincide, es exactamente el mismo documento que se firmó. ' +
    'El registro de cada paso (subida, aprobación, apertura, envío del código y firma) queda guardado por CityHub. Versión del procedimiento: ' + FIRMA.version + '.</div>' +
    '</body></html>';
  return Utilities.newBlob(html, 'text/html', 'x.html').getAs('application/pdf')
    .setName('Certificado de firma ' + hoy_() + ' ' + String(r['Título']).replace(/[^\wÁÉÍÓÚÑáéíóúñ.\- ]+/g, '_').slice(0, 60) + '.pdf');
}

/* ------------------------------------------------------------------ prueba desde el editor */
/** Crea la pestaña Firmas y un documento de MUESTRA en Borrador para la Cocina Demo. No le llega nada a nadie. */
function probarFirmas() {
  soloDueno_();
  firmasHoja_();
  var pr = PropertiesService.getScriptProperties();   // si nadie está configurado para aprobar, queda el dueño del script (Paolo)
  if (!pr.getProperty('FIRMA_APRUEBAN')) pr.setProperty('FIRMA_APRUEBAN', Session.getEffectiveUser().getEmail());
  var html = '<html><body style="font-family:Arial;font-size:13px;margin:40px"><h2>OTROSÍ DE MUESTRA (documento de prueba)</h2>' +
    '<p>Entre ILTS S.A.S. y COCINA DEMO S.A.S. (datos de prueba) se acuerda, a modo de ejemplo:</p>' +
    '<p><b>Primera.</b> El canon mensual de la Cocina Demo será de $1.000.000 + IVA desde el 1 de febrero de 2027.</p>' +
    '<p><b>Segunda.</b> Las demás cláusulas del contrato siguen igual.</p>' +
    '<p style="color:#E6442E"><b>Este documento es solo para probar la firma electrónica. No tiene ningún efecto.</b></p></body></html>';
  var pdf = Utilities.newBlob(html, 'text/html', 'x.html').getAs('application/pdf');
  var f = carpetaCliente_('DEMO').createFile(pdf.setName('Para firma ' + hoy_() + ' Otrosí de muestra.pdf'));
  var id = 'F' + Date.now().toString(36).toUpperCase(), fila = new Array(FIRMA.cols.length).fill('');
  fila[0] = id; fila[1] = ahora_(); fila[2] = 'DEMO'; fila[3] = 'Otrosí de muestra (prueba)'; fila[4] = 'Otrosí';
  fila[5] = f.getId(); fila[6] = hashArchivo_(f.getId()); fila[7] = 'Borrador'; fila[8] = 'editor'; fila[20] = 'SI'; fila[21] = 'Documento de prueba';
  firmasHoja_().appendRow(fila);
  Logger.log('Pestaña Firmas lista. Muestra ' + id + ' en Borrador para DEMO. Apruébala desde el portal y fírmala con «Ver como lo ve el cliente».');
}

/** Diagnóstico (1-ene-2027): guarda mensajes de la pantalla de firmas en la caché 6 h; verFirmaLog() los muestra en el editor. */
function apiFirmaLog(m) {
  var c = CacheService.getScriptCache(), k = 'FIRMA_LOG', v = c.get(k) || '';
  v = (v + '\n' + Utilities.formatDate(new Date(), 'America/Bogota', 'HH:mm:ss') + ' ' + String(m).slice(0, 300)).slice(-6000);
  c.put(k, v, 21600); return true;
}
function verFirmaLog() { Logger.log(CacheService.getScriptCache().get('FIRMA_LOG') || '(vacio)'); }
