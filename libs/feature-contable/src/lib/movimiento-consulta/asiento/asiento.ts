import { Location } from '@angular/common';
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
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import {
  fecha as formatearFecha,
  importe as formatearImporte,
  mensajeDeError,
} from '@tesoreria/shared-api';
import { InputFechaComponent } from '@tesoreria/ui-layout';
import { AsientoResponse, MovimientoConsultaService } from '../movimiento-consulta.service';
import { diferenciaEnCentavos } from '../rango-consulta';

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const ORDEN = /^[1-9]\d*$/;

/**
 * Consulta de un asiento por fecha y número de orden, con sus líneas, los nombres de cuenta y
 * proveedor y los totales. La ruta `/consultas/asiento/{yyyy-MM-dd}/{orden}` la abren el Libro
 * Diario, Movimientos y Diferencia; también se puede buscar a mano.
 */
@Component({
  selector: 'app-asiento',
  standalone: true,
  imports: [InputFechaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './asiento.html',
})
export class AsientoComponent implements OnInit {
  private readonly servicio = inject(MovimientoConsultaService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly destroyRef = inject(DestroyRef);
  private pedidoActual: Subscription | null = null;

  readonly dia = signal('');
  readonly orden = signal('');

  readonly asiento = signal<AsientoResponse | null>(null);
  readonly consultando = signal(false);
  readonly errorMessage = signal('');
  /** Se llegó desde otra pantalla de la app: «Volver» regresa a ella con sus filtros. */
  readonly puedeVolver =
    ((globalThis.history?.state as { navigationId?: number } | null)?.navigationId ?? 1) > 1;

  readonly puedeConsultar = computed(() => DIA.test(this.dia()) && ORDEN.test(this.orden().trim()));
  readonly diferencia = computed(() => {
    const a = this.asiento();
    return a ? diferenciaEnCentavos(a.totalDebe, a.totalHaber) : 0;
  });

  readonly importe = formatearImporte;
  readonly fecha = formatearFecha;

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const dia = params.get('fecha') ?? '';
      const orden = params.get('orden') ?? '';
      this.dia.set(dia);
      this.orden.set(orden);
      if (!dia && !orden) {
        this.asiento.set(null);
        return;
      }
      if (!DIA.test(dia) || !ORDEN.test(orden)) {
        this.asiento.set(null);
        this.errorMessage.set(
          'La dirección no indica un asiento válido: elija la fecha y el número de asiento.',
        );
        return;
      }
      this.cargar(dia, Number(orden));
    });
  }

  /** Lleva la búsqueda a la dirección, así el asiento queda enlazable y «Atrás» funciona. */
  consultar(): void {
    if (!this.puedeConsultar() || this.consultando()) return;
    this.router.navigate(['/consultas/asiento', this.dia(), this.orden().trim()]);
  }

  volver(): void {
    this.location.back();
  }

  valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  private cargar(dia: string, orden: number): void {
    this.pedidoActual?.unsubscribe();
    this.errorMessage.set('');
    this.asiento.set(null);
    this.consultando.set(true);
    this.pedidoActual = this.servicio
      .asiento(dia, orden)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (a) => {
          this.asiento.set(a);
          this.consultando.set(false);
        },
        error: (e: HttpErrorResponse) => {
          this.errorMessage.set(mensajeDeError(e, 'No se pudo consultar el asiento.'));
          this.consultando.set(false);
        },
      });
  }
}
