import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  model,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { fecha as formatearFecha, soloDia } from '@tesoreria/shared-api';
import { InputFechaComponent } from '@tesoreria/ui-layout';
import { EjercicioContable, MovimientoConsultaService } from './movimiento-consulta.service';

/**
 * Filtro de rango de las consultas contables: selector de ejercicio y fechas desde y hasta, igual
 * que el Libro Diario. Elegir un ejercicio pone su inicio y su fin; después se pueden acotar.
 */
@Component({
  selector: 'app-filtro-rango',
  standalone: true,
  imports: [FormsModule, InputFechaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid grid-cols-1 gap-4 md:grid-cols-12">
      <div class="md:col-span-4">
        <label [for]="prefijo() + '-ejercicio'" class="um-label">Ejercicio</label>
        <select
          [id]="prefijo() + '-ejercicio'"
          class="um-input mt-1 min-h-[44px] w-full"
          data-testid="ejercicio"
          [disabled]="disabled() || ejercicios().length === 0"
          [value]="ejercicioElegido() ?? ''"
          (change)="elegirEjercicio(valor($event))"
        >
          @if (ejercicioElegido() === null) {
            <option value="" disabled selected>Elegir un ejercicio</option>
          }
          @for (e of ejercicios(); track e.ejercicioId) {
            <option [value]="e.ejercicioId" [selected]="e.ejercicioId === ejercicioElegido()">
              {{ e.nombre }} ({{ fecha(e.fechaInicio) }} al {{ fecha(e.fechaFinal) }})
            </option>
          }
        </select>
      </div>
      <div class="md:col-span-3">
        <label [for]="prefijo() + '-desde'" class="um-label">Fecha desde</label>
        <ui-input-fecha
          class="mt-1 block"
          [inputId]="prefijo() + '-desde'"
          [ngModel]="desde()"
          [ngModelOptions]="{ standalone: true }"
          [disabled]="disabled()"
          (ngModelChange)="desde.set($event)"
        ></ui-input-fecha>
      </div>
      <div class="md:col-span-3">
        <label [for]="prefijo() + '-hasta'" class="um-label">Fecha hasta</label>
        <ui-input-fecha
          class="mt-1 block"
          [inputId]="prefijo() + '-hasta'"
          [ngModel]="hasta()"
          [ngModelOptions]="{ standalone: true }"
          [disabled]="disabled()"
          (ngModelChange)="hasta.set($event)"
        ></ui-input-fecha>
      </div>
    </div>
  `,
})
export class FiltroRangoComponent implements OnInit {
  private readonly servicio = inject(MovimientoConsultaService);
  private readonly destroyRef = inject(DestroyRef);

  readonly desde = model.required<string>();
  readonly hasta = model.required<string>();
  readonly disabled = input(false);
  /** Prefijo de los `id` de los controles, para que cada pantalla tenga los suyos. */
  readonly prefijo = input('rango');

  /** Si el catálogo no carga solo se pierde el atajo: las fechas se siguen escribiendo a mano. */
  readonly ejercicios = signal<EjercicioContable[]>([]);

  /** Ejercicio cuyas fechas son exactamente las del filtro; `null` si se editaron a mano. */
  readonly ejercicioElegido = computed(
    () =>
      this.ejercicios().find(
        (e) => soloDia(e.fechaInicio) === this.desde() && soloDia(e.fechaFinal) === this.hasta(),
      )?.ejercicioId ?? null,
  );

  readonly fecha = formatearFecha;

  ngOnInit(): void {
    this.servicio
      .ejercicios()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (lista) =>
          this.ejercicios.set(
            [...lista].sort((a, b) => (b.fechaInicio ?? '').localeCompare(a.fechaInicio ?? '')),
          ),
        error: () => this.ejercicios.set([]),
      });
  }

  elegirEjercicio(ejercicioId: string): void {
    const ejercicio = this.ejercicios().find((e) => e.ejercicioId === Number(ejercicioId));
    if (!ejercicio) return;
    this.desde.set(soloDia(ejercicio.fechaInicio));
    this.hasta.set(soloDia(ejercicio.fechaFinal));
  }

  valor(evento: Event): string {
    return (evento.target as HTMLSelectElement).value;
  }
}
