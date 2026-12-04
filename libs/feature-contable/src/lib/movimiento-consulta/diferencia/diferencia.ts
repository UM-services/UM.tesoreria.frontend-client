import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  fecha as formatearFecha,
  importe as formatearImporte,
  mensajeDeError,
} from '@tesoreria/shared-api';
import { FiltroRangoComponent } from '../filtro-rango';
import {
  AsientoNoCuadrado,
  AsientosNoCuadradosResponse,
  MovimientoConsultaService,
} from '../movimiento-consulta.service';
import {
  AVISO_DIAS,
  diasDelRango,
  mesActual,
  pedidoDelRango,
  problemaDelRango,
  rutaAsiento,
} from '../rango-consulta';

/**
 * Diferencia: asientos de un rango cuyo debe no es igual al haber, con sus totales y la diferencia
 * que informa el core. Cada asiento despliega sus líneas o se abre en la consulta de asiento.
 */
@Component({
  selector: 'app-diferencia',
  standalone: true,
  imports: [FiltroRangoComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './diferencia.html',
})
export class DiferenciaComponent {
  private readonly servicio = inject(MovimientoConsultaService);
  private readonly destroyRef = inject(DestroyRef);

  readonly desde = signal(mesActual().desde);
  readonly hasta = signal(mesActual().hasta);

  readonly resultado = signal<AsientosNoCuadradosResponse | null>(null);
  readonly consultando = signal(false);
  readonly errorMessage = signal('');
  readonly rangoPedido = signal<{ desde: string; hasta: string } | null>(null);
  /** Asientos con las líneas desplegadas, por clave `fecha|orden`. */
  readonly abiertos = signal<ReadonlySet<string>>(new Set());

  readonly problemaFechas = computed(() => problemaDelRango(this.desde(), this.hasta()));
  readonly pedido = computed(() => pedidoDelRango(this.desde(), this.hasta()));
  readonly avisoEspera = computed(() => {
    const rango = this.rangoPedido();
    return !!rango && diasDelRango(rango.desde, rango.hasta) > AVISO_DIAS;
  });
  readonly cantidad = computed(() => this.resultado()?.asientos.length ?? 0);

  readonly importe = formatearImporte;
  readonly fecha = formatearFecha;
  readonly rutaAsiento = rutaAsiento;

  consultar(): void {
    const pedido = this.pedido();
    if (!pedido || this.consultando()) return;
    this.errorMessage.set('');
    this.resultado.set(null);
    this.abiertos.set(new Set());
    this.rangoPedido.set({ desde: this.desde(), hasta: this.hasta() });
    this.consultando.set(true);
    this.servicio
      .noCuadrados(pedido)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.resultado.set(r);
          this.consultando.set(false);
        },
        error: (e: HttpErrorResponse) => {
          this.errorMessage.set(
            mensajeDeError(e, 'No se pudieron consultar los asientos no cuadrados.'),
          );
          this.consultando.set(false);
        },
      });
  }

  clave(a: AsientoNoCuadrado): string {
    return `${a.fechaContable}|${a.ordenContable}`;
  }

  abierto(a: AsientoNoCuadrado): boolean {
    return this.abiertos().has(this.clave(a));
  }

  alternar(a: AsientoNoCuadrado): void {
    const clave = this.clave(a);
    this.abiertos.update((actual) => {
      const nuevo = new Set(actual);
      if (nuevo.has(clave)) nuevo.delete(clave);
      else nuevo.add(clave);
      return nuevo;
    });
  }
}
