/**
 * Cocina Demo (30-dic-2026, OK Paolo en tarjeta): cliente de prueba para los revisores de Apple y Google.
 * Usuario 111111111 (clave inicial = el mismo número), código DEMO en Clientes y Usuarios de la hoja del portal.
 * TODO es inventado: no existe en FranLu (Partners) ni en Siigo. Los administradores no lo ven en sus listas
 * porque esas listas salen de Partners. Lo que el revisor envíe (solicitudes, pagos, documentos) NO llega
 * a la Bandeja de FranLu ni avisa al equipo.
 * Ganchos en Código.gs (una línea cada uno, marcados «DEMO 30-dic»): partner_, facturasSiigo_, bandeja_.
 */
var DEMO_COD_ = 'DEMO';
var DEMO_NIT_ = '111111111';

function esDemo_(cod) { return String(cod || '').toUpperCase() === DEMO_COD_; }

function demoPartner_() {
  return { codigo: DEMO_COD_, espacio: 'Cocina Demo', nombre: 'Cocina Demo', razon: 'COCINA DEMO S.A.S. (datos de prueba)',
    nit: DEMO_NIT_, whatsapp: [], correo: '', activo: true };
}

function demoFacturas_() {
  var h = new Date(), f = function (d) { var x = new Date(h.getTime() + d * 864e5); return Utilities.formatDate(x, PORTAL.tz, 'yyyy-MM-dd'); };
  return { ok: true, consultado: ahora_(), demo: true, facturas: [
    { id: 'demo-3', numero: 'DEMO-003', fecha: f(-2), vence: f(8), total: 2380000, saldo: 2380000, vencida: false, borrador: false, concepto: 'Arriendo cocina (datos de prueba)' },
    { id: 'demo-2', numero: 'DEMO-002', fecha: f(-5), vence: f(5), total: 186450, saldo: 186450, vencida: false, borrador: false, concepto: 'Servicio de energía (datos de prueba)' },
    { id: 'demo-1', numero: 'DEMO-001', fecha: f(-33), vence: f(-23), total: 2380000, saldo: 0, vencida: false, borrador: false, concepto: 'Arriendo cocina mes anterior (datos de prueba)' }
  ] };
}
