# Ficha de CityHub para Google Play y App Store

Textos listos para copiar y pegar. Están escritos el 30-dic-2026 y salen de lo que hace la app hoy. La cuenta de desarrollador es la misma de Water App (ILTS S.A.S.).

## Datos básicos

| Campo | Valor |
|---|---|
| Nombre de la app | CityHub |
| Subtítulo (Apple, máx. 30) | Tu cocina y tu bodega al día |
| Paquete / Bundle ID | co.com.cityhub.app |
| Categoría | Empresa (Business). Secundaria en Apple: Productividad |
| Precio | Gratis, sin compras dentro de la app ni anuncios |
| Idioma | Español (Colombia) |
| Países | Colombia |
| Correo de soporte | admin@cityhub.com.co |
| Sitio web | https://cityhub.com.co |
| Política de privacidad | https://cityhub.com.co/privacidad/ |
| Eliminar cuenta | https://cityhub.com.co/eliminar-cuenta/ |
| Derechos (Apple) | © 2026 ILTS S.A.S. |

## Descripción corta (Google, máx. 80)

Facturas, pagos, documentos y pedidos de tu cocina o marca en CityHub.

## Palabras clave (Apple, máx. 100)

cocina oculta,dark kitchen,virtual hub,bodega,inventario,facturas,pagos,arriendo,Barranquilla

## Descripción larga (las dos tiendas)

CityHub es la app para los clientes de CityHub en Barranquilla: cocinas ocultas, locales y marcas de Virtual Hub. Con tu usuario ves en un solo lugar todo lo de tu contrato, siempre al día.

Qué puedes hacer:
• Ver tu saldo, tus facturas y tus recibos de servicios públicos (agua y energía), con su detalle.
• Reportar un pago y subir el soporte con una foto.
• Consultar tu contrato, anexos y documentos, y subir los que te pidan (RUT, Cámara de Comercio, pólizas, certificados de fumigación).
• Radicar solicitudes, peticiones, quejas y reclamos, y ver su respuesta.
• Marcas de Virtual Hub: ver inventario, entradas, salidas y pedidos de tu bodega.
• Hablar con FranLu, el asistente virtual de CityHub, para resolver dudas.
• Recibir avisos cuando llega un recibo nuevo o se confirma un pago, si los activas.
• Entrar con Face ID o huella, sin escribir tu clave cada vez.

Cada cliente ve solo su propia información. Las cuentas las crea CityHub para sus clientes con contrato vigente; no hay registro abierto al público.

## Novedades de la versión 1.0.0

Primera versión de la app de CityHub.

## Notas para el revisor (Apple: App Review Information · Google: Acceso a la app)

> PENDIENTE: crear el usuario de prueba «Cocina Demo» con datos inventados. Sin él, Apple rechaza la app (regla 2.1) y Google la marca como «acceso restringido».

Texto para pegar cuando exista:

```
CityHub es una app para clientes con contrato con CityHub (cocinas ocultas y bodegas en Barranquilla, Colombia). No hay registro abierto: las cuentas las crea la empresa.

Usuario de prueba (datos ficticios): Cocina Demo
Usuario: [NIT de prueba]   Clave: [clave de prueba]

En la app puede ver saldo y facturas (Pagos), documentos del contrato, radicar una solicitud, subir un soporte de pago con la cámara, y activar Face ID en el ingreso. Para eliminar la cuenta: botón «Eliminar mi cuenta» dentro de la app y https://cityhub.com.co/eliminar-cuenta/.
Contacto: admin@cityhub.com.co
```

> PENDIENTE: Apple (regla 5.1.1 v) exige poder pedir la eliminación DENTRO de la app. Falta el botón «Eliminar mi cuenta» en el portal.

## Google Play · Seguridad de los datos

- ¿Recopila o comparte datos? Sí recopila. No comparte con terceros (Google, Siigo, Meta y Anthropic actúan como encargados, eso no cuenta como «compartir»).
- ¿Cifrado en tránsito? Sí (HTTPS).
- ¿El usuario puede pedir que se borren? Sí, con la página de eliminar cuenta.

| Tipo de dato | ¿Se recopila? | Obligatorio | Para qué |
|---|---|---|---|
| Nombre | Sí | Sí | Funcionalidad, administración de la cuenta |
| Correo | Sí | Sí | Administración de la cuenta, comunicaciones |
| Teléfono | Sí | No | Comunicaciones |
| Otra info (NIT o cédula) | Sí | Sí | Administración de la cuenta |
| Historial de compras / info financiera (facturas, pagos) | Sí | Sí | Funcionalidad |
| Fotos | Sí | No | Funcionalidad (soportes, medidores, documentos) |
| Archivos y documentos | Sí | No | Funcionalidad |
| Mensajes en la app (chat con FranLu, solicitudes) | Sí | No | Funcionalidad, atención al cliente |
| Registros de fallos / diagnóstico | No | | |
| Ubicación, contactos, identificadores de publicidad | No | | |

## Google Play · Otras declaraciones

- Clasificación de contenido: cuestionario IARC, categoría «Utilidad, productividad, comunicación u otra». Todo «No» (sin violencia, sexo, apuestas, drogas ni compras). La app permite que los usuarios se comuniquen con la empresa (chat), pero no con otros usuarios. Resultado esperado: «Para todos» / 3+.
- Público objetivo: 18 años o más. No está dirigida a niños.
- Anuncios: No.
- App gubernamental, financiera o de salud: No.
- Acceso a la app: pegar las notas para el revisor de arriba.
- Permiso de notificaciones (Android 13+): para avisos de recibos y pagos.

## Apple · Privacidad de la app (App Privacy)

- ¿Se usan datos para rastrear (tracking)? No.
- Datos vinculados a la identidad del usuario, todos con fin «Funcionalidad de la app»:
  - Información de contacto: nombre, correo, teléfono.
  - Información financiera: «Otra información financiera» (facturas, pagos).
  - Contenido del usuario: fotos, otro contenido del usuario (documentos, soportes, mensajes del chat y solicitudes), atención al cliente.
  - Identificadores: ID de usuario (NIT).
- No recopilados: ubicación, contactos, historial de navegación, salud, datos de uso para publicidad, diagnóstico.

## Apple · Otras respuestas

- Clasificación por edad: todo «Ninguno». Resultado 4+.
- Cifrado (Export Compliance): usa solo cifrado estándar (HTTPS). Ya va `ITSAppUsesNonExemptEncryption = NO` en Info.plist.
- Inicio de sesión de terceros: no usa Google ni Facebook, por eso no hace falta «Iniciar sesión con Apple».
- Pagos: los clientes pagan arriendo y servicios por transferencia fuera de la app. No hay bienes digitales, así que no aplica la compra dentro de la app.

## Capturas que piden las tiendas

- Apple: iPhone de 6,9" (1320 × 2868) y de 6,5" (1284 × 2778). Entre 3 y 10 capturas.
- Google: 2 a 8 capturas de teléfono, más el gráfico de funciones (1024 × 500) y el ícono (512 × 512, está en `tiendas/android/store_icon.png`).
- Las capturas buenas salen con el usuario «Cocina Demo»: Inicio con saldo, Pagos, Documentos, Solicitudes y el chat de FranLu. No usar datos de clientes reales.
