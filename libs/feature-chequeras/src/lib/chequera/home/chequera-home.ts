import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PermisoAlgunoDirective } from '@tesoreria/ui-layout';

interface AccesoChequera {
  label: string;
  path: string;
  descripcion: string;
  permisos: string[];
}

/**
 * Landing del grupo Chequera para la app Sede. Sólo muestra las operaciones que
 * forman parte del menú legacy de prjSede; las demás secciones de Chequeras
 * siguen en la app `chequeras`.
 */
@Component({
  selector: 'app-chequera-home',
  standalone: true,
  imports: [RouterModule, PermisoAlgunoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="p-6">
      <header class="um-page-header">
        <p class="um-eyebrow">Sede / Chequera</p>
        <h1 class="um-page-title">Chequera</h1>
        <p class="um-page-desc">Operaciones de emisión, cobro, consulta y baja de chequeras.</p>
      </header>

      <div class="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        @for (acceso of accesos; track acceso.path) {
          <a
            *uiPermisoAlguno="acceso.permisos"
            [routerLink]="acceso.path"
            class="um-card block transition hover:bg-um-surface"
          >
            <h2 class="text-lg font-semibold text-um-ink">{{ acceso.label }}</h2>
            <p class="mt-1 text-sm text-um-muted">{{ acceso.descripcion }}</p>
            <span class="mt-4 inline-block text-sm font-semibold text-um-primary">Ingresar →</span>
          </a>
        }
      </div>
    </section>
  `,
})
export class ChequeraHomeComponent {
  readonly accesos: AccesoChequera[] = [
    {
      label: 'Emisión individual',
      path: '/chequera/emision',
      descripcion: 'Emisión y borrador de una chequera.',
      permisos: ['chequeras.emision.individual'],
    },
    {
      label: 'Carga manual de pago',
      path: '/chequera/pago-manual',
      descripcion: 'Registro manual de pagos de una cuota.',
      permisos: ['chequeras.cobranzas.pagoManual'],
    },
    {
      label: 'Baja de chequera',
      path: '/chequera/baja',
      descripcion: 'Baja de una chequera y anulación de la baja.',
      permisos: ['chequeras.cobranzas.baja'],
    },
    {
      label: 'Estado de chequera',
      path: '/chequera/estado',
      descripcion: 'Consulta el estado, las cuotas, la deuda y el PDF de una chequera.',
      permisos: ['chequeras.estado.consultar'],
    },
    {
      label: 'Chequeras por persona',
      path: '/chequera/por-persona',
      descripcion: 'Consulta todas las chequeras de una persona.',
      permisos: ['chequeras.porPersona.consultar'],
    },
    {
      label: 'Habilitación de deudor',
      path: '/chequera/habilitacion',
      descripcion: 'Habilitar a un alumno con deuda a rendir hasta una fecha tope.',
      permisos: ['chequeras.habilitarDeudor'],
    },
    {
      label: 'Estado sin persona',
      path: '/chequera/sin-persona',
      descripcion: 'Estado en PDF de una chequera sin titular.',
      permisos: ['chequeras.estadoSinPersona.consultar'],
    },
    {
      label: 'Eliminación de chequera',
      path: '/chequera/eliminacion',
      descripcion: 'Desasignar la persona o eliminar una chequera sin pagos.',
      permisos: ['chequeras.eliminar', 'chequeras.modificar'],
    },
    {
      label: 'Reemplazo de chequera',
      path: '/chequera/reemplazo',
      descripcion: 'Reemplazar una chequera por otra de la misma persona o deshacer el reemplazo.',
      permisos: [
        'chequeras.reemplazo.consultar',
        'chequeras.reemplazo.ejecutar',
        'chequeras.reemplazo.deshacer',
      ],
    },
  ];
}
