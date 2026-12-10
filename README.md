# Osly · Carta digital y pedidos por WhatsApp

Sitio estático (HTML + CSS + JS, sin dependencias ni build). Se puede publicar gratis en Netlify, Vercel o Cloudflare Pages arrastrando la carpeta.

## Estructura
- `index.html`: contenido de la carta (platos y precios) y modales de pedido.
- `css/styles.css`: estilos. `js/main.js`: carrito y mensaje de WhatsApp. `js/extras.js`: horario, buscador, accesibilidad y medición.
- `assets/menu/<categoria>/<plato>.jpg`: fotos. Ver `LEEME-imagenes.md`.

## Cosas que el negocio cambia con frecuencia
- **Precios y platos:** editar `index.html` (el precio va en `<u>$20.000</u>`; el carrito lo lee de ahí).
- **Horario:** `CONFIG` al inicio de `js/extras.js` (usa siempre hora de Colombia). Si un día no abren, poner `closedToday: true` y volver a subir el sitio. Cambiar también el texto del pie de página en `index.html`.
- **Número de WhatsApp:** buscar `573127848305` en `index.html` y `js/main.js`.

## Antes de publicar
1. En `<head>` de `index.html`, cambiar `og:image` por la URL absoluta (`https://tudominio.com/assets/og-image.png`) y agregar `og:url`. Sin esto, WhatsApp/Instagram no muestran la imagen al compartir.
2. Confirmar el horario real (hoy figura "por confirmar") y los barrios con domicilio.
3. Generar el QR con la URL final.

## Medición opcional
`js/extras.js` envía eventos (`select_dish`, `add_to_cart`, `view_cart`, `order_sent`, `whatsapp_click`) a Google Analytics (`gtag`) o Plausible **solo si** agregas su snippet en `index.html`. Sin snippet no hace nada.

## Límites conocidos (por diseño, sin servidor)
El carrito vive en el navegador de cada cliente. No hay panel para marcar platos agotados ni cambiar precios en vivo; eso requiere una base de datos con login real (Supabase/Firebase). No guardar PINs ni claves en el código del navegador.
