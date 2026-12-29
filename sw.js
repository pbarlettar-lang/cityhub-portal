/* Notificaciones de CityHub (Web Push con VAPID, igual que Water App; sin Firebase).
   El aviso llega sin texto (un "toque"); aquí se pregunta al portal cuál es el último aviso para este celular. */
const EXEC = "https://script.google.com/macros/s/AKfycbwQcpxNrO2hiLf283l_YYEwOJ-jT6TIXREl7A2RIS4mJOhr_L3zuX70q4qiSepP-3Ckbg/exec";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("push", e => {
  e.waitUntil((async () => {
    let a = null;
    try {
      const sub = await self.registration.pushManager.getSubscription();
      const r = await fetch(EXEC + "?api=pushUltimo&ep=" + encodeURIComponent(sub ? sub.endpoint : ""), { cache: "no-store" });
      const d = await r.json();
      a = d && d.aviso;
    } catch (x) {}
    a = a || { titulo: "CityHub", texto: "Tienes una novedad en tu portal. Toca para verla.", ruta: "" };
    await self.registration.showNotification(String(a.titulo || "CityHub").slice(0, 60), {
      body: String(a.texto || "").slice(0, 200), icon: "/icon-192.png", badge: "/icon-192.png",
      tag: a.id || "cityhub", data: { ruta: a.ruta || "" }
    });
  })());
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const ruta = (e.notification.data && e.notification.data.ruta) || "";
  const url = "/" + (ruta ? "?ruta=" + encodeURIComponent(ruta) : "");
  e.waitUntil((async () => {
    const ws = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const w of ws) { if ("focus" in w) { await w.navigate(url).catch(() => {}); return w.focus(); } }
    return self.clients.openWindow(url);
  })());
});
