import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ShellMenuItem, UiShellComponent } from '@tesoreria/ui-layout';

@Component({
  standalone: true,
  imports: [UiShellComponent],
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<ui-shell moduleName="Sede" [menuItems]="menuItems" />`,
})
export class AppComponent {
  readonly menuItems: ShellMenuItem[] = [
    { label: 'Dashboard', path: '/' },
    {
      label: 'Chequera',
      path: '/chequera',
      children: [
        {
          label: 'Emisión individual',
          path: '/chequera/emision',
          permiso: 'chequeras.emision.individual',
        },
        {
          label: 'Carga manual de pago',
          path: '/chequera/pago-manual',
          permiso: 'chequeras.cobranzas.pagoManual',
        },
        {
          label: 'Baja de chequera',
          path: '/chequera/baja',
          permiso: 'chequeras.cobranzas.baja',
        },
        {
          label: 'Eliminación de chequera',
          path: '/chequera/eliminacion',
          permiso: 'chequeras.eliminar',
        },
        {
          label: 'Reemplazo de chequera',
          path: '/chequera/reemplazo',
          permiso: 'chequeras.reemplazo.consultar',
        },
        {
          label: 'Estado de chequera',
          path: '/chequera/estado',
          permiso: 'chequeras.estado.consultar',
        },
        {
          label: 'Chequeras por persona',
          path: '/chequera/por-persona',
          permiso: 'chequeras.porPersona.consultar',
        },
        {
          label: 'Habilitación de deudor',
          path: '/chequera/habilitacion',
          permiso: 'chequeras.habilitarDeudor',
        },
        {
          label: 'Estado sin persona',
          path: '/chequera/sin-persona',
          permiso: 'chequeras.estadoSinPersona.consultar',
        },
      ],
    },
    {
      label: 'Pendientes',
      path: '/pendientes',
      children: [
        {
          label: 'Pendientes de Grado',
          path: '/pendientes/grado',
          permiso: 'chequeras.pendientes.grado',
        },
        {
          label: 'Pendientes Preuniversitario',
          path: '/pendientes/preuniversitario',
          permiso: 'chequeras.pendientes.preuniversitario',
        },
      ],
    },
    {
      label: 'Consultas',
      path: '/consultas',
      children: [
        {
          label: 'Chequeras emitidas',
          path: '/consultas/chequeras-emitidas',
          permiso: 'chequeras.consultas.emitidas',
        },
        {
          label: 'Registro de pagos',
          path: '/consultas/registro-pagos',
          permiso: 'chequeras.consultas.registroPagos',
        },
        {
          label: 'Alumnos deudores',
          path: '/consultas/deudores',
          permiso: 'chequeras.consultas.deudores',
        },
        {
          label: 'Morosidad mensual',
          path: '/consultas/morosidad-mensual',
          permiso: 'chequeras.consultas.morosidad',
        },
        {
          label: 'Morosidad global',
          path: '/consultas/morosidad-global',
          permiso: 'chequeras.consultas.morosidad',
        },
        {
          label: 'Chequeras de grado por carrera',
          path: '/consultas/grado-carrera',
          permiso: 'chequeras.consultas.porCarrera',
        },
        {
          label: 'Bajas de chequeras de grado por carrera',
          path: '/consultas/bajas-carrera',
          permiso: 'chequeras.consultas.bajasCarrera',
        },
        {
          label: 'Chequeras de grado por curso',
          path: '/consultas/grado-curso',
          permiso: 'chequeras.consultas.porCurso',
        },
        {
          label: 'Deudores por período',
          path: '/consultas/deudores-periodo',
          permiso: 'chequeras.consultas.deudoresPeriodo',
        },
        {
          label: 'Auditoría de envíos',
          path: '/consultas/auditoria',
          permiso: 'chequeras.auditoria.consultar',
        },
      ],
    },
    {
      label: 'Facturas',
      path: '/facturas',
      soloGrupo: true,
      children: [
        {
          label: 'Facturas de compras',
          path: '/facturas',
          permiso: 'pagos.factura.consultar',
        },
        {
          label: 'Asignación de costos',
          path: '/costos',
          permiso: 'pagos.costos.asignar',
        },
        {
          label: 'Órdenes de pago',
          path: '/ordenes-pago',
          permiso: 'pagos.orden_pago.consultar',
        },
        {
          label: 'Anulación de comprobantes',
          path: '/anulaciones',
          permiso: 'pagos.orden_pago.anular',
        },
        {
          label: 'Consulta de Libro Mayor',
          path: '/mayor',
          permiso: 'contable.mayor.consultar',
        },
        { label: 'Proveedores', path: '/proveedores' },
      ],
    },
    {
      label: 'Mantenimiento',
      path: '/mantenimiento',
      soloGrupo: true,
      children: [
        { label: 'Personas', path: '/personas' },
        { label: 'Agregar usuario', path: '/usuarios', permiso: 'administrador.panel' },
      ],
    },
  ];
}
