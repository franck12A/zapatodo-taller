---
name: Zapatodo Taller
description: Interfaz de gestión para un taller de reparación de calzado
colors:
  ink: "#1b1714"
  ink-soft: "#3d352d"
  paper: "#f3eee4"
  paper-soft: "#f8f4ec"
  paper-lift: "#fbf7ef"
  surface: "#fffdf9"
  line: "#e3dacb"
  line-strong: "#d3c7b3"
  accent: "#a8481f"
  accent-soft: "#f4e2d6"
  ok: "#3f6a4c"
  ok-soft: "#e4efe6"
  danger: "#a3372c"
  danger-soft: "#f8e3df"
  amber: "#8a6116"
  amber-soft: "#f6ecd5"
  rail: "#1e1a16"
typography:
  display:
    fontFamily: "Fraunces, Georgia, 'Times New Roman', serif"
    fontSize: "clamp(34px, 3.4vw, 44px)"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "10.5px"
    fontWeight: 600
    letterSpacing: "0.11em"
rounded:
  sm: "8px"
  md: "10px"
  lg: "14px"
  xl: "18px"
  pill: "999px"
spacing:
  xxs: "4px"
  xs: "8px"
  sm: "12px"
  md: "18px"
  lg: "26px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper-lift}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  input:
    backgroundColor: "#ffffff"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
    height: "40px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "18px"
  nav-item-active:
    backgroundColor: "#2f2a24"
    textColor: "#fdf7ec"
    rounded: "{rounded.md}"
    padding: "10px 12px"
    height: "40px"
---

# Design System: Zapatodo Taller

## Overview

**Creative North Star: "El mostrador de cuero"**

La interfaz se imagina como el mostrador de un taller: una superficie de papel cálida donde se apoyan las órdenes, un riel oscuro como el banco de trabajo al fondo y el cobre de las suelas y las herramientas como única marca de color. No hay fotografías ni ilustraciones: lo que se ve son los datos del taller, puestos en una jerarquía que se lee de pie y de reojo.

La densidad es la de una herramienta en uso, no la de un sitio de marketing. Las filas muestran cliente, trabajo y estado en una sola línea; las cifras que se comparan (stock, precios, mínimos) van en serif y con números de ancho fijo; el estado siempre se escribe además de colorearse. El cobre aparece poco —acción principal, enlace, aviso— y esa rareza es la que lo vuelve señal.

El movimiento es breve y funcional: el riel no se anima, las filas responden con un cambio de fondo, los botones se hunden 3% al presionar y los paneles entran una vez (drawer desde el borde derecho, modal desde el centro). Nada se mueve por scrollear y todo se detiene con `prefers-reduced-motion`.

**Key Characteristics:**
- Papel cálido de fondo, tinta casi negra para texto y acciones, cobre para señalar.
- Fraunces para títulos y cifras; Inter para todo lo que se lee rápido.
- Superficies planas con borde de 1 px; la sombra se reserva para lo que se superpone.
- Estado con etiqueta y punto de color, nunca solo color.
- Controles de 44 px en pantalla táctil y foco visible en todo lo interactivo.

## Colors

Una paleta de papel, tinta y cobre, con familias de estado que se distinguen por tinte y no por saturación. Los tokens del frontmatter son exactamente las variables CSS de `web/src/styles.css`.

### Primary

- **Cobre de herramienta** (`accent`): acción principal de la marca, enlaces, icono activo del riel, punto de "lista sin avisar" y relleno de la barra de stock. Nunca cubre superficies grandes.
- **Tinta de mostrador** (`ink`): texto principal, títulos y fondo del botón primario.

### Secondary

- **Verde de retiro** (`ok`): estado LISTO, insumo en orden, confirmaciones.
- **Ámbar de ingreso** (`amber`): estado RECIBIDO y ajustes de stock.
- **Rojo de alerta** (`danger`): CANCELADO, stock bajo, errores de formulario.

### Neutral

- **Papel de taller** (`paper`): fondo de la aplicación, con un lavado radial apenas más claro arriba a la izquierda.
- **Papel suave** (`paper-soft`): celdas de datos, pies de panel, fondos de estado vacío.
- **Papel elevado** (`paper-lift`): texto del botón primario y pie de los paneles.
- **Superficie** (`surface`): tarjetas, listados, paneles y toasts claros.
- **Borde** (`line`) y **borde fuerte** (`line-strong`): separadores y contornos de controles.
- **Riel** (`rail`): barra lateral y panel de login; el único lugar oscuro de la interfaz.
- **Gris de oficio** (`ink-soft`): texto secundario dentro de paneles y descripciones.

### Named Rules

**La regla del cobre escaso.** El cobre no pasa del 10% de una pantalla. Si dos elementos compiten por él, uno deja de ser importante.

**La regla del estado escrito.** Un estado lleva siempre su palabra; el color y el punto lo refuerzan, nunca lo reemplazan.

## Typography

**Display Font:** Fraunces (con Georgia y serif de sistema como respaldo), variable 400–600, autoalojada en `web/public/fonts/fraunces-latin.woff2`.
**Body Font:** Inter (con la sans del sistema como respaldo), variable 400–600, autoalojada en `web/public/fonts/inter-latin.woff2`.
**Label Font:** la misma Inter, en versalitas de interfaz.

**Character:** una serif de taller para lo que se mira y una sans neutra para lo que se lee. La serif aporta oficio y jerarquía sin volverse decorativa; la sans mantiene la densidad y la legibilidad en listas y formularios.

### Hierarchy

- **Display** (600, `clamp(34px, 3.4vw, 44px)`, 1.02, -0.025em): título de cada vista. En el login crece a `clamp(46px, 5.6vw, 76px)` porque ahí es la única pieza de marca.
- **Figura** (600, Fraunces 34px en tarjetas de stock y 19–23px en paneles): cifras que el operario compara —stock, precio, saldo, número de orden— con `font-variant-numeric: tabular-nums`.
- **Headline** (600, 22–23px): títulos de drawer y modal.
- **Body** (400, 15px/1.45): descripción de la orden y texto de panel; secundario en 13.5px y 12.5px.
- **Label** (600, 10.5–11.5px, 0.11em, mayúsculas): encabezados de tabla y rótulos de sección dentro de paneles.

### Named Rules

**La regla de las cifras en Fraunces.** Todo número que se compara se compone en Fraunces con ancho fijo. Un precio o un stock en la sans se lee como texto, no como dato.

**La regla de las dos voces.** Fraunces para títulos y cifras, Inter para interfaz. No entra una tercera familia, ni siquiera para un detalle.

## Layout

La aplicación es un riel fijo de 252 px a la izquierda y un área de contenido que se centra a un máximo de 1080 px, con padding lateral de `clamp(20px, 4vw, 52px)` y 40 px arriba. Cada vista abre con un `h1` y un resumen en una línea, sigue con una barra de búsqueda y filtros, y termina en un listado o una grilla de tarjetas.

El listado de órdenes es una grilla de cinco columnas (número, cliente y trabajo, monto y fecha, estado, acceso) que se angosta a 1120 px y colapsa a tres columnas en 720 px, donde se ocultan monto y acceso. Los insumos usan una grilla equivalente que, por debajo de 940 px, pasa a dos filas por insumo. Las tarjetas de stock bajo van de 220 a 248 px de mínimo y se vuelven una sola columna en móvil.

En 940 px el riel desaparece: aparece una barra superior con la marca y el cierre de sesión, y una barra inferior fija con las cuatro secciones. El contenido gana 104 px de padding inferior para no quedar debajo. El login pasa de dos columnas a una en 880 px, con el panel de marca reducido a una cabecera.

Los paneles se superponen: drawer de 480 px desde la derecha para el detalle de una orden o un insumo, modal de 520 px centrado para altas y movimientos.

### Named Rules

**La regla del mostrador despejado.** Una vista tiene un título, una barra de trabajo y una lista. Cualquier cosa que no ayude a encontrar, abrir o registrar una orden se va.

## Elevation & Depth

El sistema es plano en reposo y usa dos mecanismos separados: **borde** para lo que está apoyado sobre el papel (listados, tarjetas, búsqueda, botones secundarios) y **sombra** para lo que flota (drawer, modal, toasts). Nunca las dos sobre la misma superficie.

La sombra es amplia y difusa, con desplazamiento, para separar el panel del fondo sin dibujar un contorno. El drawer agrega una sombra direccional hacia la izquierda; el modal, una sombra centrada.

### Shadow Vocabulary

- **Panel flotante** (`0 24px 60px -28px rgba(35, 26, 18, 0.45)`): modales y toasts.
- **Drawer lateral** (`-30px 0 70px -40px rgba(28, 22, 16, 0.55)`): panel de detalle.

### Named Rules

**La regla de una sola elevación.** Borde o sombra, nunca ambos. Una tarjeta con borde no lleva sombra; un panel con sombra no lleva borde.

## Shapes

Los controles usan 10 px de radio, los botones chicos 8 px, las tarjetas y listados 14 px, y los paneles 18 px. Los estados, etiquetas y contadores son píldoras de 999 px. Los bordes son siempre de 1 px y completos: no hay barras laterales, bordes de un solo lado ni recortes decorativos.

El único gesto gráfico fuera de esa norma es el marco punteado del panel de login, separado 16 px del borde, que evoca la costura de un corte de cuero. No se repite en la aplicación.

## Components

### Buttons

- **Shape:** radio de 10 px, altura 40 px; variante chica de 32 px que sube a 44 px en pantalla táctil.
- **Primary:** fondo tinta, texto papel claro; una sola acción primaria por vista.
- **Hover / Focus:** el fondo se aclara apenas; el foco dibuja un anillo de cobre de 2 px con 2 px de separación; al presionar, `scale(0.97)` en 140 ms.
- **Secondary / Quiet / Danger:** secundario con borde y superficie; quiet sin borde ni fondo para acciones de fila; danger en texto rojo sobre transparente, sin relleno.
- **WhatsApp:** verde de marca sobre tinte claro, solo en el panel de la orden.

### Chips

- **Style:** píldora de 42 px de alto con borde fuerte; activa en tinta con texto claro.
- **State:** "Incluir inactivos" es un filtro, no una acción: mantiene el estado en `aria-pressed`.

### Cards / Containers

- **Corner Style:** 14 px.
- **Background:** superficie sobre papel.
- **Shadow Strategy:** ninguna; ver Elevation.
- **Border:** 1 px de `borde`.
- **Internal Padding:** 18 px en tarjetas, 15–20 px en filas de listado.

### Inputs / Fields

- **Style:** fondo blanco, borde fuerte de 1 px, radio de 10 px, 10×12 px de padding; la etiqueta va arriba, en 12 px, y es visible siempre.
- **Focus:** borde cobre y anillo de 3 px al 13% de cobre.
- **Error / Disabled:** el error va debajo del formulario en un bloque rojo suave con el mensaje del backend; los controles deshabilitados bajan a 55% de opacidad.

### Navigation

- **Style:** riel oscuro con la marca arriba, secciones en 13.5 px y el email de sesión abajo.
- **States:** inactivo en gris cálido; hover con blanco al 5.5%; activo con blanco al 8% y el icono en cobre; el contador de stock bajo es una píldora de cobre.
- **Mobile:** barra superior con marca y salida, más barra inferior de tres secciones con el mismo contador.

### Order Row

- **Shape:** fila de 72 px, botón completo, borde inferior de 1 px.
- **Content:** número en serif, cliente y descripción truncada, monto y fecha alineados a la derecha, estado en píldora y chevron que se desplaza 2 px en hover.
- **Signal:** un punto de cobre junto al número marca las órdenes LISTO a las que todavía no se avisó.

### Pickup Card

- **Shape:** tarjeta de 14 px de radio con borde de 1 px, en grilla de 300 px mínimos que pasa a una columna en móvil.
- **Content:** número de orden, etiqueta de aviso, días de espera en Fraunces (cobre; rojo desde los 7 días), cliente, teléfono enlazado, trabajo, precio y saldo.
- **Actions:** avisar por WhatsApp y marcar retirado, ambos de 44 px en pantalla táctil; la tarjeta desaparece de la lista al retirarse.

### Status Pill

- **Shape:** 26 px de alto, 999 px de radio, punto de 5 px y etiqueta de 11.5 px.
- **Variants:** RECIBIDO en ámbar, EN_TRABAJO en un tinte terracota, LISTO en verde, RETIRADO en gris y CANCELADO en rojo.

### Overlays

- **Behavior:** drawer desde la derecha en 320 ms con `cubic-bezier(0.32, 0.72, 0, 1)`; modal centrado en 220 ms con `cubic-bezier(0.23, 1, 0.32, 1)` desde `scale(0.96)` y opacidad 0.
- **Accessibility:** el foco entra al primer campo, queda atrapado, Escape cierra y el foco vuelve al control que abrió el panel. El fondo bloquea el scroll y se atenúa con un velo.

## Do's and Don'ts

### Do:

- **Do** apoyar tarjetas y listados sobre papel con borde de 1 px; reservar la sombra para paneles flotantes.
- **Do** componer precios, stock, saldos y números de orden en Fraunces con `tabular-nums`.
- **Do** escribir el estado junto al color en cada píldora y usar el cobre en menos del 10% de la pantalla.
- **Do** mantener 44 px de alto en controles táctiles y un anillo de foco de cobre visible.
- **Do** usar el vocabulario del taller: "recibido", "en trabajo", "listo", "retirado", "seña", "reponer".
- **Do** dejar los textos secundarios en `ink-soft` o `muted`, nunca en un gris inventado.

### Don't:

- **Don't** combinar borde y sombra en la misma superficie.
- **Don't** poner un antetítulo o kicker sobre el `h1`; el título carga solo con su tamaño.
- **Don't** usar blanco puro como fondo de página ni negro puro como texto.
- **Don't** comunicar un estado solo con color: siempre etiqueta y punto.
- **Don't** animar `height`, `width`, `margin` o `top/left`; solo `transform` y `opacity`, con curvas propias y menos de 300 ms salvo paneles.
- **Don't** anidar tarjetas ni usar tarjetas como estructura de página.
- **Don't** agregar íconos emoji ni glifos sueltos: todos los íconos son SVG dibujados con el mismo trazo.
- **Don't** inventar fotografías, clientes, testimonios o direcciones del taller.
