import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
} from '@angular/core';

export interface PoliticaReferenciaDetalle {
  clave: string;
  periodo: string;
  importe3: string;
  vencimiento3: string;
  nuevoVencimiento3: string;
  manual: boolean;
}

export interface PoliticaReferenciaOpcion {
  tipoChequeraId: number;
  nombre: string;
  sede: string;
  valor: string;
  disponible: boolean;
}

/**
 * Modal para elegir un tipo de chequera de referencia cuando la P.A. no encontró
 * referencia en la misma serie ni en el diseño del tipo actual.
 *
 * No ejecuta nada: emite el tipo elegido o la cancelación.
 */
@Component({
  selector: 'app-politica-referencia-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    @if (abierto && detalle) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8"
        role="dialog"
        aria-modal="true"
        aria-labelledby="politica-referencia-title"
        tabindex="-1"
        (click)="cancelar()"
        (keydown.escape)="cancelar()"
      >
        <div
          class="um-card w-full max-w-2xl"
          tabindex="-1"
          (click)="$event.stopPropagation()"
          (keydown)="$event.stopPropagation()"
        >
          <p class="um-eyebrow">Referencia de la P.A.</p>
          <h2 id="politica-referencia-title" class="mt-1 text-xl font-bold text-um-ink">
            Elegir tipo de chequera de referencia
          </h2>
          <p class="mt-2 text-sm text-um-muted">
            La cuota <strong>{{ detalle.clave }}</strong> ({{ detalle.periodo }}) no tiene una
            referencia en su tipo de chequera: no hay cuota actual en la misma serie ni diseño
            <code>lectivo_cuota</code> en el lectivo corriente. Elegí un tipo de la misma facultad
            y sede para tomar su diseño como referencia.
          </p>

          @if (detalle.manual) {
            <p class="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              La cuota está marcada como <strong>manual</strong>. Aplicar P.A. sanea los importes
              y reemplaza el ajuste manual; la cuota seguirá marcada como manual.
            </p>
          }

          <dl class="mt-4 grid gap-2 text-sm">
            <div class="flex items-start justify-between gap-4">
              <dt class="text-um-muted">3.er importe actual</dt>
              <dd class="text-right font-medium text-um-ink">{{ detalle.importe3 }}</dd>
            </div>
            <div class="flex items-start justify-between gap-4">
              <dt class="text-um-muted">3.er vencimiento actual</dt>
              <dd class="text-right font-medium text-um-ink">{{ detalle.vencimiento3 }}</dd>
            </div>
            <div class="flex items-start justify-between gap-4">
              <dt class="text-um-muted">Nuevo 3.er vencimiento</dt>
              <dd class="text-right font-medium text-um-ink">{{ detalle.nuevoVencimiento3 }}</dd>
            </div>
          </dl>

          <div class="mt-5 max-h-72 overflow-auto rounded-lg border border-um-line">
            @for (tipo of tipos; track tipo.tipoChequeraId) {
              <label
                class="flex cursor-pointer items-center gap-3 border-b border-um-line px-3 py-2 last:border-b-0"
                [class.opacity-50]="!tipo.disponible"
              >
                <input
                  type="radio"
                  name="tipo-referencia"
                  class="h-4 w-4"
                  [value]="tipo.tipoChequeraId"
                  [disabled]="!tipo.disponible"
                  [checked]="seleccionado === tipo.tipoChequeraId"
                  (change)="seleccionar(tipo)"
                />
                <span class="min-w-0 flex-1">
                  <span class="block text-sm font-medium text-um-ink">{{ tipo.nombre }}</span>
                  <span class="block text-xs text-um-muted">{{ tipo.sede }}</span>
                </span>
                <span class="text-right text-sm font-medium text-um-ink">
                  @if (tipo.disponible) {
                    {{ tipo.valor }}
                  } @else {
                    Sin diseño para esta cuota
                  }
                </span>
              </label>
            } @empty {
              <p class="px-3 py-4 text-sm text-um-muted">
                No hay tipos disponibles en la misma facultad y sede para esta cuota.
              </p>
            }
          </div>

          <div class="mt-6 flex flex-wrap justify-end gap-2">
            <button type="button" class="um-btn-secondary" (click)="cancelar()">
              Cancelar
            </button>
            <button
              type="button"
              class="um-btn-primary"
              data-testid="confirmar-referencia"
              [disabled]="seleccionado === null || cargando"
              (click)="confirmar()"
            >
              Aplicar P.A.
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class PoliticaReferenciaModalComponent implements OnChanges {
  @Input() abierto = false;
  @Input() detalle: PoliticaReferenciaDetalle | null = null;
  @Input() tipos: PoliticaReferenciaOpcion[] = [];
  @Input() cargando = false;
  @Output() readonly confirmado = new EventEmitter<number>();
  @Output() readonly cancelado = new EventEmitter<void>();

  seleccionado: number | null = null;

  ngOnChanges(): void {
    if (!this.abierto) {
      this.seleccionado = null;
      return;
    }
    if (this.seleccionado === null) {
      this.seleccionado = this.tipos.find((tipo) => tipo.disponible)?.tipoChequeraId ?? null;
    }
  }

  seleccionar(tipo: PoliticaReferenciaOpcion): void {
    if (tipo.disponible) {
      this.seleccionado = tipo.tipoChequeraId;
    }
  }

  confirmar(): void {
    if (this.seleccionado !== null) {
      this.confirmado.emit(this.seleccionado);
    }
  }

  cancelar(): void {
    this.cancelado.emit();
  }
}
