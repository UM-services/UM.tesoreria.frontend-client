import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { mensajeDeError } from '@tesoreria/shared-api';
import { Subscription } from 'rxjs';
import { CoeficienteInflacionService } from './coeficiente-inflacion.service';

/** Cuatro decimales y coma decimal, como la pantalla del VB6 pero con el formato de la UI. */
const FORMATO = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
  useGrouping: false,
});

export interface Periodo {
  mes: number;
  anho: number;
}

/** Mes anterior; de enero pasa a diciembre del año anterior. */
export function mesAnterior({ mes, anho }: Periodo): Periodo {
  return mes <= 1 ? { mes: 12, anho: anho - 1 } : { mes: mes - 1, anho };
}

/** Mes siguiente; de diciembre pasa a enero del año siguiente. */
export function mesSiguiente({ mes, anho }: Periodo): Periodo {
  return mes >= 12 ? { mes: 1, anho: anho + 1 } : { mes: mes + 1, anho };
}

/** Acepta coma o punto decimal. Devuelve `null` si no es un número. */
export function parsearCoeficiente(texto: string): number | null {
  const limpio = texto.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(limpio)) return null;
  return Number(limpio);
}

function entero(texto: string): number {
  const numero = Number(texto.trim());
  return Number.isInteger(numero) ? numero : 0;
}

/**
 * Coeficiente de inflación (legacy `frmCoefInflacion`): una ficha por mes y año con navegación al mes
 * anterior y siguiente. Sin registro para el mes muestra 0,0000. Las reglas las aplica el core.
 */
@Component({
  selector: 'app-coeficiente-inflacion',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './coeficiente-inflacion.html',
})
export class CoeficienteInflacionComponent implements OnInit {
  private readonly api = inject(CoeficienteInflacionService);
  private readonly destroyRef = inject(DestroyRef);
  /** Consulta en curso: una nueva descarta la anterior para que no pise el mes elegido. */
  private consulta: Subscription | null = null;

  readonly mes = signal('');
  readonly anho = signal('');
  readonly coeficiente = signal(FORMATO.format(0));
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  /** La última consulta falló: no se guarda hasta volver a consultar (no se sabe qué hay cargado). */
  readonly consultaFallida = signal(false);
  /** El usuario tocó el coeficiente: recién ahí se marca como inválido (0,0000 es el valor de un mes sin dato). */
  readonly editado = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  /** Mes y año válidos para consultar y guardar: el mes de 1 a 12 y un año de cuatro dígitos. */
  readonly periodo = computed<Periodo | null>(() => {
    const mes = entero(this.mes());
    const anho = entero(this.anho());
    return mes >= 1 && mes <= 12 && anho >= 1000 && anho <= 9999 ? { mes, anho } : null;
  });
  readonly valor = computed(() => parsearCoeficiente(this.coeficiente()));
  readonly valorInvalido = computed(() => {
    const valor = this.valor();
    return valor === null || valor <= 0;
  });
  readonly puedeGuardar = computed(
    () =>
      this.periodo() !== null &&
      !this.valorInvalido() &&
      !this.cargando() &&
      !this.guardando() &&
      !this.consultaFallida(),
  );

  ngOnInit(): void {
    const hoy = new Date();
    this.mes.set(String(hoy.getMonth() + 1));
    this.anho.set(String(hoy.getFullYear()));
    this.consultar();
  }

  setMes(valor: string): void {
    this.mes.set(valor);
  }

  setAnho(valor: string): void {
    this.anho.set(valor);
  }

  setCoeficiente(valor: string): void {
    this.coeficiente.set(valor);
    this.editado.set(true);
    this.successMessage.set('');
  }

  anterior(): void {
    this.ir(mesAnterior);
  }

  siguiente(): void {
    this.ir(mesSiguiente);
  }

  private ir(paso: (periodo: Periodo) => Periodo): void {
    const actual = this.periodo();
    if (actual === null) {
      this.errorMessage.set('Indicá un mes de 1 a 12 y un año de cuatro dígitos.');
      return;
    }
    const nuevo = paso(actual);
    this.mes.set(String(nuevo.mes));
    this.anho.set(String(nuevo.anho));
    this.consultar();
  }

  /** Carga el coeficiente del mes y año de los campos. Sin registro muestra 0,0000. */
  consultar(): void {
    const periodo = this.periodo();
    this.errorMessage.set('');
    this.successMessage.set('');
    if (periodo === null) {
      this.errorMessage.set('Indicá un mes de 1 a 12 y un año de cuatro dígitos.');
      return;
    }
    this.consulta?.unsubscribe();
    this.editado.set(false);
    this.cargando.set(true);
    this.consultaFallida.set(false);
    this.consulta = this.api
      .obtener(periodo.anho, periodo.mes)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (registro) => {
          this.cargando.set(false);
          this.coeficiente.set(FORMATO.format(registro?.coeficiente ?? 0));
        },
        error: (err) => {
          this.cargando.set(false);
          this.consultaFallida.set(true);
          this.errorMessage.set(mensajeDeError(err, 'No se pudo consultar el coeficiente.'));
        },
      });
  }

  guardar(): void {
    // Con una consulta en curso (por ejemplo, recién cambiado el mes) el valor de la pantalla es del mes anterior.
    if (!this.puedeGuardar()) return;
    const periodo = this.periodo();
    const valor = this.valor();
    if (periodo === null || valor === null) return;
    this.guardando.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.api
      .guardar(periodo.anho, periodo.mes, valor)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (registro) => {
          this.guardando.set(false);
          this.coeficiente.set(FORMATO.format(registro.coeficiente));
          this.editado.set(false);
          this.successMessage.set('Registrado.');
        },
        error: (err) => {
          this.guardando.set(false);
          this.errorMessage.set(mensajeDeError(err, 'No pudo registrarse.'));
        },
      });
  }
}