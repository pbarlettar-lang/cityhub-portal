# App de CityHub en las tiendas

Mismo método que Water App (repo waterapp, carpeta tiendas/). Ambas apps se publican con las cuentas de ILTS S.A.S.
La app abre https://portal.cityhub.com.co; todo lo nuevo del portal sale solo, sin volver a publicar.

## Android (Google Play) · `tiendas/android/`
Trusted Web Activity (Bubblewrap 1.28, targetSdk 36), paquete `co.com.cityhub.app`, abre `/?app=android`.
- Armar: GitHub → Actions → «App CityHub (tiendas)». Deja el APK de prueba (y el `.aab` firmado si hay llave) en Artifacts.
- Firma: secretos `CITYHUB_KEYSTORE_BASE64` y `CITYHUB_KEYSTORE_PASSWORD` (alias `cityhub`). La llave NO va al repo; la guarda Paolo. Creada 30-dic-2026 (SHA-256 97:31:17:AE:…:AE:0A), copia en la carpeta del proyecto App_Tiendas/LLAVE_ANDROID_GUARDAR. Primer paquete firmado: App_Tiendas/CityHub-1.0.0-1.aab.
- Textos de la ficha, Seguridad de los datos y notas para el revisor: `tiendas/FICHA_TIENDAS.md`.
- Dominio verificado con `/.well-known/assetlinks.json` (`_config.yml` lo publica). Hoy tiene la huella de la APK de prueba;
  hay que AGREGAR la de la llave de carga y la de Play App Signing (Play Console → Integridad de la app).
- Nueva versión: subir `appVersionCode`/`appVersionName` en `twa-manifest.json` y `app/build.gradle`.

## iPhone (App Store) · `tiendas/ios/`
Capacitor 9 que carga `/?app=ios`; `www/` es solo la pantalla «Sin conexión». En un Mac con Xcode y Node 24:
`cd tiendas/ios && npm ci && npx cap sync ios && npx cap open ios` → Signing: equipo de ILTS S.A.S. → Product → Archive.
Funciones del celular (código en `../index.html`, corre solo dentro de la app de iPhone):
- Face ID / código antes de abrir una sesión guardada (y otra vez tras 10 min afuera).
- Cámara para medidores y soportes (permisos en español en Info.plist).
- Archivos descargados → menú Compartir. Falta en el Apps Script: si `ses.app==1`, `bajar()` manda
  `{ch:1,op:"file",b64,mime,nombre}` al padre en vez del enlace de descarga.
- Notificaciones nativas: listas pero apagadas (`PUSH_ACTIVO=false`) hasta tener la llave APNs de la cuenta de Apple.

## Pendiente
1. Notificaciones web (como Water App, sin Firebase): la parte de la página ya está (`/sw.js` y botón «Activar» en `index.html`).
   Falta instalar `PushPortal.gs` en el Apps Script del portal (copia en la carpeta del proyecto Portal_Clientes/parches/notificaciones_29dic/).
2. Páginas `/privacidad/` y `/eliminar-cuenta/` en cityhub.com.co (adaptar las de Water App).
3. Usuario «Cocina Demo» con datos inventados para los revisores.
4. Ficha de la tienda: capturas, textos, Seguridad de los datos y clasificación de contenido.
