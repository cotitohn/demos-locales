# Demos de venta — CotitoHN

Sitios estáticos de demostración para mostrar por WhatsApp cómo se vería la página de un negocio local. Hay dos ejemplos ficticios:

- **Barbería Demo CotitoHN** en `barberia/`
- **Taller Demo CotitoHN** en `taller/`

La portada (`index.html`) enlaza a las dos. Precios, horarios, dirección y teléfono son inventados. No representan un negocio real.

Cuando el repositorio `demos-locales` se publica con GitHub Pages desde la raíz de `main`, las direcciones quedan así:

- https://cotitohn.github.io/demos-locales/
- https://cotitohn.github.io/demos-locales/barberia/
- https://cotitohn.github.io/demos-locales/taller/

Los enlaces del sitio son relativos para que funcionen en esa ruta.

## Verlo en local

Desde la raíz del repositorio:

```bash
python -m http.server
```

Abrí http://127.0.0.1:8000/ en el navegador. Entrá a la barbería o al taller desde la portada.

Conviene usar un servidor y no abrir el HTML con doble clic: así las rutas relativas se comportan igual que en GitHub Pages.

## Cambiar el número de WhatsApp

Cada demo tiene **una** constante, nada más:

- `barberia/js/config.js`
- `taller/js/config.js`

```javascript
const WHATSAPP_NUMBER = "50433957261";
```

El valor actual es el WhatsApp de CotitoHN (`+504 3395-7261` en texto legible). Para otro negocio, usá código de país y los 8 dígitos del celular, todo junto, sin `+`, espacios ni guiones. Para Honduras el código es 504.

Al cargar la página, el JavaScript arma los enlaces `https://wa.me/NUMERO?text=...` con `encodeURIComponent`. No hace falta pegar el número en el HTML.

## Cambiar los textos

- Los textos visibles (títulos, servicios, precios, horarios, dirección) están en `barberia/index.html` y `taller/index.html`.
- El mensaje de los botones de WhatsApp está en el atributo `data-wa-text` de cada enlace.
- El mensaje que arma la reserva está en `barberia/js/main.js`.
- El mensaje que arma la cotización está en `taller/js/main.js`.

Los precios de la barbería van como `L 150`. En el taller van como `desde L 450`.

## Publicar en GitHub Pages

1. Fusioná este trabajo en la rama `main` (no se publica solo con el pull request).
2. En el repositorio de GitHub: **Settings → Pages**.
3. En **Build and deployment**, elegí **Deploy from a branch**.
4. Rama `main` y carpeta **/ (root)**. Guardá.
5. Esperá a que el sitio quede en verde y compartí las tres direcciones de arriba.

El archivo `.nojekyll` de la raíz le dice a GitHub Pages que no procese el sitio con Jekyll y que publique los archivos tal como están.

## Qué incluye cada demo

La barbería (Don Lito, Colonia Kennedy, Tegucigalpa) tiene la lista de precios en lempiras, la tira de fotos que se corre al bajar, horarios, mapa, botón de WhatsApp y un formulario de reserva (nombre, servicio, fecha, hora y notas). Al enviar, se abre WhatsApp con el mensaje escrito.

El taller (Pavón, Colonia Satélite, San Pedro Sula) tiene la orden con precios «desde L …», el deslizador de la cinta de enmascarar, horarios, mapa y un formulario de cotización (nombre, vehículo, año, daño y fotos). Las fotos de la cotización solo se muestran como miniaturas en la página. Hay que adjuntarlas en el chat de WhatsApp; no se suben a ningún servidor.

## Comprobaciones

```bash
python3 scripts/validar.py
```

Revisa la banda DEMO, el pie, un solo `h1`, que el HTML cierre bien, que los enlaces internos existan y que el WhatsApp apunte al número configurado en `js/config.js`.

La prueba en navegador (consola, enlaces y mensajes de WhatsApp en 390×844 y 1440×900, también con `prefers-reduced-motion`) está en `scripts/probar.mjs`. Hace falta Node y Playwright, y usa el Chrome del sistema:

```bash
npm install --no-save playwright
node scripts/probar.mjs
```

## Fotos, fuentes y movimiento

Las fotos tienen licencia libre de uso comercial, están en el repositorio en AVIF y WebP, y se acreditan en `docs/creditos-fotos.md`. No son de los locales ficticios. El criterio de diseño está en `docs/diseno.md` y lo que faltaría para un cliente real, en `docs/pendientes.md`.

Las fuentes (Bluu Next, Sporting Grotesque y Libertinus Sans) y GSAP están en el repo, con su licencia. No hay CDN ni paso de build.

## Limitaciones

- No hay backend. La reserva y la cotización no se guardan: solo abren WhatsApp.
- Las fotos de la cotización no se adjuntan solas. La persona tiene que agregarlas en el chat.
- Los formularios envían al WhatsApp configurado en `js/config.js` (actualmente CotitoHN, `50433957261`).
- El mapa de la barbería apunta a la Colonia Kennedy, Tegucigalpa, y el del taller a la Colonia Satélite, San Pedro Sula. Necesitan internet y pueden mostrar el aviso de cookies de Google. No marcan un local real.
- Los precios, los horarios, Lito Cárcamo y Marvin Pavón son ficticios.
- No hay pagos, inventario ni confirmación de que el mensaje se haya enviado.
- Si el navegador bloquea ventanas emergentes, el enlace “Abrir WhatsApp de nuevo” sirve para el mismo mensaje.
- El comparador del taller muestra dos fotos de dos lugares distintos, no el antes y el después de un mismo carro.
