<p align="center"><img src="docs/cover.png" alt="Teselia Equipo" width="100%"></p>

# Teselia Equipo

App móvil (Android e iPhone) para el equipo comercial de una empresa de inversión inmobiliaria: clientes, activos, agenda, tareas y llamadas con grabación y revisión por IA, todo desde el móvil.

[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-blue.svg)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6)
![Expo SDK](https://img.shields.io/badge/Expo%20SDK-58-000020)
![React Native](https://img.shields.io/badge/React%20Native-0.88-61dafb)
![Kotlin](https://img.shields.io/badge/Kotlin-módulos%20nativos-7f52ff)
![Estado](https://img.shields.io/badge/estado-funcional%20(demo)-success)

> Desarrollada para una empresa del sector inmobiliario (anonimizada). Es la app del **equipo** (comerciales, gestores y administración), no la de los inversores. Esta versión pública no lleva marca, servidores, cuentas ni datos reales: trae un **modo demo** con datos inventados que funciona sin red. Es la compañera móvil de [teselia-plataforma-inmobiliaria](https://github.com/pau-olive/teselia-plataforma-inmobiliaria).

## Qué hace

- **Clientes**: búsqueda por nombre, teléfono o email, filtro «Mis clientes / Todos», ficha con fase, gestor, notas y botones de llamar, WhatsApp y correo.
- **Llamadas con seguimiento**: llama por la SIM del móvil, detecta cuándo conecta y cuelga (Android con un módulo Kotlin, iPhone con `CXCallObserver`) y al colgar abre una hoja para apuntar el resultado en la ficha.
- **Grabaciones y revisión por IA**: localiza el audio que ha dejado el marcador de Android, lo sube en segundo plano con reintentos y, cuando el servidor lo transcribe, el comercial revisa el resumen, la valoración de la llamada y los datos deducidos antes de guardarlos. En iPhone el audio se comparte a la app desde Notas.
- **Activos, agenda y tareas**: ficha del inmueble con galería y «Cómo llegar», calendario semanal de llamadas y visitas, tareas con vencimientos y cliente asociado.
- **Trabajo de campo**: investigación de un activo en la visita (formulario con guardado automático y fotos), gestión de inmuebles ocupados por fases con ruta de visitas, y registro de horas de prácticas.
- **Más**: notificaciones push que abren la pantalla correcta, chat de soporte con el equipo técnico, actualizaciones OTA y del APK desde un servidor propio (opcional).

## Capturas

Capturas reales de la versión web del modo demo (misma base de código que la app nativa).

| Entrar | Clientes | Ficha de cliente | Activo |
|---|---|---|---|
| ![Entrar](docs/screenshots/entrar.png) | ![Clientes](docs/screenshots/clientes.png) | ![Ficha de cliente](docs/screenshots/ficha-cliente.png) | ![Activo](docs/screenshots/ficha-activo.png) |

| Tareas | Calendario | Revisar llamada | Notificaciones |
|---|---|---|---|
| ![Tareas](docs/screenshots/tareas.png) | ![Calendario](docs/screenshots/calendario.png) | ![Revisar llamada](docs/screenshots/revisar-llamada.png) | ![Notificaciones](docs/screenshots/notificaciones.png) |

| Investigación | Ocupados | Prácticas | Soporte |
|---|---|---|---|
| ![Investigación](docs/screenshots/investigacion.png) | ![Ocupados](docs/screenshots/ocupas.png) | ![Prácticas](docs/screenshots/practicas.png) | ![Soporte](docs/screenshots/soporte.png) |

## Arquitectura

```mermaid
flowchart LR
    subgraph App["App (Expo / React Native)"]
        R[Pantallas expo-router<br/>app/]
        API[src/api<br/>cliente HTTP tipado]
        DEMO[src/demo<br/>servidor en memoria]
        SES[src/auth<br/>sesión Supabase]
        NAT[modules/<br/>Kotlin y Swift]
    end
    subgraph Backend["Backend (no incluido)"]
        WEB[Web con rutas<br/>/api/movil/**]
        SB[(Supabase<br/>Auth, Postgres, Storage, Realtime)]
    end
    R --> API
    R --> SES
    R --> NAT
    API -- modo demo --> DEMO
    API -- cookie de sesión + Bearer --> WEB
    SES --> SB
    NAT -- subida de audios,<br/>estado del dispositivo --> WEB
    WEB --> SB
```

- `app/`: una pantalla por fichero (expo-router), cinco pestañas: Clientes, Activos, Calendario, Tareas y Más.
- `src/api/`: una función tipada por endpoint. `peticion()` añade la sesión, aplica un tiempo máximo, refresca la sesión y reintenta una vez si llega un 401, y devuelve errores en español listos para enseñar.
- `src/demo/`: sustituto del backend y de Supabase. Con el modo demo activo ninguna llamada sale a la red.
- `modules/`: módulos nativos de Expo. `teselia-llamadas` (Android/iOS) llama y sigue el estado de la llamada; `grabaciones` (Android) busca audios en MediaStore, los sube, graba por accesibilidad en móviles sin grabador propio, permite soporte remoto con consentimiento y descarga actualizaciones del APK.
- `src/ui/`: sistema de diseño propio (tema claro y oscuro, letra Inter, componentes de pantalla, lista, tarjeta, botón, campo, estados de carga, vacío y error). Guía en [src/ui/README.md](src/ui/README.md).

El backend real (las rutas `/api/movil/**` y las tablas de Supabase) forma parte de la plataforma web original y no se publica.

## Tecnologías

- Expo SDK 58, React Native 0.88, React 19, expo-router con rutas tipadas y React Compiler
- TypeScript
- Supabase JS (autenticación y canal en tiempo real)
- expo-notifications, expo-updates, expo-image-picker, expo-share-intent
- Kotlin (módulos nativos Android: MediaStore, servicio de accesibilidad, instalador de APK) y Swift (CallKit en iOS)
- react-native-web para la versión web del modo demo

## Puesta en marcha

Requisitos: Node.js 20 o superior y npm. Para el móvil, la app Expo Go o un emulador; para las funciones nativas (llamadas, grabaciones), una *development build*.

```bash
git clone https://github.com/pau-olive/teselia-equipo-app.git
cd teselia-equipo-app
npm install
```

### Modo demo (sin configurar nada)

Sin `.env` la app arranca en modo demo: acepta cualquier email y contraseña, la sesión es simulada y todos los datos son inventados. Los cambios (tareas hechas, notas, mensajes de soporte) duran hasta recargar.

```bash
npm run web          # abre la app en el navegador (http://localhost:8081)
npm start            # QR para Expo Go en el móvil
```

Para comprobar que todo compila sin abrir nada:

```bash
npm run type-check                     # TypeScript
npx expo export --platform web         # genera dist/ (versión web estática)
npm run export:android                 # bundle JavaScript de Android
```

La carpeta `dist/` se puede servir con cualquier servidor estático que redirija a `index.html` (por ejemplo `npx serve -s dist`).

### Con backend propio

Copia `.env.example` a `.env` y rellena la URL y la clave anónima de Supabase y la URL de la web que expone `/api/movil/**`. `EXPO_PUBLIC_DEMO=1` fuerza el modo demo aunque haya backend. `EXPO_PUBLIC_UPDATES_URL` es opcional y activa las actualizaciones OTA desde un servidor propio.

### Build nativa

```bash
npx expo prebuild          # genera android/ e ios/ (no se versionan)
npx expo run:android       # requiere Android SDK
```

Para push reales hace falta un proyecto propio de Firebase (Android) y una clave APNs (iOS); no se incluye ninguna credencial, keystore ni `google-services.json`.

## Uso

1. En «Entrar», escribe cualquier email y contraseña (modo demo) y pulsa Entrar.
2. En Clientes, abre una ficha y usa Llamar, WhatsApp o Correo; añade una nota.
3. En Tareas, marca una tarea como hecha o crea una nueva vinculada a un cliente.
4. En Más, revisa una llamada grabada, lee las notificaciones o escribe al soporte.

## Estructura del repositorio

```
app/                    pantallas (expo-router)
  entrar.tsx            login
  (tabs)/clientes|activos|calendario|tareas|mas/
src/
  api/                  cliente HTTP y tipos de cada endpoint
  auth/                 sesión
  demo/                 datos inventados y servidor en memoria
  llamadas/ grabaciones/ grabaciones-ios/   llamar, seguir la llamada y subir el audio
  investigacion/ ocupas/ practicas/ tareas/ calendario/ clientes/ activos/
  push/ actualizacion/ dispositivo/
  ui/                   sistema de diseño
modules/
  teselia-llamadas/     módulo nativo Android (Kotlin) e iOS (Swift)
  grabaciones/          módulo nativo Android (Kotlin)
plugins/                config plugin de la extensión de compartir audio en iOS
assets/                 icono, splash y fuente Inter (OFL)
docs/                   portada y capturas
```

## Decisiones técnicas

- **Modo demo como un backend más.** En vez de llenar las pantallas de condicionales, el modo demo se engancha en dos puntos: un cliente de Supabase en memoria (login con cualquier credencial, sesión persistente) y un servidor falso que responde a las mismas rutas `/api/movil/**` con las mismas formas que el real. Las pantallas no saben en qué modo están, así que lo que se ve en la demo es el código de producción.
- **Sesión compartida con la web.** La app manda la misma cookie de sesión de Supabase que lee la web, además del Bearer, para que el backend reutilice su autenticación sin rutas especiales. Si llega un 401 refresca la sesión y reintenta una vez.
- **Grabaciones robustas sin depender del momento.** Al colgar no siempre existe aún el audio: el marcador lo escribe segundos después, a veces en otra carpeta según el fabricante. Una cola persistente busca la grabación dentro de una ventana de tiempo alrededor de la llamada, espera sin gastar intentos si falta el permiso y sube con reintentos, también tras reiniciar la app.
- **Guardado automático en la visita.** La investigación de campo no tiene botón de guardar: los cambios se agrupan con un retardo distinto para texto (900 ms) y para toques (250 ms), se envían en un único PATCH sin solaparse y lo pendiente se guarda al salir de la pantalla.
- **Actualizaciones sin tiendas.** La app se distribuye al equipo fuera de Google Play: expo-updates lee un manifiesto propio para el JavaScript y el módulo nativo descarga e instala el APK nuevo cuando cambia la parte nativa.

## Estado y siguientes pasos

- Funcional en modo demo (web, Expo Go) y verificada con TypeScript y exportando los bundles web y Android.
- En esta versión pública no se ha compilado el APK nativo (no hay Android SDK en el entorno de verificación); los módulos Kotlin y Swift se publican tal como funcionaban en la app original.
- El backend no se incluye: para usarla con datos reales hay que implementar las rutas `/api/movil/**` y las tablas correspondientes.
- Las funciones de llamar, grabar, push y soporte remoto solo se pueden probar en un móvil con una build nativa.

## Licencia

MIT. Ver [LICENSE](LICENSE). La fuente Inter se distribuye con su licencia OFL (`assets/fonts/OFL.txt`).

## Autor

Pau Olivé - https://pau-olive.github.io - https://github.com/pau-olive
