import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ShellMenuItem, UiShellComponent } from '@tesoreria/ui-layout';

@Component({
  standalone: true,
  imports: [UiShellComponent],
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<ui-shell moduleName="Chequeras" [menuItems]="menuItems" />`,
})
export class AppComponent {
  title = 'chequeras';

  readonly menuItems: ShellMenuItem[] = [
    { label: 'Dashboard', path: '/' },
    {
      label: 'Cobranzas',
      path: '/cobranzas',
      children: [
        {
          label: 'Importar archivos',
          path: '/cobranzas/importar',
          permiso: 'chequeras.cobranzas.importar',
        },
        {
          label: 'Importaciones',
          path: '/cobranzas/importaciones',
          permiso: 'chequeras.cobranzas.importar',
        },
        {
          label: 'Generar archivos',
          path: '/cobranzas/generar',
          permiso: 'chequeras.cobranzas.generar',
        },
        {
          label: 'Carga manual de pago',
          path: '/cobranzas/pago-manual',
          permiso: 'chequeras.cobranzas.pagoManual',
        },
        {
          label: 'Baja de chequera',
          path: '/cobranzas/baja',
          permiso: 'chequeras.cobranzas.baja',
        },
      ],
    },
    {
      label: 'Emisión',
      path: '/emision',
      children: [
        {
          label: 'Emisión individual',
          path: '/emision/individual',
          permiso: 'chequeras.emision.individual',
        },
        {
          label: 'Borradores abiertos',
          path: '/emision/borradores',
          permiso: 'chequeras.emision.individual',
        },
        {
          label: 'Generación masiva',
          path: '/emision/generacion',
          permiso: 'chequeras.generacion.borradores',
        },
        {
          label: 'Chequeras incompletas',
          path: '/emision/incompletas',
          permiso: 'chequeras.incompletas.consultar',
        },
        {
          label: 'Envío por facultad y sede',
          path: '/emision/envio',
          permiso: 'chequeras.envio.consultar',
        },
        {
          label: 'Control de envíos',
          path: '/emision/bandeja',
          permiso: 'chequeras.envio.consultar',
        },
        {
          label: 'Auditoría de envíos',
          path: '/emision/auditoria',
          permiso: 'chequeras.auditoria.consultar',
        },
        {
          label: 'Emitir y enviar por lote',
          path: '/emision/procesos',
          permiso: 'chequeras.proceso.consultar',
        },
      ],
    },
    {
      label: 'Chequera',
      path: '/chequera',
      children: [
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
          label: 'Chequeras emitidas',
          path: '/chequera/emitidas',
          permiso: 'chequeras.consultas.emitidas',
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
          label: 'Detalle de cuotas por facultad y sede',
          path: '/consultas/detalle-cuotas',
          permiso: 'chequeras.consultas.detalleCuotas',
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
      ],
    },
    { label: 'Personas', path: '/personas' },
  ];
}
