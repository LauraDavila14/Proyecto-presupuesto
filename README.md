# Taller IA · SIAF-RP

Arquetipo para clases demostrativas: muestra cómo se arman las pantallas del SIAF-RP con los componentes del diseño de
Figma y **datos simulados**, sin backend. Trae el login, el escritorio virtual y el **clasificador programático**
(Documentos y registros, la solicitud con su formulario y Consultas y reportes), con usuarios de demostración para
alternar roles y perfiles.

> Es material de clase: corre solo en local y no se mantiene como producto. Nada de lo que se graba sale del navegador.

## Requisitos

- Node.js 24 (ver `.nvmrc`) y npm.

## Cómo correrlo

```bash
npm ci
npm start
```

Abrir <http://127.0.0.1:4200>. Otro puerto: `npm start -- --port 4300`.

## Usuarios de demostración

La contraseña de todos es **`Taller2026*`**. En el login, el panel «Usuarios de demostración» llena el DNI y la
contraseña con un clic.

| Usuario | DNI | Perfil | Qué puede hacer |
| --- | --- | --- | --- |
| Rosa Quispe Huamán | `44444444` | Creador (RR. EE.) | Crea y envía el clasificador programático de Relaciones Exteriores |
| Jorge Salas Vega | `55555555` | Revisor (RR. EE.) | Revisa u observa lo verificado |
| Elena Paredes Campos | `66666666` | Evaluador (DGPP) | Valida u observa lo revisado |
| Mario Cárdenas León | `77777777` | Aprobador (RR. EE.) | Aprueba, observa o rechaza lo validado |
| Ana Torres Díaz | `11111111` | Creador (DGPP) | Crea y envía el clasificador programático desde sus propias bandejas |

El clasificador programático de Relaciones Exteriores recorre Creador → Revisor → Evaluador → Aprobador. Cada uno abre
la solicitud desde la campana o desde **Bandeja → Recibidos**. Si se observa, vuelve al creador y el recorrido empieza
de nuevo. Las solicitudes de Ana (DGPP) tienen bandejas propias: Elaborada al grabar, Verificada al verificar y, en las de creación,
Aprobada enseguida por el Sistema SIAF-RP. Quedan en **Enviados** como verificadas y en **Recibidos** como aprobadas.

Luis (`22222222`, aprobador) y Carla (`33333333`, creador y aprobador), del Ministerio de Economía y Finanzas, no salen en
la lista del login, pero se puede entrar con su DNI.

«Olvidé mi contraseña» también funciona: con el correo de un usuario (por ejemplo `ana.torres@taller.pe`) el código de
verificación es `123456`.

## Recorrido sugerido para la clase

1. **Login** como Rosa. El escritorio virtual muestra la bandeja, los contadores y las notificaciones.
2. **Procesos → Catálogos → Clasificador programático → Documentos y registros**: documentos aprobados y registros del
   clasificador.
3. **Crear documento → Solicitud de clasificador programático**: registrar una cadena, **Grabar** y luego **Verificar y
   enviar**.
4. Entrar como Jorge (revisa), Elena (valida) y Mario (aprueba): cada uno tiene su aviso en la campana.
5. **Consultas y reportes**: elegir parámetros, probar favoritos, filtros y columnas, y **Exportar** a PDF, Excel o CSV.
6. Entrar con el DNI de Carla y cambiar de perfil desde el menú del usuario.
7. **Catálogo de componentes** en `/ui-kit` (enlace «Ver componentes» del login): cada componente con su ficha, sus
   entradas y su ejemplo.

Para empezar de cero: **Reiniciar datos** en el login (o borrar el almacenamiento del sitio).

## Pantallas

| Ruta | Pantalla | Plantilla o componente principal |
| --- | --- | --- |
| `/login` | Inicio de sesión y usuarios de demostración | `siaf-tabs`, `siaf-input`, `siaf-list` |
| `/login/recuperar-contrasena` | Recuperar contraseña con código | — |
| `/panel` | Escritorio virtual | `siaf-desk-card` |
| `/procesos/clasificador-programatico` | Documentos y registros | `siaf-documents-records-page` |
| `/procesos/clasificador-programatico/solicitud` | Solicitud de clasificador programático | `siaf-solicitude-page-layout` |
| `/procesos/clasificador-programatico/consultas` | Consultas y reportes | `siaf-query-report-page` |
| `/ui-kit` | Catálogo de componentes (sin sesión) | — |

## Cómo funcionan los datos simulados

- **`src/app/mock/mock-backend.interceptor.ts`** hace de backend para el inicio de sesión y los perfiles: responde las
  llamadas a `/api/v1` y simula 250 ms de latencia. Si una pantalla llama a una ruta que no simula, lo avisa en la
  consola con `[mock] Endpoint no simulado`.
- **`src/app/core/state/clasificador-solicitudes.service.ts`** guarda las solicitudes del clasificador en el
  `localStorage` del navegador, con las reglas de cada bandeja: lo que envía un usuario lo ve otro al entrar, en el
  mismo navegador. De ahí salen también las notificaciones.
- **`src/app/mock/usuarios-demo.ts`** define los usuarios y sus perfiles. El token es un JWT sin firma: la app solo lee
  su vencimiento.

## Estructura

```text
src/app/
├── core/            API, sesión y permisos, interceptores, estado de las solicitudes y notificaciones
├── features/        login, recuperar contraseña y catálogo /ui-kit
├── layout/          armazón: barra superior, menú lateral, menú de procesos, bandeja y escritorio virtual
├── mock/            backend simulado del acceso y usuarios de demostración
├── modules/
│   └── presupuesto/clasificador-programatico/
│       ├── config/  rutas, columnas y filtros
│       ├── models/  tipos y datos de ejemplo
│       ├── pages/   documents · solicitud · consultas
│       └── utils/   reporte, exportación, filtros y favoritos
└── shared/
    ├── ui/          componentes del diseño de Figma (sin dependencias del dominio)
    ├── components/  componentes compuestos y plantillas de pantalla
    └── utils/       árbol de procesos del menú, migas de pan, fechas…
```

## Cómo sumar un proceso

Tomen como modelo `modules/presupuesto/clasificador-programatico/`:

1. **Modelo y datos** del proceso en `modules/<área>/<proceso>/`; su estado, en `core/state/`. Si llama a una API, sus
   rutas en `RUTAS` de `mock-backend.interceptor.ts`.
2. **Pantallas** con las plantillas: `siaf-documents-records-page` (se arma con una configuración),
   `siaf-solicitude-page-layout` para la solicitud y `siaf-query-report-page` para las consultas.
3. **Rutas** en `modules/<área>/<área>.routes.ts`, cargadas desde `app.routes.ts`.
4. **Menú y migas de pan**: sus hojas en `shared/utils/process-tree.util.ts` (`DEFAULT_PROCESS_TREE`).
5. **Crear documento y notificaciones**: sus opciones en `layout/shell/app-shell.component.ts`
   (`createDocumentOptions`) y sus avisos en `core/realtime/notifications-state.service.ts`.

Antes de escribir markup, busquen el componente en `/ui-kit`: casi todo ya existe.

## Comandos

| Comando | Para qué |
| --- | --- |
| `npm start` | Servidor de desarrollo |
| `npx ng build --configuration=development` | Compilar |
| `npx ng test --watch=false --browsers=ChromeHeadless` | Pruebas unitarias |
| `npm run ui-kit:manifest` | Regenerar las fichas del catálogo tras crear o cambiar un componente |
| `npm run ui-kit:check` | Verificar que el catálogo está al día |
| `npm run icons:check` | Verificar que los íconos existen en Material Icons |
| `npm run tokens:build` | Regenerar los tokens de color desde `src/tokens/` |
