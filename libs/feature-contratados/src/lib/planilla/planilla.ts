import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { mensajeDeError } from '@tesoreria/shared-api';
import { PermisoDirective } from '@tesoreria/ui-layout';
import { ContratoService } from '../data-access/contrato.service';

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

/** Planilla mensual de contratados (legacy `frmPlanillaContratados`): XLSX por período. */
@Component({
  selector: 'app-planilla',
  standalone: true,
  imports: [PermisoDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <section class="p-6">
      <header class="um-page-header">
        <p class="um-eyebrow">Contratados / Planilla</p>
        <h1 class="um-page-title">Contratados por período</h1>
        <p class="um-page-desc">
          Descarga la planilla del período con documento, apellido y nombre, CUIL, facultad, sede y
          vigencia de cada contrato.
        </p>
      </header>

      <div class="um-card mt-6">
        <div class="flex flex-wrap items-end gap-4">
          <div>
            <label class="um-label" for="planillaMes">Mes</label>
            <div class="mt-1 flex items-center gap-2">
              <button type="button" class="um-btn-secondary" (click)="mover(-1)">‹</button>
              <select
                id="planillaMes"
                class="um-input"
                [value]="mes()"
                (change)="mes.set(+$any($event.target).value)"
              >
                @for (nombre of meses; track $index) {
                  <option [value]="$index + 1">{{ nombre }}</option>
                }
              </select>
              <button type="button" class="um-btn-secondary" (click)="mover(1)">›</button>
            </div>
          </div>
          <div>
            <label class="um-label" for="planillaAnho">Año</label>
            <input
              id="planillaAnho"
              class="um-input mt-1 w-28"
              type="number"
              min="2000"
              max="2100"
              [value]="anho()"
              (input)="anho.set(+$any($event.target).value)"
            />
          </div>
          <div>
            <button
              *uiPermiso="'contratados.planilla.descargar'"
              type="button"
              class="um-btn-primary"
              [disabled]="descargando()"
              (click)="descargar()"
            >
              {{ descargando() ? 'Generando…' : 'Descargar' }}
            </button>
          </div>
        </div>

        <p class="mt-4 text-sm text-um-muted">
          Período seleccionado: {{ etiquetaPeriodo() }}
        </p>
      </div>

      @if (error(); as error) {
        <div class="um-alert um-alert-error mt-4">{{ error }}</div>
      }
      @if (aviso(); as aviso) {
        <div class="um-alert um-alert-success mt-4">{{ aviso }}</div>
      }
    </section>
  `,
})
export class PlanillaComponent {
  private readonly contratoService = inject(ContratoService);

  readonly meses = MESES;
  readonly hoy = new Date();
  readonly mes = signal(this.hoy.getMonth() + 1);
  readonly anho = signal(this.hoy.getFullYear());
  readonly descargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly aviso = signal<string | null>(null);

  readonly etiquetaPeriodo = computed(() => `${MESES[this.mes() - 1]} ${this.anho()}`);

  mover(desplazamiento: number): void {
    const fecha = new Date(this.anho(), this.mes() - 1 + desplazamiento, 1);
    this.mes.set(fecha.getMonth() + 1);
    this.anho.set(fecha.getFullYear());
  }

  descargar(): void {
    this.descargando.set(true);
    this.error.set(null);
    this.aviso.set(null);
    this.contratoService.planilla(this.anho(), this.mes()).subscribe({
      next: () => {
        this.descargando.set(false);
        this.aviso.set('Planilla descargada.');
      },
      error: (error: unknown) => {
        this.descargando.set(false);
        this.error.set(mensajeDeError(error, 'No se pudo completar la operación.'));
      },
    });
  }
}
