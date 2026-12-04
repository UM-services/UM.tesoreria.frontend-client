import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  fecha as formatearFecha,
  importe as formatearImporte,
  mensajeDeError,
} from '@tesoreria/shared-api';
import { StickyFooterDirective } from '@tesoreria/ui-layout';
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

export const TAMANOS_PAGINA = [25, 50, 100] as const;
export const TAMANO_INICIAL = 50;

/**
 * Diferencia: asientos de un rango cuyo debe no es igual al haber, con sus totales y la diferencia
 * que informa el core. Cada asiento despliega sus líneas o se abre en la consulta de asiento. El
 * core puede devolver miles de asientos: la pantalla los muestra por páginas.
 */
@Component({
  selector: 'app-diferencia',
  standalone: true,
  imports: [FiltroRangoComponent, RouterLink, StickyFooterDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './diferencia.html',
})
export class DiferenciaComponent implements OnInit {
  private readonly servicio = inject(MovimientoConsultaService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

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

  readonly tamanosPagina = TAMANOS_PAGINA;
  readonly pagina = signal(0);
  readonly tamano = signal<number>(TAMANO_INICIAL);
  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.cantidad() / this.tamano())));
  /** Solo los asientos de la página activa llegan al DOM. */
  readonly asientosPagina = computed<AsientoNoCuadrado[]>(() => {
    const asientos = this.resultado()?.asientos ?? [];
    const inicio = this.pagina() * this.tamano();
    return asientos.slice(inicio, inicio + this.tamano());
  });

  readonly importe = formatearImporte;
  readonly fecha = formatearFecha;
  readonly rutaAsiento = rutaAsiento;

  /** Un rango en la dirección (`?desde=…&hasta=…`) se consulta al abrir: «Volver» desde un asiento recupera la consulta. */
  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap;
    const desde = q.get('desde') ?? '';
    const hasta = q.get('hasta') ?? '';
    if (!pedidoDelRango(desde, hasta)) return;
    this.desde.set(desde);
    this.hasta.set(hasta);
    this.consultar();
  }

  consultar(): void {
    const pedido = this.pedido();
    if (!pedido || this.consultando()) return;
    this.errorMessage.set('');
    this.resultado.set(null);
    this.abiertos.set(new Set());
    this.pagina.set(0);
    this.rangoPedido.set({ desde: this.desde(), hasta: this.hasta() });
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { desde: this.desde(), hasta: this.hasta() },
      replaceUrl: true,
    });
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

  irA(pagina: number): void {
    this.pagina.set(Math.min(Math.max(0, pagina), this.totalPaginas() - 1));
  }

  cambiarTamano(valor: string): void {
    const nuevo = Number(valor);
    if (!TAMANOS_PAGINA.some((t) => t === nuevo)) return;
    this.tamano.set(nuevo);
    this.irA(0);
  }

  valor(evento: Event): string {
    return (evento.target as HTMLSelectElement).value;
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
