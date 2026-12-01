# Sistema visual de Teselia Equipo (`src/ui`)

Base visual común para TODAS las pantallas. Se importa siempre desde `@/ui`. Comparte lenguaje con la
web de la plataforma: letra **Inter**, color de marca petróleo **#0E7490**, neutros gris azulado, botones y campos casi rectos, tarjetas blancas
con sombra muy suave, mucho aire. Pensada para comerciales en la calle: letra grande, un botón grande
por acción, todo con estados de cargando / vacío / error.

## Reglas (para quien pula una pantalla)

1. **Nada de colores a mano**: `const colores = useColores()` y `colores.<token>`. Funciona en claro y oscuro.
2. **Texto siempre con `<Texto>`** (no `<Text>` de react-native): pone Inter con el peso correcto. Si
   pasas `fontWeight` en `style`, `<Texto>` lo convierte en la familia Inter de ese peso (en Android un
   `fontWeight` no cambia el corte de una fuente propia). Si de verdad pintas un `<Text>`/`TextInput`
   a mano: `fontFamily: FUENTE.semi` o `fuenteDe('600')`.
3. **Espacios y radios con tokens** (`ESPACIO`, `RADIO`), nunca números sueltos salvo ajustes finos.
4. **Una acción principal por pantalla** (`<Boton>` primario). El resto, `secundario` o `fantasma`.
5. Sin mayúsculas espaciadas, sin «antetítulos» decorativos, alineado a la izquierda (reglas del
   rediseño de la web, sep-2026). Verde (`exito`) solo para cosas positivas de verdad (hecho, cobrado).
6. Mínimo `ALTO_TOQUE` (56) de alto en cualquier cosa que se toque.

## Tokens (`tema.ts`)

### Colores — `useColores()`

| Token | Claro | Oscuro | Para qué |
|---|---|---|---|
| `fondo` | `#F4F6FA` | `#0B0F14` | fondo de pantalla |
| `tarjeta` | `#FFFFFF` | `#141A23` | tarjetas, campos, barra de pestañas |
| `superficieSuave` | `#EEF1F6` | `#1A212C` | pulsado de filas/tarjetas, campos bloqueados, píldoras neutras |
| `texto` | `#141B2D` | `#F2F5FA` | texto principal |
| `textoSuave` | `#5A6478` | `#98A3B5` | secundario, fechas, ayudas (AA sobre fondo y tarjeta) |
| `borde` / `bordeFuerte` | `#E3E8F0` / `#CBD3DF` | `#232C3A` / `#323D4F` | líneas de tarjeta / bordes de campo y botón secundario |
| `primario` | `#0E7490` | `#2DB3C9` | acción principal, enlaces, pestaña activa |
| `primarioPulsado` | `#155E75` | `#22A0B5` | pulsado del botón primario |
| `primarioSuave` | `#E2F3F7` | `#0F2A33` | fondo de iconos, píldora de pestaña, tarjeta destacada |
| `sobrePrimario` | `#FFFFFF` | `#FFFFFF` | texto/icono encima de `primario` |
| `cabecera` | `#0E7490` | `#0B1220` | barra superior (franja de marca a sangre) |
| `sobreCabecera` / `sobreCabeceraSuave` | blanco / blanco 74 % | blanco / blanco 68 % | título y subtítulo encima de la cabecera |
| `peligro` / `peligroSuave` | `#C23B3B` / `#FCEDED` | `#F07A7A` / `#3A1C1F` | errores, borrar |
| `exito` / `exitoSuave` | `#00855A` / `#E3F6EE` | `#2BD99F` / `#0F2E24` | hecho, guardado |
| `aviso` / `avisoSuave` | `#A35F00` / `#FFF3DD` | `#F2B04A` / `#33270F` | atención (vence hoy, falta algo) |
| `marca` | `#0E7490` | `#0E7490` | el color del logo (no cambia en oscuro) |
| `acento` | `#0891B2` | `#2DB3C9` | botones destacados; uso puntual |

### Tipografía

- `FUENTE.normal | media | semi | negrita` → Inter 400 / 500 / 600 / 700 (ficheros en `assets/fonts`,
  los carga `app/_layout.tsx` con `useFonts` antes de quitar el splash).
- `TAMANO`: `pequeno` 15 · `normal` 18 · `grande` 20 · `titulo` 26 · `tituloGrande` 32.
- Variantes de `<Texto variante=…>`:

| Variante | Uso |
|---|---|
| `normal` (por defecto) | texto corriente, 18 |
| `suave` | secundario, 18 gris |
| `pequeno` | fechas, ayudas, pies, 15 gris |
| `fuerte` | etiqueta de dato o nombre dentro de una fila, 18 semibold |
| `subtitulo` | título de tarjeta / sección, 20 semibold |
| `titulo` | título dentro de la pantalla, 26 bold |
| `tituloGrande` | portada (login, resumen del día), 32 bold |
| `dato` | cifras: precios, horas, contadores (números tabulares) |
| `enlace` | texto que se toca, color de marca semibold |

### Espacios, radios, sombras

- `ESPACIO`: `xs` 4 · `s` 8 · `m` 16 · `l` 24 · `xl` 32 · `xxl` 48. Margen lateral de pantalla: 20 (`m + xs`).
- `RADIO`: `s` 6 (botones, campos, avisos — casi recto, firma de la marca) · `m` 12 (tarjetas) ·
  `l` 20 (hojas, burbujas, carrusel) · `total` 999 (píldoras, círculos).
- `SOMBRA.suave | media | alta` y `useSombra(nivel)`: sombra solo en claro (en oscuro separan los bordes).
  `<Tarjeta>` y `<Boton>` ya la llevan; úsala a mano solo en piezas flotantes.

## Componentes

| Componente | Cuándo | Props nuevas (todas opcionales) |
|---|---|---|
| `<Pantalla titulo scroll>` | contenedor de toda pantalla; pone el título de la cabecera de color. `scroll={false}` si dentro va una `<Lista>` | — |
| `<PilaDeApartado/>` | `_layout.tsx` de cada pestaña: cabecera de color con título blanco alineado a la izquierda | — |
| `<Tarjeta onPress>` | agrupar un elemento (cliente, tarea, activo) | `variante`: `normal` · `plana` (sin sombra) · `destacada` (color de marca suave, lo que pide atención); `acento`: color de franja izquierda (estado / categoría); `relleno`: `amplio` |
| `<Boton texto onPress>` | una acción | `variante`: `primario` · `secundario` · `peligro` · `fantasma` (sin caja) · `claro` (blanco sobre franja de color); `iconoFinal` (p. ej. `arrow-forward`); `tamano="compacto"` (44 px, solo dentro de filas); `ancho={false}`; `style` |
| `<Campo etiqueta>` | cualquier entrada de texto; borde de color al escribir, error debajo; con `secureTextEntry` trae el ojo | `icono` (izquierda), `ayuda` (texto gris debajo) |
| `<Lista …useListaPaginada>` | listas paginadas con tirar para recargar y «Cargar más»; trae cargando/vacío/error | `vacio.icono` |
| `<Cargando/>`, `<EstadoVacio/>`, `<EstadoError/>` | pantalla (o lista) sin datos: medallón con icono + texto + botón | — |
| `<Aviso tono titulo>` | mensaje dentro de una pantalla: error de formulario (`error`), info, `exito` («Guardado»), `aviso` | nuevo |
| `<Etiqueta texto tono punto>` | píldora de estado / fase («Visita», «Hecha», «Vence hoy»); tonos `neutro · marca · exito · peligro · aviso` | nuevo |
| `<Seccion titulo accion>` | bloque con título dentro de una ficha larga («Notas», «Actividad») con enlace a la derecha | nuevo |
| `<Fila titulo subtitulo icono derecha onPress ultima>` | filas de menú/ajustes; varias seguidas dentro de `<Tarjeta style={{ padding: 0, gap: 0 }}>` hacen un grupo | nuevo |
| `<Marca fondo tamano>` | logotipo «cubo + TESELIA EQUIPO»; `sobreAzul` encima de la franja, `sobreClaro` encima de blanco | nuevo |

### Patrones recomendados

- **Cabecera de ficha** (cliente, activo): `<Tarjeta relleno="amplio">` con `Texto variante="titulo"`, una
  fila de `<Etiqueta>` y debajo los botones (Llamar primario, el resto secundario).
- **Fila de lista**: nombre en `subtitulo`, detalle en `suave`, fecha en `pequeno`, flecha `chevron-forward`
  de 22 en `textoSuave`. Lo que pide atención: `variante="destacada"` o `acento={colores.aviso}`.
- **Segmentos** (Pendientes / Hechas, Mis clientes / Todos): caja `superficieSuave` con radio `RADIO.s + 4`,
  el activo en `tarjeta` + texto `primario` semibold.
- **Botón flotante** («Nueva tarea»): `<Boton ancho={false} icono="add">` en posición absoluta + `SOMBRA.media`.

## Pestañas, cabeceras, login, icono

- `app/(tabs)/_layout.tsx`: barra blanca con sombra hacia arriba; la pestaña activa lleva el icono relleno
  sobre una píldora `primarioSuave`. Globo rojo de no leídas en «Más».
- `app/_layout.tsx`: carga Inter (`FICHEROS_FUENTE`) con el splash puesto; barra de estado en blanco
  (las cabeceras son de color de marca / azul noche).
- `app/entrar.tsx`: franja de color de marca con la `<Marca>` y el cubo en filigrana + hoja blanca con el formulario.
- Iconos (`assets/images`): fondo petróleo #0E7490 con un cubo isométrico (tres rombos, la tesela
  del nombre) en blanco y celestes; splash #0E7490 (azul noche #0B1220 en oscuro). Generados con un
  script propio (sin logos de terceros). `marca-insignia.png` (cubo blanco translúcido) y
  `marca-color.png` (cubo sobre petróleo) los usa `<Marca>`.
