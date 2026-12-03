# feature-chequeras

Vistas del módulo **Chequeras**. Contiene **Cobranzas** (importación de rendiciones, historial
de importados, generación de archivos, pago manual y baja de chequera), **Chequera**
(eliminación, reemplazo, emitidas, estado, por persona y estado sin persona), **Pendientes**
(alumnos de grado y preuniversitarios sin chequera), **Consultas** (planillas de cuotas,
pagos, deudores, morosidad y chequeras por carrera/curso) y **Emisión** (emisión individual de
chequeras con borradores pendientes, envío, control de envíos, auditoría de envíos y entrega
posterior).

- Rutas: `cobranzaRoutes` (`/cobranzas/**`), `chequeraRoutes` (`/chequera/**` de la app Sede),
  `chequeraAdminRoutes` (`/chequera/**` de la app chequeras), `pendientesRoutes`
  (`/pendientes/**`), `consultaRoutes` (`/consultas/**`) y `emisionRoutes` (`/emision/**`),
  montadas desde `apps/chequeras` y `apps/sede` con `loadChildren`.
- Backend Cobranzas: `/api/tesoreria/core/cobranza/**`, `/chequeraSerie`, `/chequeraCuota`,
  `/chequeraPago`, `/baja` y `/processBaja` en `tesoreria-core`.
- Backend Consultas: `GET /api/tesoreria/core/lectivo/reverse`,
  `GET /api/tesoreria/core/chequeraSerie/resumen/lectivo/{lectivoId}`,
  `GET /api/tesoreria/core/emision/chequera/borradores/resumen/lectivo/{lectivoId}` y
  `POST /api/tesoreria/report/chequeras/planilla/detalle/zip` en `tesoreria-report` (`origen`
  `CHEQUERAS` o `BORRADORES`). Las consultas nuevas suman `/facultad/`, `/geografica/`,
  `/tipochequerasede/lectivo/{lectivoId}/{facultadId}/{geograficaId}/SCheque`,
  `/persona/deudores/detalle/{facultadId}/{lectivoId}/{geograficaId}/{cuotas}/tipo/{tipoChequeraId}`,
  `/consultas/morosidad/mensual|global/...`, `/consultas/chequeras/carrera|bajas-carrera|curso/...`,
  `/consultas/deudores/periodo/{anho}/{mes}/{geograficaId}/{detalle}` y
  `POST /sheet/generatedeuda/{facultadId}/{lectivoId}/{soloDeudores}`; el registro de pagos sale de
  `GET /api/tesoreria/report/chequeras/planilla/pagos/facultad/{facultadId}/tipoChequera/{tipoChequeraId}/lectivo/{lectivoId}/geografica/{geograficaId}`
  y las planillas se descargan con `GET {url}/xlsx` (los deudores, además, se exportan a CSV en el
  cliente).
- Backend Pendientes: `GET /persona/pendientes/grado/{facultadId}/{lectivoId}/{geograficaId}/{curso}`
  y `GET /persona/pendientes/preuniversitario/{facultadId}/{lectivoId}/{geograficaId}`.
- Backend Emisión: borradores, contexto, catálogos de diseño, cuotas, beca y emisión en
  `/api/tesoreria/core/emision/chequera/**`; el envío y el reenvío de correo se piden al core
  (`POST /api/tesoreria/core/envio/chequera/reenvio`, que reactiva la solicitud en el ledger) y
  la auditoría usa `POST /api/tesoreria/core/envio/chequera/auditoria` y
  `/auditoria/reenviar`; la descarga del PDF va a `/api/tesoreria/sender/chequera/**` en
  `tesoreria-sender`.
- Permisos Cobranzas: `chequeras.cobranzas.importar`, `chequeras.cobranzas.generar`,
  `chequeras.cobranzas.pagoManual` y `chequeras.cobranzas.baja`. La home autoriza con
  `permisoAlgunoGuard` (al menos una clave).
- Permisos Chequera: `chequeras.eliminar`/`chequeras.modificar` (eliminación),
  `chequeras.reemplazo.consultar|ejecutar|deshacer`, `chequeras.consultas.emitidas`,
  `chequeras.estado.consultar`, `chequeras.porPersona.consultar` y
  `chequeras.estadoSinPersona.consultar`; la raíz autoriza con `permisoAlgunoGuard`.
- Permisos Pendientes: `chequeras.pendientes.grado` y `chequeras.pendientes.preuniversitario`.
- Permisos Consultas: `chequeras.consultas.detalleCuotas` (chequeras emitidas) y
  `chequeras.consultas.detalleCuotasBorrador` (borradores abiertos); la ruta autoriza con
  `permisoAlgunoGuard` (al menos una clave). Las consultas nuevas usan
  `chequeras.consultas.emitidas`, `registroPagos`, `deudores`, `morosidad`, `porCarrera`,
  `bajasCarrera`, `porCurso` y `deudoresPeriodo`.
- Permisos Emisión: `chequeras.emision.individual` (home, individual y borradores),
  `chequeras.generacion.borradores`, `chequeras.incompletas.consultar`,
  `chequeras.envio.consultar` (envío y control de envíos), `chequeras.auditoria.consultar`
  (auditoría de envíos) y `chequeras.proceso.consultar` («Emitir y enviar por lote»); cada
  ruta lo exige con `permisoGuard`. El reenvío desde la auditoría usa
  `chequeras.envio.ejecutar`.
- Pantallas Cobranzas: `/cobranzas` (home), `/cobranzas/importar[/:canal]`,
  `/cobranzas/importaciones`, `/cobranzas/generar[/:canal]`, `/cobranzas/pago-manual` y
  `/cobranzas/baja`.
- Pantallas Chequera: `/chequera` (home), `/chequera/eliminacion`, `/chequera/reemplazo`,
  `/chequera/emitidas`, `/chequera/estado`, `/chequera/por-persona` y `/chequera/sin-persona`.
  `/chequera/estado` monta `ChequerasComponent` con `data.acciones` y habilita el panel de
  observaciones, recalcular pagado y suspender/reactivar para usuarios con `chequeras.modificar`.
- Pantallas Pendientes: `/pendientes` (home), `/pendientes/grado` y
  `/pendientes/preuniversitario`.
- Pantallas Consultas: `/consultas` (home), `/consultas/detalle-cuotas`,
  `/consultas/registro-pagos`, `/consultas/deudores`, `/consultas/morosidad-mensual`,
  `/consultas/morosidad-global`, `/consultas/grado-carrera`, `/consultas/bajas-carrera`,
  `/consultas/grado-curso`, `/consultas/chequeras-emitidas` y `/consultas/deudores-periodo`.
- Pantallas Emisión: `/emision` (home), `/emision/individual[/:borradorId]`,
  `/emision/borradores` y `/emision/auditoria`.
- **Auditoría de envíos:** `/emision/auditoria` (y `/consultas/auditoria` en la app Sede)
  busca por documento exacto (`<ui-persona-exacta>`) o por apellido y nombre
  (`<ui-buscador-persona`) con lectivo opcional y muestra, por chequera, facultad, tipo de
  chequera, lectivo, estado, destinatarios, último envío y la línea de tiempo con los eventos
  del ledger, los jobs masivos, las confirmaciones del sender y la copia impresa, con el
  detalle de cuotas por evento. El reenvío se confirma mostrando los destinatarios y sólo
  aparece con `chequeras.envio.ejecutar`; su estado se sigue por polling hasta el resultado
  (enviado, fallido u omitido) y se avisa por chequera. La sede efectiva la acota el core.
- **Control de envíos:** `/emision/bandeja` muestra, por unidad académica y sede, cuántas
  chequeras se enviaron y cuántas quedan pendientes (con fallidas y omitidas por motivo) y el
  detalle paginado por chequera. Consume
  `POST /api/tesoreria/core/envio/chequera/bandeja/resumen` y `/items` con el permiso
  `chequeras.envio.consultar`; la sede se acota en el core según el usuario.
- Canales de importación: PagoMisCuentas, PAGAR, Rapipago, Débito Directo, Débito VISA,
  PayPerTIC y Click de Pagos.
- Canales de generación: PagoMisCuentas, Click de Pagos, Débito Directo, Débito VISA, PAGAR
  y PayPerTIC.
- Toda la lectura de archivos, el matching de chequeras y la imputación viven en el backend:
  la lib sólo sube, previsualiza, confirma y descarga.
- **Detalle de cuotas por facultad y sede:** el usuario elige un lectivo, tilda una o varias
  combinaciones facultad/sede y descarga un único ZIP con una planilla horizontal o vertical
  por cada fila. El backend valida la selección y arma el ZIP; el front no genera Excel.
- **Origen de las planillas:** el selector «Origen» alterna entre **chequeras emitidas** y
  **borradores abiertos** (`ABIERTO`, sin filtrar por usuario). Los borradores usan un layout
  propio: estado, importe original e importe a emitir, vencimientos y flags, sin columnas de
  pagos. La opción de borradores sólo aparece con
  `chequeras.consultas.detalleCuotasBorrador`.
