import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PermisoAlgunoDirective } from '@tesoreria/ui-layout';

interface AccesoConsulta {
  label: string;
  path: string;
  descripcion: string;
  permisos: string[];
}

@Component({
  selector: 'app-consultas-home',
  standalone: true,
  imports: [RouterModule, PermisoAlgunoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="p-6">
      <header class="um-page-header">
        <p class="um-eyebrow">Chequeras / Consultas</p>
        <h1 class="um-page-title">Consultas</h1>
        <p class="um-page-desc">Planillas y reportes de chequeras por lectivo y sede.</p>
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
          </a>
        }
      </div>
    </section>
  `,
})
export class ConsultasHomeComponent {
  readonly accesos: AccesoConsulta[] = [
    {
      label: 'Detalle de cuotas por facultad y sede',
      path: '/consultas/detalle-cuotas',
      descripcion:
        'Planillas horizontal o vertical de las facultades y sedes de un lectivo, de chequeras emitidas o de borradores abiertos.',
      permisos: [
        'chequeras.consultas.detalleCuotas',
        'chequeras.consultas.detalleCuotasBorrador',
      ],
    },
    {
      label: 'Registro de pagos',
      path: '/consultas/registro-pagos',
      descripcion: 'Planilla de pagos registrados por facultad, lectivo, tipo de chequera y sede.',
      permisos: ['chequeras.consultas.registroPagos'],
    },
    {
      label: 'Alumnos deudores',
      path: '/consultas/deudores',
      descripcion: 'Alumnos con cuotas vencidas de chequera y el importe adeudado al día de hoy.',
      permisos: ['chequeras.consultas.deudores'],
    },
    {
      label: 'Morosidad mensual',
      path: '/consultas/morosidad-mensual',
      descripcion: 'Cuotas impagas de un período con más de N días de mora.',
      permisos: ['chequeras.consultas.morosidad'],
    },
    {
      label: 'Morosidad global',
      path: '/consultas/morosidad-global',
      descripcion: 'Cuotas impagas con más de N días de mora, sin filtrar por período.',
      permisos: ['chequeras.consultas.morosidad'],
    },
    {
      label: 'Chequeras de grado por carrera',
      path: '/consultas/grado-carrera',
      descripcion: 'Chequeras de grado de un lectivo y sede con plan, carrera y curso.',
      permisos: ['chequeras.consultas.porCarrera'],
    },
    {
      label: 'Bajas de chequeras de grado por carrera',
      path: '/consultas/bajas-carrera',
      descripcion: 'Chequeras dadas de baja en un lectivo y sede, con fecha y observaciones.',
      permisos: ['chequeras.consultas.bajasCarrera'],
    },
    {
      label: 'Chequeras de grado por curso',
      path: '/consultas/grado-curso',
      descripcion: 'Chequeras de grado de un lectivo agrupadas por curso y carrera.',
      permisos: ['chequeras.consultas.porCurso'],
    },
    {
      label: 'Deudores por período',
      path: '/consultas/deudores-periodo',
      descripcion: 'Alumnos con cuotas impagas de un mes y año, para una sede.',
      permisos: ['chequeras.consultas.deudoresPeriodo'],
    },
    {
      label: 'Consolidado de Emisión de Chequeras',
      path: '/consultas/consolidado-emision',
      descripcion:
        'Emitidas y cobradas por facultad, lectivo, tipo y sede en un período, con plazo de cobro en días.',
      permisos: ['chequeras.consultas.consolidado'],
    },
  ];
}
