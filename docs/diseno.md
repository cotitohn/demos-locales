# Diseño v2

Nivel B en las dos demos: CSS propio, View Transitions entre páginas y GSAP (ScrollTrigger + SplitText) autohospedado. La portada se queda en el nivel editorial (CSS y View Transitions, sin GSAP): no es un tercer negocio.

No hay logo ni fotos del cliente. La paleta sale de las fotos con licencia, no de un isotipo. Los huecos están en `docs/pendientes.md`.

## Movimiento (las dos demos y la portada)

Dos curvas, en todas partes:

- `--ease-out`: `cubic-bezier(0.16, 1, 0.3, 1)`. En GSAP, el equivalente es `power3.out`.
- `--ease-soft`: `cubic-bezier(0.45, 0, 0.2, 1)`.

Tres duraciones: `--dur-1` 140 ms, `--dur-2` 280 ms, `--dur-3` 520 ms. En pantallas de hasta 700 px bajan a 100, 180 y 300 ms. La transición de página usa `--dur-2` (menos de 0.6 s en escritorio y de 0.3 s en móvil). Solo se animan `transform` y `opacity`. El deslizador del taller mueve `--pos` al instante, sin transición de `width`.

Con `prefers-reduced-motion: reduce` no hay parallax, ni scroll suave de la tira, ni la cinta que crece, ni View Transitions. El contenido queda completo y estático. Si `navigator.connection.saveData` es verdadero, tampoco se carga GSAP.

## Barbería — Don Lito

### Ficha

- Cliente: ficha de venta de CotitoHN. El negocio es ficticio.
- Rubro: barbería de barrio.
- Ciudad: Colonia Kennedy, Tegucigalpa.
- Dueño de la ficha: Lito Cárcamo.
- Público: quien pasa por la Kennedy y pide turno por WhatsApp.
- Objetivo: reservar (nombre, servicio, fecha, hora, notas) por WhatsApp.

### Adjetivos

Cálido, preciso, de barrio.

### Referencias

1. [Porem Barbershop](https://www.awwwards.com/sites/porem-barbershop). Se toma que el local se enseña en fotos grandes y distintas, no en una cuadrícula de servicios.
2. [CRISP Barbershop](https://www.awwwards.com/sites/crisp-barbershop). Se toma el casi monocromo: el color lo pone la foto, no un degradado.
3. [Rendezvous Barbers](https://www.awwwards.com/sites/rendezvous-barbers). Se toma un solo acento cálido, usado en el precio y en el botón, no en toda la página.

Anti-referencias: [Fresha](https://www.fresha.com/) (plantilla de reservas, tarjetas iguales, botones píldora) y [shadcn/ui](https://ui.shadcn.com/) (radio 0.5 rem, gris de sistema, anillo azul).

### Tipografía

- Display: **Bluu Next** Bold, de Jean-Baptiste Morizot / Velvetyne. Serif roma y comprimida, como un letrero pintado en la pared de la silla. Archivo oficial `fonts/BluuNext-Bold.woff2`, sin modificar. Licencia SIL OFL 1.1 con nombre reservado «BluuNext», en `fonts/OFL-BluuNext.txt`.
- Texto: **Libertinus Sans**, del Libertinus Project. Sans sobria para la carta, el formulario y los horarios, lejos de Inter. Subconjunto latino (incluye ñ, tildes, ¿, ¡, raya y guion largo) en `fonts/LibertinusSans-Regular.woff2` y `fonts/LibertinusSans-Bold.woff2`. Licencia SIL OFL 1.1. Los nombres reservados son «Linux Libertine», «Biolinum» y «STIX Fonts»; el nombre Libertinus se mantiene. Licencia en `fonts/OFL-Libertinus.txt`.

`font-display: swap`. Precarga solo Bluu Next, la del hero. La escala del título usa `clamp()`.

### Paleta

Sacada de la pared rosa de La Habana y del papel de la ventana, no de un logo.

- `--paper`: `oklch(0.955 0.016 88)`
- `--ink`: `oklch(0.29 0.03 48)`
- `--muted`: `oklch(0.4 0.022 55)`
- `--accent`: `oklch(0.44 0.13 28)` — el rojo del muro, solo en el boleto de L 150, el precio grande y WhatsApp.

### Interacción firma

**La tira de la silla.** Tres fotos de ancho distinto (la ventana de La Habana, las sillas de Santiago de Cuba, el degradado) se desplazan en horizontal al hacer scroll, solo con `transform`, mediante ScrollTrigger. SplitText parte el título «La tira de la silla» en caracteres y los baja unos píxeles al entrar; el texto ya es legible antes y si el script falla. Sin movimiento reducido, o sin JavaScript, la tira se apila y se puede leer entera.

### Prueba de intercambio

El hero nombra a Lito Cárcamo y a la Colonia Kennedy, y el boleto dice «Corte clásico L 150» sobre la foto del corte. Cambiar un logo no lo vuelve la portada de otro rubro.

## Taller — Pavón

### Ficha

- Cliente: ficha de venta de CotitoHN. El negocio es ficticio.
- Rubro: hojalatería y mecánica de barrio.
- Ciudad: Colonia Satélite, San Pedro Sula.
- Dueño de la ficha: Marvin Pavón.
- Público: quien llega con un golpe o un mantenimiento y quiere un «desde» antes de escribir.
- Objetivo: cotizar por WhatsApp (nombre, vehículo, año, daño y fotos que se adjuntan en el chat, no en el servidor).

### Adjetivos

Directo, de bahía, concreto.

### Referencias

1. [Singer Vehicle Design](https://singervehicledesign.com/). Se toma la foto del trabajo a escala de cartel y el tipo como letrero, no como banner.
2. [Garage Italia](https://www.garage-italia.com/). Se toma el taller como escena (puerta, piso, piezas), no como grilla de iconos.
3. [Canepa](https://www.canepa.com/). Se toma el detalle de la pieza (resorte, disco) al lado de la bahía, con tamaños desiguales.

Anti-referencias: las mismas dos. Una ficha de taller hecha con tarjetas «desde L …» idénticas y un anillo azul de formulario cae en Fresha y en shadcn.

### Tipografía

- Display: **Sporting Grotesque** Bold, de Lucas Le Bihan / Velvetyne. Grotesca comprimida, de letrero de bahía. Archivo oficial `fonts/SportingGrotesque-Bold.woff2`. SIL OFL 1.1, nombre reservado «Sporting Grotesque», en `fonts/OFL-SportingGrotesque.txt`.
- Texto: la misma Libertinus Sans. El cuerpo se lee; el letrero no.

Precarga solo Sporting Grotesque.

### Paleta

Sacada del mosaico amarillo de la puerta de Caracas y del concreto de alrededor.

- `--paper`: `oklch(0.96 0.008 95)`
- `--ink`: `oklch(0.27 0.02 250)`
- `--muted`: `oklch(0.4 0.015 250)`
- `--accent`: `oklch(0.86 0.16 95)` — el amarillo de la cinta y del mosaico. Siempre como fondo, con texto oscuro encima. No se usa como color de letra sobre el papel.

### Interacción firma

**La cinta de enmascarar.** Un deslizador a todo el ancho parte dos fotos (Naucalpan a la izquierda, el portón de Xochimilco a la derecha). La cinta amarilla sigue a `--pos`. El teclado mueve el `input` y el marco lo copia. ScrollTrigger solo estira la cinta en vertical (`scaleY`) al entrar en la sección; SplitText hace lo mismo que en la barbería con el título. El porcentaje no lo anima GSAP, para que el control quede en la persona. La página dice que no son el mismo carro.

### Prueba de intercambio

El hero dice «Marvin Pavón» y «Satélite», el bloque amarillo es el precio de un panel (L 1,800) y la foto es una puerta de taller, no un auto de anuncio. No sirve para una barbería ni para un seguro.

## Portada

Una sola `h1`: «Dos fichas para mandar por WhatsApp.» A la izquierda, Don Lito en Bluu Next sobre la foto del corte. A la derecha, y en el teléfono en una franja amarilla con la foto al costado, Pavón en Sporting Grotesque. No son dos tarjetas iguales. La portada no carga GSAP.

## GSAP

`vendor/gsap/gsap.min.js`, `ScrollTrigger.min.js` y `SplitText.min.js`, versión 3.15.0, del paquete público npm. Licencia estándar sin cargo de GreenSock / Webflow: `vendor/gsap/LICENSE.txt` y la línea de copyright dentro de cada archivo. No hay CDN. Se piden después de `load` del documento y solo si no hay reduced-motion ni ahorro de datos.

## Checklist de las 10 señales

1. Sin degradado índigo–violeta, sin orbes ni glow.
2. Ni Inter, ni Roboto, ni Arial, ni la pila del sistema como familia principal. Hay fallback de sistema solo mientras llega el `woff2`.
3. El hero no está centrado, no tiene píldora «Nuevo» y no ofrece dos botones gemelos.
4. No hay tres tarjetas iguales. La barbería tiene un precio grande y una lista. El taller tiene un panel a L 1,800 y una orden. La tira usa tres anchos distintos.
5. Sin vidrio, sin sombra de color, sin modo oscuro por defecto. El horario del taller es una franja de tinta, no un tema oscuro del sitio.
6. Sin emojis ni iconos de línea. WhatsApp es una palabra.
7. Radio 0, borde de 1 px en tinta, espaciado propio. El foco es el acento o la tinta, no un anillo azul.
8. Sin etiquetas en mayúsculas sobre cada título, sin 01/02/03, sin el mismo fade en cada sección.
9. Los textos nombran persona, colonia y precio. No hay «soluciones integrales».
10. La prueba de intercambio está arriba, por demo.

## Lo que no se pudo cumplir tal cual, y por qué

- Las fuentes de Fontshare (ITF Free Font License, versión de agosto de 2026) permiten autohospedarlas en el sitio propio y prohíben redistribuir los archivos. Este repositorio es público, así que versionar esos woff2 sería redistribuirlos. Se usaron familias OFL de Velvetyne y Libertinus, que el brief también acepta y que sí se pueden guardar en el repo.
- No hay fotos del cliente. El dueño autorizó stock con licencia comercial. Se eligieron locales latinoamericanos reales y se dice en la página que no son la Kennedy ni la Satélite.
- El comparador del taller no es el antes y el después del mismo panel: no había un par libre con esa licencia. El texto lo explica en vez de simular un arreglo.
