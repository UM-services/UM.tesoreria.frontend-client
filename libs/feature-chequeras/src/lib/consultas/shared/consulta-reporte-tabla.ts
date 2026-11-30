import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ConsultaReporte } from '../models/consultas.models';

@Component({
  selector: 'app-consulta-reporte-tabla',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (reporte(); as reporte) {
      <div class="um-card mt-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="text-lg font-semibold text-um-ink">{{ reporte.titulo }}</h2>
          <button
            type="button"
            class="um-btn-primary"
            [disabled]="descargando() || reporte.filas.length === 0"
            (click)="descargar.emit()"
          >
            {{ descargando() ? 'Generando…' : 'Descargar XLSX' }}
          </button>
        </div>

        @if (reporte.filas.length > 0) {
          <div class="mt-4 overflow-x-auto">
            <table class="um-table">
              <thead>
                <tr>
                  @for (columna of reporte.columnas; track $index) {
                    <th scope="col">{{ columna }}</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (fila of reporte.filas; track $index) {
                  <tr [class.font-semibold]="esTotal(fila)">
                    @for (celda of fila; track $index) {
                      <td>{{ celda }}</td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <div class="um-alert um-alert-warn mt-4">
            No hay resultados para los filtros seleccionados.
          </div>
        }
      </div>
    }
  `,
})
export class ConsultaReporteTablaComponent {
  readonly reporte = input<ConsultaReporte | null>(null);
  readonly descargando = input(false);
  readonly descargar = output<void>();

  esTotal(fila: (string | number | null)[]): boolean {
    return fila[0] === 'TOTAL';
  }
}
