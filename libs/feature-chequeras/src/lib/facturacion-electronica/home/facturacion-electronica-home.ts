import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PermisoAlgunoDirective } from '@tesoreria/ui-layout';

interface AccesoFacturacion {
  label: string;
  path: string;
  descripcion: string;
  permisos: string[];
}

@Component({
  selector: 'app-facturacion-electronica-home',
  standalone: true,
  imports: [RouterModule, PermisoAlgunoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="p-6">
      <header class="um-page-header">
        <p class="um-eyebrow">Chequeras / Facturación Electrónica</p>
        <h1 class="um-page-title">Facturación Electrónica</h1>
        <p class="um-page-desc">
          Gestioná los datos fiscales y el reenvío de recibos, o descargá la planilla de recibos
          emitidos por rango de fechas.
        </p>
      </header>

      <div class="mt-6 grid gap-4 md:grid-cols-3">
        @for (acceso of accesos; track acceso.path) {
          <a
            *uiPermisoAlguno="acceso.permisos"
            class="um-card block transition hover:bg-um-surface"
            [routerLink]="acceso.path"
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
export class FacturacionElectronicaHomeComponent {
  readonly accesos: AccesoFacturacion[] = [
    {
      label: 'Gestión Facturación Electrónica',
      path: '/facturacion-electronica/gestion',
      descripcion:
        'Buscá una chequera, administrá su delegación fiscal y reenviá o visualizá sus recibos.',
      permisos: ['chequeras.facturacionElectronica.consultar'],
    },
    {
      label: 'Facturación Automática',
      path: '/facturacion-electronica/automatica',
      descripcion:
        'Consultá el estado de la emisión automática, los pendientes y reintentá o reconciliá trabajos.',
      permisos: ['chequeras.facturacionElectronica.consultar'],
    },
    {
      label: 'Detalle Recibos Emitidos',
      path: '/facturacion-electronica/recibos-emitidos',
      descripcion:
        'Descargá la planilla de recibos emitidos (libro IVA) para un rango de fechas.',
      permisos: ['chequeras.facturacionElectronica.recibosEmitidos'],
    },
  ];
}
