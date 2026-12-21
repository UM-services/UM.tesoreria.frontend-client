import { DecimalPipe } from '@angular/common';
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
import { Subscription } from 'rxjs';
import { EjerciciosService, mensajeDeError, PermisosService } from '@tesoreria/shared-api';
import { FechaPipe } from '@tesoreria/ui-layout';
import { fechaCalendario } from '../fecha-calendario';
import {
  EliminarOrdenPagoService,
  OrdenEliminable,
  OrdenRechazada,
} from './eliminar-orden-pago.service';

export const PERMISO_ELIMINAR_OP = 'pagos.orden_pago.eliminar';

interface Confirmacion {
  ordenes: OrdenEliminable[];
}

/**
 * Administrador > Mantenimiento > Eliminar OP anuladas (legacy `frmEliminarOrdenPago`): las órdenes
 * anuladas del ejercicio, para eliminarlas de a una o en bloque. El borrado es físico y el core
 * rechaza, sin efectos, las órdenes con asientos, conciliación o ejercicios cerrados.
 */
@Component({
  selector: 'app-eliminar-orden-pago',
  standalone: true,
  imports: [DecimalPipe, FechaPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './eliminar-orden-pago.html',
})
export class EliminarOrdenPagoComponent {
  private readonly api = inject(EliminarOrdenPagoService);
  private readonly permisos = inject(PermisosService);
  private readonly destroyRef = inject(DestroyRef);
  private busqueda: Subscription | null = null;

  readonly fecha = fechaCalendario;
  readonly puedeEliminar = this.permisos.hasPermisoSignal(PERMISO_ELIMINAR_OP);

  readonly ejercicios = signal<{ ejercicioId: number; nombre: string }[]>([]);
  readonly ejercicioId = signal<number | null>(null);
  readonly ordenes = signal<OrdenEliminable[]>([]);
  readonly seleccion = signal<ReadonlySet<number>>(new Set());
  readonly revisado = signal(false);
  readonly cargando = signal(false);
  readonly eliminando = signal(false);
  readonly confirmacion = signal<Confirmacion | null>(null);
  readonly eliminadas = signal<OrdenEliminable[]>([]);
  readonly rechazadas = signal<OrdenRechazada[]>([]);
  readonly errorMessage = signal('');

  readonly bloqueado = computed(() => this.ordenes().some((orden) => orden.ejercicioBloqueado));
  readonly seleccionables = computed(() =>
    this.ordenes().filter((orden) => !orden.ejercicioBloqueado),
  );
  readonly seleccionadas = computed(() =>
    this.seleccionables().filter((orden) => this.seleccion().has(orden.proveedorMovimientoId)),
  );
  readonly todasSeleccionadas = computed(
    () =>
      this.seleccionables().length > 0 &&
      this.seleccionadas().length === this.seleccionables().length,
  );
  readonly hayResultado = computed(
    () => this.eliminadas().length > 0 || this.rechazadas().length > 0,
  );

  constructor() {
    inject(EjerciciosService)
      .listado()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ejercicios) => {
        const ordenados = [...(ejercicios ?? [])]
          .sort((a, b) => b.ejercicioId - a.ejercicioId)
          .map((e) => ({
            ejercicioId: e.ejercicioId,
            nombre: e.nombre?.trim() || `Ejercicio ${e.ejercicioId}`,
          }));
        this.ejercicios.set(ordenados);
        if (this.ejercicioId() === null && ordenados.length) {
          this.ejercicioId.set(ordenados[0].ejercicioId);
        }
      });
  }

  setEjercicio(valor: string): void {
    this.ejercicioId.set(valor === '' ? null : Number(valor));
    this.limpiar();
  }

  numero(orden: OrdenEliminable): string {
    return `${String(orden.prefijo ?? 0).padStart(4, '0')}-${String(orden.numeroComprobante ?? 0).padStart(8, '0')}`;
  }

  etiqueta(): string {
    return 'Anulada';
  }

  revisar(): void {
    const ejercicioId = this.ejercicioId();
    if (ejercicioId === null) {
      this.errorMessage.set('Elegí un ejercicio.');
      return;
    }
    this.limpiar();
    this.busqueda?.unsubscribe();
    this.cargando.set(true);
    this.busqueda = this.api
      .candidatas(ejercicioId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (ordenes) => {
          this.cargando.set(false);
          this.revisado.set(true);
          this.ordenes.set(ordenes);
        },
        error: (err: HttpErrorResponse) => {
          this.cargando.set(false);
          this.revisado.set(true);
          this.errorMessage.set(mensajeDeError(err, 'No se pudieron cargar las órdenes de pago.'));
        },
      });
  }

  alternar(orden: OrdenEliminable): void {
    if (orden.ejercicioBloqueado) {
      return;
    }
    const siguiente = new Set(this.seleccion());
    if (!siguiente.delete(orden.proveedorMovimientoId)) {
      siguiente.add(orden.proveedorMovimientoId);
    }
    this.seleccion.set(siguiente);
  }

  alternarTodas(): void {
    this.seleccion.set(
      this.todasSeleccionadas()
        ? new Set()
        : new Set(this.seleccionables().map((orden) => orden.proveedorMovimientoId)),
    );
  }

  pedirConfirmacion(ordenes: OrdenEliminable[]): void {
    const elegibles = ordenes.filter((orden) => !orden.ejercicioBloqueado);
    if (!elegibles.length || this.eliminando()) {
      return;
    }
    this.errorMessage.set('');
    this.confirmacion.set({ ordenes: elegibles });
  }

  cancelarConfirmacion(): void {
    if (!this.eliminando()) {
      this.confirmacion.set(null);
    }
  }

  confirmar(): void {
    const confirmacion = this.confirmacion();
    const ejercicioId = this.ejercicioId();
    if (!confirmacion || ejercicioId === null || this.eliminando()) {
      return;
    }
    this.eliminando.set(true);
    this.api
      .eliminarVarias(
        ejercicioId,
        confirmacion.ordenes.map((orden) => orden.proveedorMovimientoId),
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (resultado) => {
          this.eliminando.set(false);
          this.confirmacion.set(null);
          this.eliminadas.set(resultado.eliminadas);
          this.rechazadas.set(resultado.rechazadas);
          const borradas = new Set(resultado.eliminadas.map((o) => o.proveedorMovimientoId));
          this.ordenes.update((ordenes) =>
            ordenes.filter((orden) => !borradas.has(orden.proveedorMovimientoId)),
          );
          this.seleccion.set(new Set());
        },
        error: (err: HttpErrorResponse) => {
          this.eliminando.set(false);
          this.confirmacion.set(null);
          this.errorMessage.set(
            mensajeDeError(err, 'No se pudieron eliminar las órdenes de pago.'),
          );
        },
      });
  }

  motivoRechazo(rechazo: OrdenRechazada): string {
    const orden = this.ordenes().find(
      (o) => o.proveedorMovimientoId === rechazo.proveedorMovimientoId,
    );
    return `${orden ? this.numero(orden) : `#${rechazo.proveedorMovimientoId}`}: ${rechazo.mensaje}`;
  }

  numeroEliminada(orden: OrdenEliminable): string {
    return this.numero(orden);
  }

  private limpiar(): void {
    this.ordenes.set([]);
    this.seleccion.set(new Set());
    this.revisado.set(false);
    this.confirmacion.set(null);
    this.eliminadas.set([]);
    this.rechazadas.set([]);
    this.errorMessage.set('');
  }
}
