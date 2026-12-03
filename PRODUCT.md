# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Backend NestJS 11 con Prisma 6 y PostgreSQL; interfaz web en React 19 + Vite + TypeScript estricto (`web/`). La API se autentica con JWT y está pensada para un único usuario por taller.

## Users

El dueño u operario del taller de calzado, de pie en el mostrador o en el banco de trabajo, con el par de zapatos delante y el cliente esperando. Necesita encontrar una orden por nombre, teléfono o número de cinta en segundos, cambiar su estado y registrar consumo de insumos sin dejar el mostrador.

**Asumido:** un solo usuario por taller. El modelo de datos tiene `User` pero no roles ni permisos; si el taller crece a varios operarios, eso hay que definirlo antes de abrir la app a más gente.

## Product Purpose

Reemplaza la libreta y la planilla suelta: cada par que entra queda con número, cliente, trabajo, precio, seña y fecha estimada; cada cambio de estado deja historial; cada insumo tiene stock y mínimo, y cada entrada, salida o ajuste queda registrado. El éxito es poder responder "¿dónde está este par?" y "¿qué falta comprar?" sin buscar en papeles.

## Positioning

La herramienta sigue el flujo real de una zapatería y no el de un comercio genérico: estados que van de recibido a en trabajo, listo y retirado (con vuelta a trabajo cuando el cliente vuelve a reclamar), seña separada del saldo, aviso de retiro por WhatsApp y stock medido en las unidades en que se compra el material (metros de hilo, mililitros de pegamento, pares de suelas). Un POS genérico tendría que inventar todo eso.

## Operating Context

- La orden se recibe en el mostrador: nombre y teléfono del cliente, qué hay que arreglar, precio en pesos enteros, seña opcional y fecha estimada de entrega.
- El número de orden es la referencia con el cliente; se busca por nombre, teléfono o `#número`.
- El aviso de retiro se manda a mano por WhatsApp desde el detalle de la orden o desde la lista "para retirar", y la app registra cuándo se avisó.
- La lista "para retirar" junta las órdenes en estado LISTO; el filtro de 3, 7 o 14 días deja solo las que llevan tiempo esperando para insistir con el retiro. Desde ahí se marca el retiro o se vuelve a avisar.
- Los insumos se consumen al trabajar: la salida descuenta stock, la compra es una entrada y el inventario físico se corrige con un ajuste a un valor final.
- La alerta de stock bajo se dispara cuando el stock queda igual o por debajo del mínimo de un insumo activo.
- Todo se lee y escribe en español rioplatense; el dinero se muestra en pesos argentinos.

## Capabilities and Constraints

Implementado:

- Login con JWT; todas las rutas salvo `POST /auth/login` exigen `Authorization: Bearer <token>`.
- Órdenes: alta, listado con búsqueda, filtro por estado y paginación; detalle con historial y fechas; cambio de estado validado contra una tabla de transiciones (409 con mensaje que dice qué sí se puede hacer); edición; marca de aviso al cliente.
- Insumos: alta, edición, listado, activar/desactivar; movimientos ENTRADA/SALIDA/AJUSTE transaccionales; salida mayor al stock rechazada; historial por insumo; listado de stock bajo.
- Interfaz web: login, órdenes, "para retirar" (todas las listas, con filtro de 3, 7 o 14 días de espera), insumos y stock bajo, con alta de orden e insumo y registro de movimientos.

Restricciones:

- RETIRADO y CANCELADO son estados finales: no salen de ahí.
- El stock nunca puede quedar negativo, incluso con pedidos simultáneos: la validación vive en el `UPDATE` condicional, no en una lectura previa.
- Stock y mínimos son `Decimal(10,2)` y la API los entrega como string con dos decimales.
- El dinero es `Int`: pesos enteros, sin centavos.
- El login tiene rate limit por IP.

Fuera de alcance por ahora, según lo acordado: listado de clientes, ABM de tipos de arreglo y dashboard. La interfaz no ofrece tipos de arreglo al crear una orden porque no existe endpoint de catálogo.

**Asumido:** no hay envío automático de WhatsApp, ni integración con impresora, balanza o medios de pago.

## Brand Commitments

- Nombre: Zapatodo; bajada: "Taller de calzado".
- Voz: español rioplatense, directa, sin jerga de software ("Entrá al taller", "Nueva orden", "Reponer 3 u").
- No hay logo provisto; hoy la marca es un monograma Z tipográfico sobre cobre. Cualquier logo real del taller debe reemplazarlo.
- No se inventan testimonios, clientes, direcciones, horarios ni teléfonos reales.

## Evidence on Hand

- `prisma/seed.ts`: datos de DEMO ficticios (6 clientes, 8 insumos, 5 tipos de arreglo, 6 órdenes) con teléfonos de ejemplo. No son datos reales ni prueba social.
- No hay fotografías, logo, local, horarios, precios oficiales ni textos de marca del taller.
- La interfaz no usa imágenes: todo es tipografía, color y datos reales de la API.

## Product Principles

1. **El mostrador manda.** Cada pantalla se resuelve de pie y con el cliente esperando: buscar, abrir, cambiar de estado y volver, sin pasos de más.
2. **El historial no se reescribe.** Los estados dejan rastro y una transición inválida se rechaza con un mensaje que explica qué sí se puede hacer.
3. **El stock es una verdad física.** Toda entrada, salida o ajuste actualiza el número y deja el movimiento en la misma transacción; el stock no puede quedar negativo.
4. **Los datos del taller son del taller.** Nada de datos reales en el seed ni de acciones destructivas silenciosas: el seed aborta si ya hay órdenes o clientes.
5. **La interfaz habla el idioma del oficio.** "Listo", "retirado", "seña", "fana", "suela N°40": el vocabulario viene del taller, no del software.

## Accessibility & Inclusion

Objetivo asumido: WCAG AA. Contraste mínimo 4.5:1 en texto, controles de 44 px en pantallas táctiles, foco visible y atrapado en diálogos, cierre con Escape y respeto por `prefers-reduced-motion`. No hay una necesidad declarada por el usuario ni una auditoría con lector de pantalla.
