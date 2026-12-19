import { Route } from '@angular/router';
import { confirmarSalida } from '@tesoreria/shared-api';

/** Cuentas bancarias (`bancaria` del core): lista, alta, edición y baja. */
export const CUENTAS_BANCARIAS_ROUTES: Route[] = [
  {
    path: '',
    loadComponent: () =>
      import('./cuentas-bancarias/cuentas-bancarias').then((m) => m.CuentasBancariasComponent),
  },
];

/** Asiento de ingreso: consulta, regeneración unitaria y masivo por rango de fechas. */
export const ASIENTO_INGRESO_ROUTES: Route[] = [
  {
    path: '',
    loadComponent: () =>
      import('./asiento-ingreso/asiento-ingreso').then((m) => m.AsientoIngresoComponent),
  },
];

/** Asiento contable manual: alta, consulta, importación XLS y baja. */
export const ASIENTO_MANUAL_ROUTES: Route[] = [
  {
    path: '',
    loadComponent: () =>
      import('./asiento-manual/asiento-manual').then((m) => m.AsientoManualComponent),
  },
];

/** Asiento de apertura: cálculo desde el cierre anterior y generación. */
export const ASIENTO_APERTURA_ROUTES: Route[] = [
  {
    path: '',
    loadComponent: () =>
      import('./asiento-apertura/asiento-apertura').then((m) => m.AsientoAperturaComponent),
  },
];

/** Mayor: movimientos y saldos por cuenta en un rango de fechas. */
export const MAYOR_ROUTES: Route[] = [
  {
    path: '',
    loadComponent: () => import('./mayor/mayor').then((m) => m.MayorComponent),
  },
];

/** Diferencia: asientos de un rango cuyo debe no es igual al haber. */
export const DIFERENCIA_ROUTES: Route[] = [
  {
    path: '',
    loadComponent: () =>
      import('./movimiento-consulta/diferencia/diferencia').then((m) => m.DiferenciaComponent),
  },
];

/** Movimientos contables: las líneas de un rango con comprobante, proveedor y CUIT. */
export const MOVIMIENTOS_ROUTES: Route[] = [
  {
    path: '',
    loadComponent: () =>
      import('./movimiento-consulta/movimientos/movimientos').then((m) => m.MovimientosComponent),
  },
];

/** Consulta de un asiento: `/consultas/asiento` busca; `/consultas/asiento/{yyyy-MM-dd}/{orden}` lo abre. */
export const ASIENTO_ROUTES: Route[] = [
  {
    path: ':fecha/:orden',
    loadComponent: () =>
      import('./movimiento-consulta/asiento/asiento').then((m) => m.AsientoComponent),
  },
  {
    path: '',
    loadComponent: () =>
      import('./movimiento-consulta/asiento/asiento').then((m) => m.AsientoComponent),
  },
];

/** Asientos de cierre: resultado y activo-pasivo (la variante llega por `data.modo`). */
export const ASIENTO_CIERRE_ROUTES: Route[] = [
  {
    path: 'resultado',
    data: { modo: 'resultado' },
    loadComponent: () =>
      import('./asiento-cierre/asiento-cierre').then((m) => m.AsientoCierreComponent),
  },
  {
    path: 'activo-pasivo',
    data: { modo: 'activo-pasivo' },
    loadComponent: () =>
      import('./asiento-cierre/asiento-cierre').then((m) => m.AsientoCierreComponent),
  },
  {
    path: '',
    redirectTo: 'resultado',
    pathMatch: 'full',
  },
];

/** Coeficiente de inflación: ficha por mes y año. */
export const COEFICIENTE_INFLACION_ROUTES: Route[] = [
  {
    path: '',
    loadComponent: () =>
      import('./coeficiente-inflacion/coeficiente-inflacion').then(
        (m) => m.CoeficienteInflacionComponent,
      ),
  },
];

/** Asignación de cuentas contables a los productos de cada tipo de chequera (sólo Central). */
export const ASIGNACION_CUENTAS_ROUTES: Route[] = [
  {
    path: '',
    loadComponent: () =>
      import('./ingresos/asignacion-cuentas/asignacion-cuentas').then(
        (m) => m.AsignacionCuentasComponent,
      ),
    canDeactivate: [confirmarSalida('Hay una cuenta elegida sin guardar. ¿Salir igual?')],
  },
];
