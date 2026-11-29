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
          label: 'Emitir y enviar por lote',
          path: '/emision/procesos',
          permiso: 'chequeras.proceso.consultar',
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
      ],
    },
    { label: 'Personas', path: '/personas' },
  ];
}
