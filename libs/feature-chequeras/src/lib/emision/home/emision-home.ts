import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PermisoAlgunoDirective } from '@tesoreria/ui-layout';

interface AccesoEmision {
  label: string;
  path: string;
  descripcion: string;
  permisos: string[];
}

@Component({
  selector: 'app-emision-home',
  standalone: true,
  imports: [RouterModule, PermisoAlgunoDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <section class="p-6">
      <header class="um-page-header">
        <p class="um-eyebrow">Chequeras / Emisión</p>
        <h1 class="um-page-title">Emisión de chequeras</h1>
        <p class="um-page-desc">Emití una chequera individual o retomá un borrador pendiente.</p>
      </header>

      <div class="mt-6 grid gap-4 md:grid-cols-2">
        @for (acceso of accesos; track acceso.path) {
          <a *uiPermisoAlguno="acceso.permisos" class="um-card block" [routerLink]="acceso.path">
            <h2 class="text-lg font-semibold text-um-ink">{{ acceso.label }}</h2>
            <p class="mt-2 text-sm text-um-muted">{{ acceso.descripcion }}</p>
          </a>
        }
      </div>
    </section>
  `,
})
export class EmisionHomeComponent {
  readonly accesos: AccesoEmision[] = [
    {
      label: 'Emisión individual',
      path: '/emision/individual',
      descripcion: 'Buscá la persona, seleccioná la chequera, ajustá cuotas y beca, y emití.',
      permisos: ['chequeras.emision.individual'],
    },
    {
      label: 'Borradores abiertos',
      path: '/emision/borradores',
      descripcion:
        'Retomá cualquier borrador abierto de la unidad académica y sede, o descartá los que ya no se van a usar.',
      permisos: ['chequeras.emision.individual'],
    },
    {
      label: 'Generación masiva',
      path: '/emision/generacion',
      descripcion:
        'Generá un borrador por cada chequera de la facultad y sede, revisalos y emitilos juntos antes del envío.',
      permisos: ['chequeras.generacion.borradores'],
    },
    {
      label: 'Chequeras incompletas',
      path: '/emision/incompletas',
      descripcion:
        'Repará las chequeras con cuotas sin precio: primero borradores, después la emisión.',
      permisos: ['chequeras.incompletas.consultar'],
    },
    {
      label: 'Envío por facultad y sede',
      path: '/emision/envio',
      descripcion:
        'Capturá correos, extendé débitos y enviá las chequeras de un lectivo y una sede.',
      permisos: ['chequeras.envio.consultar'],
    },
    {
      label: 'Control de envíos',
      path: '/emision/bandeja',
      descripcion:
        'Mirá cuántas chequeras se enviaron y cuántas quedan pendientes por unidad académica y sede, con el motivo de las fallidas y omitidas.',
      permisos: ['chequeras.envio.consultar'],
    },
    {
      label: 'Auditoría de envíos',
      path: '/emision/auditoria',
      descripcion: 'Consultá el detalle auditado de los envíos y sus resultados por chequera.',
      permisos: ['chequeras.auditoria.consultar'],
    },
    {
      label: 'Emitir y enviar por lote',
      path: '/emision/procesos',
      descripcion:
        'Elegí varias unidades académicas y sedes: emite los borradores, extiende los débitos y envía las chequeras no enviadas en un solo proceso por alcance.',
      permisos: ['chequeras.proceso.consultar'],
    },
  ];
}
