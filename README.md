# UM Tesorería - Frontend Client

![Angular](https://img.shields.io/badge/Angular-22.3.3-DD0031?logo=angular&logoColor=white)
![Nx](https://img.shields.io/badge/Nx-24.1.1-143055?logo=nx&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0.3-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.3.5-06B6D4?logo=tailwindcss&logoColor=white)
![RxJS](https://img.shields.io/badge/RxJS-7.8-B7178C?logo=reactivex&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-5.1.2-6E9F18?logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33?logo=playwright&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24.15%2B-339933?logo=nodedotjs&logoColor=white)
![npm](https://img.shields.io/badge/npm-11.6.2-CB3837?logo=npm&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Multistage-2496ED?logo=docker&logoColor=white)
![Nginx](https://img.shields.io/badge/Nginx-alpine-009639?logo=nginx&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-CI-2088FF?logo=githubactions&logoColor=white)

Sistema de gestión de tesorería construido con Angular 22 y Nx Workspace.

## Estructura del Proyecto

Este es un monorepo que contiene múltiples aplicaciones y librerías compartidas:

### Aplicaciones

- **compras** - Gestión de compras y proveedores (puerto 4201)
- **pagos** - Gestión de facturas, órdenes de pago, anulaciones y costos de proveedores (puerto 4202)
- **chequeras** - Gestión de chequeras, cobranzas, emisión, facturación electrónica, chequeras por persona/estado, pendientes y consultas (puerto 4203); el dashboard y el menú lateral se derivan de `apps/chequeras/src/app/navigation.ts`
- **administrador** - Gestión administrativa (puerto 4204)
- **contable** - Módulo contable (puerto 4205)
- **contratados** - Gestión de contratados (puerto 4206): contratos y cursos asignados, ajustes de canon, planilla mensual, facturación (carga, pendientes y excluidos) y envíos de acreditación Santander
- **guarani** - Gestión de pendientes, matriculados, ubicaciones, beneficios y datos personales de Guaraní (puerto 4207)
- **externo-consulta** - Módulo de consulta para usuarios externos (puerto 4208): consulta del estado de chequeras de alumnos (por documento, apellido o número de chequera) en `/chequeras`
- **sede** - Operación de sede (puerto 4209): dashboard y grupos Chequera (emisión individual, pago manual, baja, eliminación, reemplazo, estado, por persona y estado sin persona), Facturas (facturas de compras, costos, órdenes de pago, libro mayor, anulaciones y proveedores) y Mantenimiento (personas y alta de usuarios)

### Librerías

- `@tesoreria/shared-api` - Servicios API, autenticación, permisos y modelos compartidos (`AuthService` con `whenPerfilListo`, helpers de sede `esSedeBloqueada` y `resolverSedeSeleccionada`, `PermisosService`, `permisoGuard`, `permisoAlgunoGuard`, `confirmarSalida` (guard `canDeactivate` para pantallas con cambios sin guardar), `AccesoDenegadoService`, `SolicitudAccesoService` y `INACTIVIDAD_CONFIG`)
- `@tesoreria/ui-auth` - Componentes de interfaz para autenticación
- `@tesoreria/ui-layout` - Layout compartido: shell con sidebar J2 (`ui-shell`) y submenús colapsables, buscadores (buscador-cuenta-contable, buscador-proveedor, buscador-persona) y el campo de documento exacto `ui-persona-exacta` (resuelve la persona por `personaId` con ENTER o blur), el input de fecha `ui-input-fecha` (siempre `dd/mm/aaaa`, con calendario y valor ISO en el formulario), el render de solo lectura `ui-texto-enriquecido`, el aviso `ui-inactividad`, el modal `ui-solicitar-acceso`, el pipe `umFecha` (fechas `dd/MM/yyyy` con hora opcional), las directivas `*uiPermiso` y `*uiPermisoAlguno`, y la directiva `[uiStickyFooter]` (barra de acciones fija al pie con la clase `.um-sticky-footer`)
- `@tesoreria/ui-rich-text` - Editor de texto enriquecido (WYSIWYG) compartido (`ui-editor-enriquecido`, Quill 2 vía `ngx-quill@31`); vive en su propia lib para mantener Quill en chunks lazy
- `@tesoreria/feature-proveedores` - Módulo compartido de proveedores (reutilizado por compras, administrador, pagos y sede)
- `@tesoreria/feature-gastos` - Módulo compartido de gastos (reutilizado por compras, administrador y pagos)
- `@tesoreria/feature-pedido-compra` - Módulo de pedidos de compra (lista, alta, edición, bandeja de envío, revisión de compras, autorización de presupuesto, consulta y detalle) montado por la app compras en `/pedido`, de los procesos de presupuesto (lista, armado, detalle, bandeja «Presupuestos pedidos» y adjudicación) montados en `/cotizacion`, de la formalización de la Orden de Compra montada en `/formalizacion` y de la recepción y conformidad montada en `/recepcion`
- `@tesoreria/feature-administrador` - Módulo administrativo: dependencias, usuarios, asignaciones de usuario, autorizantes de envío, autoridades de presupuesto y presupuestos mínimos por monto
- `@tesoreria/feature-permisos` - Seguridad del core: `/permisos`, `/roles`, `/catalogo` (inventario de sólo lectura y sincronización con `permisos.yaml`), `/simulador` y `/solicitudes` (app administrador)
- `@tesoreria/feature-guarani` - Módulo Guaraní: rutas (`GUARANI_ROUTES`), pendientes, matriculados (con alcance por facultad y sede), ubicaciones, beneficios, datos personales y su guard de sede principal, montado por la app guarani con `loadChildren`; cada ruta exige `permisoGuard('guarani.*')`
- `@tesoreria/feature-externo-consulta` - Módulo del portal externo: vista `/chequeras` (componente, store, service y utilidades) con detalle de chequera, montada por la app externo-consulta con `loadComponent`; la app sede reutiliza la misma vista y habilita el panel de acciones del operador con `data.acciones`
- `@tesoreria/feature-contratados` - Módulo Contratados, montado por la app contratados con `loadChildren`: **Contratos** (`/contratos`: alta, edición y baja de contratos con valores calculados por el core, períodos, cursos asignados y PDF del contrato), **Ajustes** (`/ajustes`: ajuste porcentual masivo del canon con vista previa y planilla de alta de beneficiarios), **Planilla** (`/planilla`: XLSX de contratados por período), **Facturación** (`/facturas`: búsqueda de la persona por apellido y nombre o documento exacto, ficha con documento y CUIT, selección del contrato con su estado y carga de facturas con selección de períodos, anulación, eliminación y delegación de beneficiario; `/facturas/pendientes`: pendientes por facultad y sede; `/excluidos`: exclusión y desexclusión de facturas pendientes) y **Envíos** (`/envios/santander`: preview de aceptados y rechazos y archivo de acreditación; `/envios`: envíos acreditados por rango de fechas con detalle en PDF y anulación)
- `@tesoreria/feature-sede` - Módulo Sede: dashboard `/` (`sedeRoutes`) con accesos a Chequera, Pendientes, Consultas, Facturas y Personas filtrados por permiso, y las rutas `/pendientes` (grado) y `/consultas` (chequeras emitidas, registro de pagos, deudores, morosidad, chequeras por carrera/curso, deudores por período y auditoría de envíos); el sidebar de la app agrupa **Mantenimiento** (Personas y Agregar usuario) y suma **Consulta de Libro Mayor** al grupo Facturas
- `@tesoreria/feature-contable` - Módulo contable: **Cuentas bancarias** (`CUENTAS_BANCARIAS_ROUTES`, montada por la app contable en `/cuentas-bancarias` con `loadChildren`), **Asiento de ingreso** (`ASIENTO_INGRESO_ROUTES`, `/asientos/ingreso`: consulta del asiento por fecha y tipo de pago, lista de registrados, cuentas faltantes, regeneración unitaria y masivo por rango de fechas con job del core y progreso por polling), **Asiento contable manual** (`ASIENTO_MANUAL_ROUTES`, `/asientos/manual`: alta, consulta por fecha y orden, importación XLS y baja), **Asiento de apertura** (`ASIENTO_APERTURA_ROUTES`, `/asientos/apertura`: cálculo desde un cierre de referencia, inversión Debe/Haber y generación) y **Asientos de cierre** (`ASIENTO_CIERRE_ROUTES`, `/asientos/cierre/resultado` y `/asientos/cierre/activo-pasivo`: cálculo y generación por variante) e incluye **Mayor** (`MAYOR_ROUTES`, `/consultas/mayor` en la app contable y `/mayor` en la app sede: movimientos y saldos por cuenta en un rango de fechas, con favoritos de grupos de cuentas por usuario)
- `@tesoreria/feature-pagos` - Módulo Pagos, montado por la app pagos con `loadChildren`: **Comprobantes de proveedor** (`PAGOS_ROUTES`, `/comprobantes`: consulta de movimientos por proveedor, anulación y reimpresión de facturas y órdenes de pago con los permisos `pagos.comprobantes.consultar`, `pagos.comprobantes.anular` y `pagos.comprobantes.anular_op`), **Facturas de compras** (`FACTURAS_ROUTES`, `/facturas`: alta, consulta por clave con bloqueo de duplicados, edición de artículos, asiento generado e impresión), **Órdenes de pago** (`ORDENES_PAGO_ROUTES`, `/ordenes-pago`: facturas pendientes, valores entregados, correos y titular del proveedor, preview del asiento e impresión), **Órdenes de pago directas** (`ORDENES_PAGO_DIRECTAS_ROUTES`, `/ordenes-pago-directas`: beneficiario libre, gastos contra cuentas contables, titular de los valores e impresión), **Traza contable** (`TRAZA_CONTABLE_ROUTES`, `/traza-contable`: análisis dry-run y reconstrucción idempotente), **Asignación de costos** (`COSTOS_ROUTES`, `/costos`: artículos de facturas repartidos entre una o varias ubicaciones, asignaciones registradas con su asiento, depuración, recálculo y eliminación), **Valores de OP** (`VALORES_ROUTES`, `/valores`: consulta, alta con preview del asiento, anulación con fecha de contra-asiento y eliminación) y **Anulaciones** (`ANULACIONES_ROUTES`, `/anulaciones`: comprobantes y órdenes de pago con confirmación y motivos del core); las altas no ofrecen valores de categoría Cheque
- `@tesoreria/feature-chequeras` - Módulo Chequeras: rutas del subconjunto de la app Sede (`chequeraRoutes`, montadas en `/chequera`: emisión individual, pago manual, baja, estado, chequeras por persona, habilitación de deudor, estado sin persona, eliminación/desasignación y reemplazo con deshacer) y de la operación **Chequera** de la app chequeras (`chequeraAdminRoutes`, `/chequera`: eliminación, reemplazo, chequeras emitidas, estado, por persona, habilitación de deudor y estado sin persona), de **Cobranzas** (`cobranzaRoutes`, montadas por la app chequeras en `/cobranzas`: importación de rendiciones, historial de importaciones, generación de archivos con tabla de inconsistencias (severidad, causa y filtro) y acciones de recálculo de código de barras y edición de cuota, pago manual y baja de chequera), de **Pendientes** (`pendientesRoutes`, `/pendientes`: alumnos de grado sin chequera, filtrados por facultad, lectivo, sede y curso), de **Consultas** (`consultaRoutes`, `/consultas`: planillas de cuotas por facultad y sede para un lectivo, de chequeras emitidas o de borradores abiertos, registro de pagos, alumnos deudores, morosidad mensual y global, chequeras de grado por carrera y por curso, bajas por carrera, deudores por período y el consolidado de emisión por año, mes y plazo de cobro, con descarga XLSX y exportación CSV de deudores) y de **Emisión** (`emisionRoutes`, `/emision`: wizard de emisión individual de chequeras con persistencia de los mails de contacto en el domicilio de la persona, tabla y total acotados a la alternativa de pago elegida, confirmación explícita de esa alternativa antes de emitir y, para quien el core habilita con `permisos.puedeEditarImportes`, edición de las cuotas manuales bloqueadas con confirmación en un modal propio, **Aplicar P.A.** con previsualización del core que, cuando la cuota no tiene referencia en su tipo de chequera, permite elegir el tipo de chequera de referencia de la misma facultad y sede (sólo para quien el core habilita con `puedeElegirReferencia`), **Borradores abiertos** de cualquier usuario filtrados por lectivo y por unidad académica con sede, paginados y con el creador, **Generación masiva** de borradores por facultad y sede con revisión e impresión previa y emisión en bloque desde el job del core, impresión de borradores como PDF, reparación de **Chequeras incompletas** en dos etapas —borradores y emisión— como job del core, **Envío por facultad y sede** con captura de correos, extensión de débitos, generación previa desde los borradores abiertos y mailing masivo como job, **Control de envíos** (`/emision/bandeja`: resumen por unidad académica y sede con enviadas, pendientes, sin correo, fallidas y omitidas, y detalle paginado por chequera) y **Emitir y enviar por lote** (`/emision/procesos`: proceso encadenado por unidad académica y sede que emite los borradores abiertos, extiende los débitos y envía las chequeras no enviadas, con seguimiento por polling del proceso y acciones de cancelar y reanudar); la **Auditoría de envíos** (`/emision/auditoria`, reutilizada por sede en `/consultas/auditoria`) busca por documento y muestra por chequera el estado, los destinatarios y la línea de tiempo de envíos, jobs, confirmaciones del sender e impresiones, con reenvío explícito para quien tiene `chequeras.envio.ejecutar`; tanto el envío como el reenvío de correo se piden al core (ledger de envío) y el PDF se descarga del sender), de **Facturación Electrónica** (`facturacionElectronicaRoutes`, `/facturacion-electronica`: gestión de datos fiscales/delegación por chequera —CUIT, razón social, domicilio, e-mail validado y condición IVA— y visualización de recibos emitidos y pagos con estado y detalle de envío, panel global **Estado de envío de facturas**, reenvío de recibos y descarga de PDF, **Facturación Automática** con resumen de la cola de emisión electrónica, trabajos paginados por estado, acciones de procesar, reintentar y reconciliar y backfill controlado por rango de fechas, y detalle de recibos emitidos con descarga de la planilla XLSX por rango de fechas, cada acceso protegido por permiso)

La aplicación `guarani` también permite asociar tipos de chequera a propuestas, listar los alumnos matriculados con su arancel sugerido y sus materias, consultar el número de chequera y consultar o capturar datos personales de alumnos buscándolos por apellido y nombre o por número de documento.

## Requisitos

- Node.js >= 24.15
- npm 11.6.2

## Instalación

```bash
npm ci
```

## Desarrollo

### Ejecutar todas las aplicaciones

```bash
npm run serve:all
```

### Ejecutar aplicación específica

```bash
nx serve compras
nx serve pagos
nx serve chequeras
nx serve administrador
nx serve contable
nx serve contratados
nx serve guarani
nx serve externo-consulta
nx serve sede
```

### Construir

```bash
nx build
```

### Testing

```bash
nx test
```

La CI y el Dockerfile usan Node 24, donde el `localStorage` nativo no está activo. Con Node 25 o superior, el `localStorage` nativo de Node tapa al de jsdom y fallan los tests que construyen `AuthService`; en ese caso corré:

```bash
NODE_OPTIONS=--no-webstorage nx test externo-consulta
```

### Probar externo-consulta localmente

`environment.development.ts` usa `BACKEND_URL_PLACEHOLDER/core/auth` como ruta relativa: `nx serve` necesita un proxy que la reenvíe al gateway. El script de preview de Conductor (`externo-consulta`) levanta Consul, el gateway y el core en Docker (Colima) y ejecuta `nx serve externo-consulta --proxy-config .conductor/proxy.json`, que mapea `/BACKEND_URL_PLACEHOLDER` → `http://127.0.0.1:8301/api/tesoreria`. Para usar la vista `/chequeras`:

El script de preview no levanta `report`: hay que iniciarlo por separado para descargar el PDF. La versión nueva de `report` requiere además que el core exponga `GET chequera/estado/{facultadId}/{tipoChequeraId}/{chequeraSerieId}/{alternativaId}`, el mismo endpoint que alimenta la lista de cuotas del detalle de chequera.

1. Tener el gateway en el puerto 8301 —incluido el servicio `report`, que sirve el "Estado (PDF)" vía `GET report/chequeras/estado/facultad/{facultadId}/tipoChequera/{tipoChequeraId}/chequeraSerie/{chequeraSerieId}/alternativa/{alternativaId}` e incluye los débitos automáticos de todos los tipos— y un core que incluya `GET chequeraSerie/usuario/{userId}/lectivo/{lectivoId}/asignaciones`, `GET usuarioChequeraGeografica/user/{userId}`, `GET usuarioChequeraClaseChequera/user/{userId}` y el alias `api/tesoreria/core/documento`.
2. Usar un usuario que tenga filas en las tres tablas de asignaciones: `usuario_chequera_facultad`, `usuario_chequera_geografica` y `usuario_chequera_clase_chequera`. Sin asignaciones en alguna dimensión, la vista muestra "Su usuario no tiene facultades/sedes/clases de chequera asignadas para consultar chequeras" (la primera dimensión faltante, con prioridad facultad > sede > clase).
3. Para probar los endpoints con curl, obtener un token:

```bash
TOKEN=$(curl -s -X POST http://localhost:8301/api/tesoreria/core/auth/login \
  -H 'Content-Type: application/json' -d '{"login":"<usuario>","password":"<clave>"}' | jq -r .token)
BASE=http://localhost:8301/api/tesoreria/core
curl -s -H "Authorization: Bearer $TOKEN" $BASE/usuarioChequeraFacultad/user/<userId>
curl -s -H "Authorization: Bearer $TOKEN" $BASE/usuarioChequeraGeografica/user/<userId>
curl -s -H "Authorization: Bearer $TOKEN" $BASE/usuarioChequeraClaseChequera/user/<userId>
curl -s -H "Authorization: Bearer $TOKEN" "$BASE/chequeraSerie/usuario/<userId>/lectivo/<lectivoId>/asignaciones?personaId=<dni>&documentoId=<id>&page=0&size=100"
curl -s -H "Authorization: Bearer $TOKEN" $BASE/chequera/estado/<facultadId>/<tipoChequeraId>/<chequeraSerieId>/<alternativaId>
curl -s -H "Authorization: Bearer $TOKEN" $BASE/chequeraCuota/deuda/<facultadId>/<tipoChequeraId>/<chequeraSerieId>
```

El filtro por las asignaciones (facultad, sede geográfica y clase de chequera) lo aplica el core con el `userId` que manda el frontend, pero hoy nadie verifica que ese `userId` sea el de la sesión. El frontend suma una red de seguridad local: el store descarta de la vista las chequeras cuya facultad o sede no estén entre los catálogos cargados con el usuario de la sesión (la clase no puede validarse en el cliente). Aun así no es control de acceso: la vista no debe exponerse a usuarios externos reales hasta que el gateway vincule el `userId` a la sesión.

## Arquitectura

```mermaid
    flowchart TB
    subgraph Apps["Aplicaciones"]
        C["Compras<br/>:4201"]
        P["Pagos<br/>:4202"]
        Q["Chequeras<br/>:4203"]
        A["Administrador<br/>:4204"]
        CT["Contable<br/>:4205"]
        CR["Contratados<br/>:4206"]
        G["Guaraní<br/>:4207"]
        EC["Externo Consulta<br/>:4208"]
        SD["Sede<br/>:4209"]
    end

    subgraph Modules["Módulos de aplicación"]
        FP["Pagos: facturas pendientes"]
    end

    subgraph Libs["Librerías compartidas"]
        API["shared-api<br/>AuthService, guards e interceptores<br/>PermisosService, permisoGuard<br/>y permisoAlgunoGuard<br/>Tokens API_URL, HABERES_API_URL<br/>y EXTERNO_*"]
        AUTH["ui-auth<br/>Login y modal de cambio de clave<br/>(forzado con clave provisoria)"]
        LAYOUT["ui-layout<br/>Shell J2, buscadores y *uiPermiso"]
        FPROV["feature-proveedores"]
        FGAST["feature-gastos"]
        FPED["feature-pedido-compra<br/>Lista, alta, edición, bandeja, revisión,<br/>presupuesto, consulta y detalle de pedido<br/>Presupuestos (armado, detalle y pedidos),<br/>adjudicación, formalización y recepción"]
        FADM["feature-administrador<br/>Dependencias, usuarios, asignaciones,<br/>autorizantes, autoridades de presupuesto<br/>y presupuestos mínimos"]
        FPERM["feature-permisos<br/>Permisos, roles, catálogo y simulador"]
        FGUAR["feature-guarani<br/>GUARANI_ROUTES y vistas"]
        FEXT["feature-externo-consulta<br/>Vista chequeras del portal externo"]
        FCHQ["feature-chequeras<br/>facturacionElectronicaRoutes, cobranzaRoutes, consultaRoutes,<br/>emisionRoutes, chequeraRoutes, chequeraAdminRoutes<br/>y pendientesRoutes<br/>Facturación Electrónica, Cobranzas, Consultas,<br/>Emisión/Envío, Chequera, Pendientes y Consultas de sede"]
        FCONTRAT["feature-contratados<br/>CONTRATADOS_ROUTES<br/>Contratos, Ajustes, Planilla,<br/>Facturación y Envíos Santander"]
        FSEDE["feature-sede<br/>sedeRoutes<br/>Dashboard, Pendientes y Consultas de la app Sede"]
        FCONT["feature-contable<br/>CUENTAS_BANCARIAS_ROUTES, ASIENTO_INGRESO_ROUTES,<br/>ASIENTO_MANUAL_ROUTES, ASIENTO_APERTURA_ROUTES,<br/>ASIENTO_CIERRE_ROUTES y MAYOR_ROUTES<br/>Cuentas bancarias, Asiento de ingreso, Manual,<br/>Apertura, Cierres y Mayor"]
        FPAY["feature-pagos<br/>PAGOS_ROUTES, FACTURAS_ROUTES, ORDENES_PAGO_ROUTES,<br/>ORDENES_PAGO_DIRECTAS_ROUTES, TRAZA_CONTABLE_ROUTES,<br/>COSTOS_ROUTES, VALORES_ROUTES y ANULACIONES_ROUTES<br/>Comprobantes, Facturas, Órdenes de pago, Traza,<br/>Costos, Valores y Anulaciones"]
    end

    C --> API
    C --> AUTH
    C --> LAYOUT
    C --> FPROV
    C --> FGAST
    C --> FPED
    FPED --> API

    P --> API
    P --> AUTH
    P --> LAYOUT
    P --> FPROV
    P --> FGAST
    P --> FP
    P --> FPAY

    Q --> API
    Q --> AUTH
    Q --> LAYOUT
    Q --> FCHQ

    A --> API
    A --> AUTH
    A --> LAYOUT
    A --> FPROV
    A --> FGAST
    A --> FADM
    A --> FPERM
    FADM --> API
    FADM --> LAYOUT
    FPERM --> API
    FPERM --> LAYOUT

    CT --> API
    CT --> AUTH
    CT --> LAYOUT
    CT --> FCONT

    CR --> API
    CR --> AUTH
    CR --> LAYOUT
    CR --> FCONTRAT
    FCONTRAT --> API
    FCONTRAT --> LAYOUT

    G --> API
    G --> AUTH
    G --> LAYOUT
    G --> FGUAR
    FGUAR --> API
    FGUAR --> LAYOUT

    EC --> API
    EC --> AUTH
    EC --> LAYOUT
    EC --> FEXT
    FEXT --> API
    FEXT --> LAYOUT

    SD --> API
    SD --> AUTH
    SD --> LAYOUT
    SD --> FSEDE
    SD --> FCHQ
    SD --> FPAY
    SD --> FCONT
    SD --> FADM
    FSEDE --> API
    FSEDE --> LAYOUT
    FSEDE --> FCHQ
    FCHQ --> API
    FCHQ --> LAYOUT
    FCONT --> API
    FCONT --> LAYOUT
    FPAY --> API
    FPAY --> LAYOUT

    LAYOUT --> AUTH
    API --> AUTH
```

El detalle de los diagramas por módulo y los flujos de autenticación está en
[`docs/architecture.md`](docs/architecture.md).

## Sistema de Diseño (J2)

Todas las aplicaciones comparten el tema visual **J2** (dirección J2), definido en
`libs/ui-layout/src/styles/tokens.css` e importado por cada `apps/<app>/src/styles.css`:

- **Tokens**: paleta `um-*` (p. ej. `bg-um-sidebar`, `text-um-ink`, `border-um-border`), tipografía, espaciados y radios. Es la única fuente de colores: no agregar hex sueltos en templates.
- **Shell**: `<ui-shell moduleName="..." [menuItems]="...">` (`@tesoreria/ui-layout`) aporta sidebar oscuro, badge de entorno con color por ambiente, usuario, logout y layout responsive. Las apps solo definen marca y menú.
- **Permisos**: los ítems del menú con `permiso` y las acciones con `*uiPermiso="'modulo.accion'"` sólo se muestran si el bundle efectivo del usuario (`PermisosService`, convención `modulo.accion`) incluye la clave; sin backend o ante error el bundle queda vacío (fail-closed). Las rutas se protegen con `permisoGuard('<clave>')` o, en vistas compartidas por varios roles, con `permisoAlgunoGuard(['<clave>', ...])` (autoriza con al menos una). Un **401** cierra la sesión y vuelve al login con `motivo=sesion-expirada`; un **403** no cierra la sesión: el shell muestra un aviso descartable, las guards llevan a `sin-acceso` y desde ahí se puede **solicitar acceso** a un administrador.
- **Utilidades de componentes**: clases en `@layer components` para patrones repetidos: `.um-page-header`, `.um-eyebrow`, `.um-page-title`, `.um-label`, `.um-input` (`.um-input-invalid`), `.um-btn-primary`, `.um-btn-secondary`, `.um-link-btn`, `.um-alert` (+ `-error/-warn/-success`), `.um-card`, `.um-badge`, `.um-table`, `.um-sticky-footer`.
- **Referencia viva**: la vista `libs/feature-externo-consulta/src/lib/chequeras` es el piloto del diseño; usarla como modelo para nuevas pantallas.

## Tecnologías

| Tecnología   | Versión                       |
| ------------ | ----------------------------- |
| Angular      | 22.3.3                        |
| Nx           | 24.1.1                        |
| Tailwind CSS | 4.3.5                         |
| TypeScript   | 6.0.3                         |
| Vitest       | 5.1.2                         |
| Docker       | node:24-alpine + nginx:alpine |

## Despliegue con Docker

`docker/app.Dockerfile` es un **único Dockerfile multistage** para las nueve aplicaciones: una etapa `node:24-alpine` que corre `npm ci` y `npx nx build <app> --configuration=production`, y una etapa `nginx:alpine` que sirve ese resultado con SSL/TLS auto-firmado y proxy inverso de `/api/` hacia `tesoreria-gateway-service:8301`. La aplicación se selecciona con el build argument `APP`.

La imagen depende exclusivamente del código fuente: el `dist/apps/` del disco es irrelevante. El Dockerfile anterior era sólo runtime (`COPY dist/apps/<app>/browser`) y, si el `nx build` no se volvía a correr, la imagen reconstruida seguía sirviendo el bundle anterior sin ningún aviso.

### Reconstruir la imagen de una aplicación

```bash
# Recomendado: usa el compose del stack (mismo nombre de imagen y red) y siempre recompila
npm run docker:app -- compras

# Equivalente manual (LOCAL_RESOURCE apunta a la raíz que contiene workspaces/)
docker compose up -d --build tesoreria-compras-client

# Sin Compose, imagen suelta
docker build -f docker/app.Dockerfile --build-arg APP=compras -t um-tesoreria-compras-client .
```

`--build` no es opcional con Compose: `docker compose up -d` a secas reutiliza la imagen existente y no comprueba si el código cambió. El script `npm run docker:app` ya lo incluye.

El `.dockerignore` es obligatorio para que esto sea rápido: sin él Docker enviaría ~1 GB de `node_modules`, `dist`, `.angular` y `.nx` como contexto, y el `COPY . .` de la etapa de compilación pisaría el `node_modules` instalado con binarios de otra plataforma.

### Características Docker

- **Multistage**: la compilación ocurre dentro de la imagen, en `node:24-alpine`
- **SSL/TLS**: Certificados auto-firmados generados al construir la imagen
- **Proxy Inverso**: Rutas `/api/` se redirigen al gateway de tesorería
- **Timeouts de proxy**: `/api/` usa `proxy_connect_timeout 15s` y `proxy_send_timeout`/`proxy_read_timeout` de `300s` para que las operaciones contables largas (la regeneración del asiento de ingreso tarda ~1 min) no terminen en un `504` con el timeout por defecto de 60 s
- **Redirect**: HTTP (80) redirige automáticamente a HTTPS (443)

Aplicaciones disponibles (todas vía `--build-arg APP=<nombre>`):

- `compras` - Gestión de compras
- `pagos` - Gestión de facturas, órdenes de pago, anulaciones y costos de proveedores
- `chequeras` - Gestión de chequeras
- `administrador` - Gestión administrativa
- `contable` - Módulo contable
- `contratados` - Gestión de contratados
- `guarani` - Gestión de Guaraní
- `externo-consulta` - Consulta externa
- `sede` - Operación de sede

## Versionado

Este proyecto sigue [Semantic Versioning](https://semver.org/).

Versión actual: **0.80.0**

## Licencia

Privado - UM Tesorería
