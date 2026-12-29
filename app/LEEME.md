# App de CityHub (Play Store y App Store)

La app abre el mismo portal (https://portal.cityhub.com.co) y le suma funciones del celular.
Todo lo nuevo del portal sale solo en la app, sin volver a publicarla en las tiendas.

## Qué hace la app además de la web
- Face ID / huella / clave del celular para abrir una sesión guardada (y otra vez tras 10 min afuera).
- Cámara para la foto del medidor y los soportes de pago.
- PDFs y fotos que se descargan se abren con el menú Compartir (guardar, WhatsApp, imprimir).
  Falta un cambio pequeño en el Apps Script: cuando `ses.app==1`, `bajar()` manda
  `{ch:1,op:"file",b64,mime,nombre}` al padre en vez de crear el enlace de descarga.
- Pantalla propia «Sin conexión» con botón Reintentar.
- Notificaciones: el código está listo pero APAGADO (`PUSH_ACTIVO=false` en `../index.html`).
  Se prende cuando ILTS tenga Firebase (archivo `google-services.json` en `android/app/`)
  y la llave APNs de Apple. El token queda en la sesión (`ses.push`) para que el portal lo guarde.

## Datos fijos
- Identificador: `co.com.cityhub.app` (no se puede cambiar después de publicar).
- Nombre: CityHub. Colores: coral #E6442E, azul #0A2F46, crema #FBF6F2.
- Íconos y pantalla de inicio salen de `assets/` (`npx capacitor-assets generate`).

## Compilar
Requiere Node 24.
- Android de prueba: `npm ci && npm run android:debug` → `android/app/build/outputs/apk/debug/app-debug.apk`.
  También sale en GitHub, pestaña Actions, como «CityHub-android-prueba».
- iPhone: en un Mac con Xcode, `npm ci && npx cap sync ios && npx cap open ios`. Firmar con el equipo de ILTS.
- Para la tienda: Android `npm run android:release` (necesita la llave de firma, que NO va al repositorio).

## Pendientes antes de mandar a revisión
1. D-U-N-S de ILTS y cuentas de Google Play (USD 25) y Apple (USD 99/año) con admin@cityhub.com.co.
2. Política de privacidad pública y página para borrar la cuenta en cityhub.com.co.
3. Usuario «Cocina Demo» con datos inventados para los revisores.
4. Capturas, textos de la ficha y cuestionarios de datos y edad.
