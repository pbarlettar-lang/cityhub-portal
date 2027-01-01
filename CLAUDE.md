# portal.cityhub.com.co — reglas para Claude

Portal de clientes de CityHub y app de las tiendas. Este repo es solo la «cáscara»: `index.html` abre en un
`iframe` la app web de Google Apps Script (la variable `U`), que es donde vive el portal de verdad. Ese código NO
está aquí. Este repo es PÚBLICO: no escribas datos de clientes, correos, claves ni cifras internas.

## Piezas
- `index.html`: marco del portal, funciones del celular dentro de la app (Face ID, cámara, archivos) y botón de
  notificaciones. `sw.js`: notificaciones web. `404.html`, `manifest.json`, íconos.
- `.well-known/assetlinks.json`: verifica el dominio para la app Android (Trusted Web Activity).
- `tiendas/android` (Bubblewrap) y `tiendas/ios` (Capacitor): la app de Play Store y App Store. Se arman con
  GitHub Actions («App CityHub (tiendas)»). Detalle en `tiendas/README.md`.
- `apps-script/`: copias de referencia de código que se instala a mano en Apps Script; editarlas aquí no cambia nada en vivo.

## Reglas
- Cambios en la rama que te asignen y por PR a `main`; Paolo los revisa.
- NO cambies la dirección del Apps Script (`U` en `index.html`, `EXEC` en `sw.js`) ni la cuenta donde corre la página
  del portal. Ya se movió y se devolvió varias veces (PR 2, 3 y 4): la app web de la cuenta de la empresa falla con
  «No se pudo abrir el archivo» cuando el navegador tiene varias cuentas de Google. La decisión es dejarla donde está.
- `_config.yml` debe seguir excluyendo `tiendas/` y `apps-script/`: un enlace roto de Capacitor tumbó la publicación (PR 7).
- `assetlinks.json` lleva TODAS las huellas (APK de prueba, llave de carga y Play App Signing). Nunca quites una.
- La llave de firma Android nunca va al repo; se usa por los secretos de GitHub Actions.
- Nueva versión de la app: subir `appVersionCode`/`appVersionName` en `twa-manifest.json` y `app/build.gradle`.
- Casi todos los clientes entran desde el celular: usa la skill `revisar-celular` antes del PR y revisa también el
  teclado abierto (el chat de FranLu se cortaba arriba, PR 9).
- Si algo no cuadra, avísale a Paolo en vez de arreglarlo a tu criterio.

## Archivos delicados
El candado de `.claude/settings.json` pide confirmación antes de tocar los archivos de `.claude/hooks/protegidos.txt`.
No lo desactives.
