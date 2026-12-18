# MEJORAS — Plan de mejoras

## M-001: Barra superior en donde haya botón de salida, y modo oscuro/claro

### 1) Barra superior donde haya botón de salida

- **Dónde:** en los modales *Check-in Exprés* (`src/components/CheckinModal.tsx`) y *Registrar Resultado (4 toques)* (`src/components/OutcomeModal.tsx`), donde existe el botón X de cierre (`aria-label="Cerrar"`); y en la pestaña *Config* (`src/components/ConfigView.tsx`), donde existe el botón *Cerrar sesión* (icono `LogOut`).
- **Qué:** agregar una barra superior consistente en esos lugares, igual al diseño de la App Bar principal de `src/App.tsx`.
- **Criterio:** el botón de salida/cierre debe estar en una barra superior uniforme, con área táctil >= 44px.

### 2) Modo oscuro/claro

- **Qué:** añadir un interruptor de tema (claro/oscuro) accesible desde la App Bar o la pestaña *Config*.
- **Criterio:** la preferencia se guarda (localStorage o `app_settings`) y se aplica a toda la app.

## M-002: Responsivo (se ve en la computadora)

- **Dónde:** en los contenedores principales que tienen la restricción `max-w-md`: el contenedor de la app en `src/App.tsx`, la barra inferior de navegación en `src/App.tsx`, y los contenedores de los modales *Check-in Exprés* (`src/components/CheckinModal.tsx`) y *Registrar Resultado (4 toques)* (`src/components/OutcomeModal.tsx`).
- **Qué:** quitar la restricción de ancho máximo (`max-w-md`) para que el programa use el ancho disponible en pantallas grandes; mantener el diseño mobile-first en viewport 375x812.
- **Criterio:** en una computadora el layout se expande (la columna central deja de estar limitada a ~28rem) sin romper la navegación inferior ni los modales.

## M-003: Side Bar con el botón de salida

- **Dónde:** en la navegación principal de la app (reemplazando o complementando la barra inferior actual).
- **Qué:** agregar una Side Bar y colocar en ella el botón de salida (Cerrar sesión).
- **Criterio:** la Side Bar contiene el botón de salida, con área táctil >= 44px.

## M-004: Gestión de varios proyectos

- **Qué:** el programa debe administrar varios proyectos; cada proyecto tiene sus propias metas; además debe existir una meta global. Los proyectos se seleccionan desde la Side Bar.

## M-005: Ajuste de tarjetas por arrastre

- **Dónde:** en las tarjetas de las vistas principales (Hoy, Retorno, Plan, Config).
- **Qué:** agregar un controlador de arrastre para aumentar y disminuir el ancho de las tarjetas; el resto de la pantalla se ajusta al tamaño que deja libre el sidebar (Side Bar).
- **Criterio:** el ancho de las tarjetas se ajusta arrastrando, y el resto de la pantalla se adapta al espacio libre que deja el sidebar.
