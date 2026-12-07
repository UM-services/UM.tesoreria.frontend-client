import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChild,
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
  LineaMovimientoContable,
  MovimientoConsultaService,
  MovimientosContablesResponse,
} from '../movimiento-consulta.service';
import {
  AVISO_DIAS,
  diasDelRango,
  mesActual,
  pedidoDelRango,
  problemaDelRango,
  rutaAsiento,
} from '../rango-consulta';

export const TAMANOS_PAGINA = [100, 250, 500] as const;
export const TAMANO_INICIAL = 100;

/**
 * Movimientos contables: las líneas de un rango sin agrupar por asiento, con comprobante, proveedor
 * y CUIT, y los totales que informa el core. El core entrega todo el rango; la pantalla pagina líneas.
 */
@Component({
  selector: 'app-movimientos',
  standalone: true,
  imports: [FiltroRangoComponent, RouterLink, StickyFooterDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './movimientos.html',
})
export class MovimientosComponent implements OnInit {
  private readonly servicio = inject(MovimientoConsultaService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly contenedor = viewChild<ElementRef<HTMLElement>>('contenedor');

  readonly tamanosPagina = TAMANOS_PAGINA;

  readonly desde = signal(mesActual().desde);
  readonly hasta = signal(mesActual().hasta);

  readonly resultado = signal<MovimientosContablesResponse | null>(null);
  readonly consultando = signal(false);
  readonly errorMessage = signal('');
  readonly rangoPedido = signal<{ desde: string; hasta: string } | null>(null);

  readonly pagina = signal(0);
  readonly tamano = signal<number>(TAMANO_INICIAL);

  readonly problemaFechas = computed(() => problemaDelRango(this.desde(), this.hasta()));
  readonly pedido = computed(() => pedidoDelRango(this.desde(), this.hasta()));
  readonly avisoEspera = computed(() => {
    const rango = this.rangoPedido();
    return !!rango && diasDelRango(rango.desde, rango.hasta) > AVISO_DIAS;
  });

  readonly cantidadLineas = computed(() => this.resultado()?.lineas.length ?? 0);
  readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.cantidadLineas() / this.tamano())),
  );
  readonly lineasPagina = computed<LineaMovimientoContable[]>(() => {
    const lineas = this.resultado()?.lineas ?? [];
    const inicio = this.pagina() * this.tamano();
    return lineas.slice(inicio, inicio + this.tamano());
  });
  readonly anuncio = computed(() =>
    this.cantidadLineas() > 0
      ? `Página ${this.pagina() + 1} de ${this.totalPaginas()}, ${this.cantidadLineas()} líneas`
      : '',
  );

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
    this.pagina.set(0);
    this.rangoPedido.set({ desde: this.desde(), hasta: this.hasta() });
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { desde: this.desde(), hasta: this.hasta() },
      replaceUrl: true,
    });
    this.consultando.set(true);
    this.servicio
      .movimientos(pedido)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.resultado.set(r);
          this.consultando.set(false);
        },
        error: (e: HttpErrorResponse) => {
          this.errorMessage.set(
            mensajeDeError(e, 'No se pudieron consultar los movimientos contables.'),
          );
          this.consultando.set(false);
        },
      });
  }

  irA(pagina: number): void {
    const ultima = this.totalPaginas() - 1;
    this.pagina.set(Math.min(Math.max(0, pagina), ultima));
    const tabla = this.contenedor()?.nativeElement;
    if (tabla) tabla.scrollTop = 0;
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
}
