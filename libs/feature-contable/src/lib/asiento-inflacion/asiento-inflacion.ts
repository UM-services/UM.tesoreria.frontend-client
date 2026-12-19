import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EjercicioResumen, EjerciciosService, mensajeDeError } from '@tesoreria/shared-api';
import { AsientoContableResponse } from '../asiento-contable/asiento-contable.service';
import { AsientoInflacionService, VarianteInflacion } from './asiento-inflacion.service';

const NUMERO = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const ETIQUETA: Record<VarianteInflacion, string> = {
  resultado: 'Cuentas Resultado',
  'bienes-uso': 'Cuentas Bienes de Uso',
};

/**
 * Asiento de ajuste por inflación (legacy `frmAsientoInflacion`): se elige el ejercicio y uno de
 * los dos botones; el core calcula y graba el asiento de una vez. Si el ejercicio ya tenía el
 * asiento, se regenera (reemplaza al anterior), por eso se pide confirmación antes.
 */
@Component({
  selector: 'app-asiento-inflacion',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './asiento-inflacion.html',
})
export class AsientoInflacionComponent {
  private readonly api = inject(AsientoInflacionService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ejercicios = signal<EjercicioResumen[]>([]);
  readonly ejercicioId = signal<number | null>(null);
  /** Variante esperando confirmación (reemplaza el asiento del ejercicio si ya existe). */
  readonly pendiente = signal<VarianteInflacion | null>(null);
  readonly generando = signal(false);
  readonly resultado = signal<AsientoContableResponse | null>(null);
  readonly varianteGenerada = signal<VarianteInflacion | null>(null);
  readonly errorMessage = signal('');

  constructor() {
    inject(EjerciciosService)
      .listado()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ejercicios) => this.ejercicios.set(ejercicios ?? []));
  }

  etiqueta(variante: VarianteInflacion): string {
    return ETIQUETA[variante];
  }

  nombreEjercicio(ejercicio: EjercicioResumen): string {
    return ejercicio.nombre?.trim() || `Ejercicio ${ejercicio.ejercicioId}`;
  }

  setEjercicio(valor: string): void {
    const numero = Number(valor);
    this.ejercicioId.set(valor === '' || Number.isNaN(numero) ? null : numero);
    this.pendiente.set(null);
  }

  pedir(variante: VarianteInflacion): void {
    if (this.generando()) {
      return;
    }
    if (this.ejercicioId() === null) {
      this.errorMessage.set('Elegí el ejercicio.');
      return;
    }
    this.errorMessage.set('');
    this.pendiente.set(variante);
  }

  cancelar(): void {
    this.pendiente.set(null);
  }

  confirmar(): void {
    const variante = this.pendiente();
    const ejercicioId = this.ejercicioId();
    if (variante === null || ejercicioId === null || this.generando()) {
      return;
    }
    this.generando.set(true);
    this.errorMessage.set('');
    this.resultado.set(null);
    this.api
      .generar(ejercicioId, variante)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (resultado) => {
          this.generando.set(false);
          this.pendiente.set(null);
          this.varianteGenerada.set(variante);
          this.resultado.set(resultado);
        },
        error: (err) => {
          this.generando.set(false);
          this.pendiente.set(null);
          this.errorMessage.set(mensajeDeError(err, 'No se pudo generar el asiento de inflación.'));
        },
      });
  }

  formatear(valor: number | null | undefined): string {
    return NUMERO.format(valor ?? 0);
  }
}