import { HttpErrorResponse } from '@angular/common/http';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { Cuenta, CuentaCambios, PlanCuentasService, Sede } from '@tesoreria/shared-api';
import { PermisoDirective } from '@tesoreria/ui-layout';

/** Permiso de la acción que reescribe grados y nombres de todo el plan. */
export const PERMISO_RECALCULAR_GRADOS = 'contable.recalcular_grados';

const FORMATO_CUENTA = /^\d{11}$/;
/** Valor del filtro de sede para las cuentas sin sede asignada. */
export const SIN_SEDE = 'sin';
const NOMBRE_EXCEL = 'plan-de-cuentas.xlsx';

/** Entrega el archivo al navegador como descarga. */
function descargarBlob(blob: Blob, nombre: string): void {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  // Revocar en el mismo tick puede cancelar la descarga en Safari y Firefox.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Plan de Cuentas: consulta por sede y jerarquía, alta, edición, baja y visibilidad.
 * La pantalla solo presenta y filtra; las reglas de datos las aplica el core.
 */
@Component({
  selector: 'app-plan-cuentas',
  standalone: true,
  imports: [FormsModule, PermisoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './plan-cuentas.html',
})
export class PlanCuentasComponent implements OnInit {
  private readonly service = inject(PlanCuentasService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly cancelarRecalculoBoton =
    viewChild<ElementRef<HTMLButtonElement>>('cancelarRecalculoBoton');
  private readonly recalcularBoton = viewChild<ElementRef<HTMLButtonElement>>('recalcularBoton');

  readonly cuentas = signal<Cuenta[]>([]);
  readonly sedes = signal<Sede[]>([]);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly confirmandoBaja = signal(false);
  readonly exportando = signal(false);
  readonly confirmandoRecalculo = signal(false);
  readonly recalculando = signal(false);
  /** Falso desde que se descarta el plan hasta que llega el nuevo: sin plan no se sabe si una cuenta existe. */
  readonly planCargado = signal(false);
  private readonly visibilidadesPendientes = signal(0);
  readonly edicionBloqueada = computed(
    () => this.recalculando() || this.cargando() || this.visibilidadesPendientes() > 0,
  );
  /** Sin plan cargado no se sabe si una cuenta existe ni cuál es su sede: el formulario queda deshabilitado. */
  readonly formularioBloqueado = computed(() => this.edicionBloqueada() || !this.planCargado());
  readonly permisoRecalcular = PERMISO_RECALCULAR_GRADOS;
  private ultimaCarga = 0;
  /** Tras recalcular, el botón queda deshabilitado mientras recarga: el foco vuelve cuando termina. */
  private focoAlCargar = false;

  /** '' = todas, SIN_SEDE = sin sede, o el id de la sede. */
  readonly filtroSede = signal('');
  readonly filtroTexto = signal('');

  readonly numero = signal('');
  readonly nombre = signal('');
  /** '' = sin sede. */
  readonly sedeId = signal('');

  readonly formatoValido = computed(() => FORMATO_CUENTA.test(this.numero().trim()));

  /** Cuenta ya existente que coincide con el número escrito (modo "Regrabar"). */
  readonly existente = computed<Cuenta | null>(() => {
    if (!this.formatoValido()) {
      return null;
    }
    const numero = Number(this.numero().trim());
    return this.cuentas().find((cuenta) => cuenta.numeroCuenta === numero) ?? null;
  });

  readonly puedeGrabar = computed(
    () =>
      this.formatoValido() &&
      this.nombre().trim() !== '' &&
      !this.guardando() &&
      this.planCargado() &&
      !this.edicionBloqueada(),
  );

  readonly visibles = computed(() => {
    const sede = this.filtroSede();
    const texto = this.filtroTexto().trim().toLowerCase();
    return this.cuentas().filter((cuenta) => {
      if (sede === SIN_SEDE && cuenta.geograficaId) {
        return false;
      }
      if (sede !== '' && sede !== SIN_SEDE && String(cuenta.geograficaId) !== sede) {
        return false;
      }
      return (
        texto === '' ||
        String(cuenta.numeroCuenta).includes(texto) ||
        (cuenta.nombre ?? '').toLowerCase().includes(texto)
      );
    });
  });

  /** Cuentas superiores de la seleccionada, según los grados que informa el core. */
  readonly superiores = computed<Cuenta[]>(() => {
    const cuenta = this.existente();
    if (!cuenta || !cuenta.grado || cuenta.grado < 2) {
      return [];
    }
    const grados = [cuenta.grado1, cuenta.grado2, cuenta.grado3, cuenta.grado4];
    return grados
      .slice(0, cuenta.grado - 1)
      .map((grado) => this.cuentas().find((otra) => otra.numeroCuenta === grado))
      .filter((otra): otra is Cuenta => !!otra);
  });

  ngOnInit(): void {
    this.cargarSedes();
    this.recargar();
  }

  nombreSede(geograficaId: number | null): string {
    if (!geograficaId) {
      return '';
    }
    return this.sedes().find((sede) => sede.geograficaId === geograficaId)?.nombre ?? '';
  }

  sangria(cuenta: Cuenta): number {
    return Math.max((cuenta.grado ?? 1) - 1, 0) * 1.25;
  }

  seleccionar(cuenta: Cuenta): void {
    if (this.formularioBloqueado()) return;
    this.confirmandoBaja.set(false);
    this.numero.set(String(cuenta.numeroCuenta));
    this.cargarCampos(cuenta);
  }

  /** Al escribir un número existente se completan nombre y sede; si no existe se limpian. */
  alCambiarNumero(valor: string): void {
    const habiaExistente = this.existente() !== null;
    this.numero.set(valor);
    this.confirmandoBaja.set(false);
    const cuenta = this.existente();
    if (cuenta) {
      this.cargarCampos(cuenta);
    } else if (habiaExistente) {
      this.nombre.set('');
      this.sedeId.set('');
    }
  }

  /** Descarga el Excel del plan completo; lo arma `report` y no depende de los filtros de la pantalla. */
  exportarExcel(): void {
    if (this.exportando()) {
      return;
    }
    this.exportando.set(true);
    this.limpiarMensajes();
    this.service.exportarExcel().subscribe({
      next: (blob) => {
        descargarBlob(blob, NOMBRE_EXCEL);
        this.exportando.set(false);
      },
      error: () => {
        this.errorMessage.set('No se pudo generar el Excel del plan de cuentas.');
        this.exportando.set(false);
      },
    });
  }

  /** Abre la confirmación y le pasa el foco, así el teclado y el lector de pantalla llegan a ella. */
  pedirRecalculo(): void {
    this.limpiarMensajes();
    this.confirmandoRecalculo.set(true);
    afterNextRender(() => this.cancelarRecalculoBoton()?.nativeElement.focus(), {
      injector: this.injector,
    });
  }

  cancelarRecalculo(): void {
    this.confirmandoRecalculo.set(false);
    this.devolverFoco();
  }

  /**
   * Recalcula grados y limpia nombres en el core; informa cuántas cuentas cambió y recarga el plan.
   * La cuenta abierta en el formulario se vuelve a cargar desde el plan nuevo (se descartan los
   * cambios sin grabar, lo avisa la confirmación): si no, «Regrabar» enviaría el nombre anterior y
   * desharía la limpieza.
   */
  confirmarRecalculo(): void {
    if (this.recalculando() || this.guardando() || this.visibilidadesPendientes() > 0) {
      return;
    }
    this.recalculando.set(true);
    this.service
      .recalcularGrados()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.recalculando.set(false);
          this.confirmandoRecalculo.set(false);
          this.successMessage.set(
            `Plan recalculado: ${r.gradosActualizados} ${r.gradosActualizados === 1 ? 'cuenta' : 'cuentas'} con grados actualizados y ${r.nombresLimpiados} ${r.nombresLimpiados === 1 ? 'nombre limpiado' : 'nombres limpiados'}.`,
          );
          this.descartarPlanYRecargar();
        },
        error: (err: unknown) => {
          this.recalculando.set(false);
          this.confirmandoRecalculo.set(false);
          this.errorMessage.set(this.mensaje(err, 'recalcular los grados'));
          // Un rechazo 4xx garantiza que el core no grabó. Cualquier otro error (corte de red,
          // timeout, 5xx) no prueba que no haya grabado: se descarta el plan en pantalla para que
          // «Regrabar» no reenvíe el nombre anterior.
          const rechazado =
            err instanceof HttpErrorResponse && err.status >= 400 && err.status < 500;
          if (rechazado) {
            this.devolverFoco();
          } else {
            this.descartarPlanYRecargar();
          }
        },
      });
  }

  /**
   * El plan en pantalla y la cuenta abierta quedaron viejos: se descartan ya, así mientras llega el
   * plan nuevo (o si no llega) no hay fila ni formulario con el nombre anterior que «Regrabar» pueda
   * enviar; el formulario queda deshabilitado hasta que llegue. Un borrador de cuenta nueva se conserva.
   */
  private descartarPlanYRecargar(): void {
    const abierta = this.existente()?.numeroCuenta;
    if (abierta !== undefined) {
      this.numero.set('');
      this.nombre.set('');
      this.sedeId.set('');
    }
    this.cuentas.set([]);
    this.planCargado.set(false);
    this.focoAlCargar = true;
    this.recargar(abierta, true);
  }

  /** Solo recupera el foco perdido: si mientras recargaba se pasó a otro campo, no se lo quita. */
  private focoTrasCargar(): void {
    if (!this.focoAlCargar) {
      return;
    }
    this.focoAlCargar = false;
    afterNextRender(
      () => {
        const boton = this.recalcularBoton()?.nativeElement;
        const activo = boton?.ownerDocument.activeElement;
        if (boton && (!activo || activo === boton.ownerDocument.body)) {
          boton.focus();
        }
      },
      { injector: this.injector },
    );
  }

  private devolverFoco(): void {
    afterNextRender(() => this.recalcularBoton()?.nativeElement.focus(), {
      injector: this.injector,
    });
  }

  /** Vuelve a pedir el plan cuando su carga falló; mientras no llega no se puede grabar. */
  reintentarCarga(): void {
    this.errorMessage.set('');
    this.recargar();
  }

  limpiar(): void {
    if (this.edicionBloqueada()) return;
    this.numero.set('');
    this.nombre.set('');
    this.sedeId.set('');
    this.confirmandoBaja.set(false);
    this.limpiarMensajes();
  }

  grabar(): void {
    if (!this.puedeGrabar()) {
      return;
    }
    const numeroCuenta = Number(this.numero().trim());
    const nombre = this.nombre().trim();
    const sede = this.sedeId() === '' ? null : Number(this.sedeId());
    const existente = this.existente();
    this.limpiarMensajes();
    this.guardando.set(true);
    const peticion = existente
      ? this.service.editar(numeroCuenta, this.cambios(existente, nombre, sede))
      : this.service.crear({ numeroCuenta, nombre, ...(sede !== null && { geograficaId: sede }) });
    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.successMessage.set(existente ? 'Cuenta actualizada.' : 'Cuenta creada.');
        this.recargar(numeroCuenta);
      },
      error: (err: unknown) => {
        this.guardando.set(false);
        this.errorMessage.set(
          this.mensaje(err, existente ? 'actualizar la cuenta' : 'crear la cuenta'),
        );
      },
    });
  }

  pedirBaja(): void {
    if (!this.edicionBloqueada() && this.existente()) {
      this.limpiarMensajes();
      this.confirmandoBaja.set(true);
    }
  }

  cancelarBaja(): void {
    this.confirmandoBaja.set(false);
  }

  confirmarBaja(): void {
    const cuenta = this.existente();
    if (!cuenta || this.guardando() || this.edicionBloqueada()) {
      return;
    }
    this.guardando.set(true);
    this.service.eliminar(cuenta.numeroCuenta).subscribe({
      next: () => {
        this.guardando.set(false);
        this.confirmandoBaja.set(false);
        this.numero.set('');
        this.nombre.set('');
        this.sedeId.set('');
        this.successMessage.set('Cuenta eliminada.');
        this.recargar();
      },
      error: (err: unknown) => {
        this.guardando.set(false);
        this.confirmandoBaja.set(false);
        this.errorMessage.set(this.mensaje(err, 'eliminar la cuenta'));
      },
    });
  }

  alternarVisible(cuenta: Cuenta, evento: Event): void {
    const casilla = evento.target as HTMLInputElement;
    if (this.edicionBloqueada()) {
      casilla.checked = cuenta.visible === 1;
      return;
    }
    this.limpiarMensajes();
    this.visibilidadesPendientes.update((n) => n + 1);
    this.service
      .editar(cuenta.numeroCuenta, { visible: cuenta.visible === 1 ? 0 : 1 })
      .pipe(finalize(() => this.visibilidadesPendientes.update((n) => n - 1)))
      .subscribe({
        next: (guardada) =>
          this.cuentas.update((lista) =>
            lista.map((otra) =>
              otra.numeroCuenta === cuenta.numeroCuenta
                ? { ...otra, visible: guardada.visible }
                : otra,
            ),
          ),
        error: (err: unknown) => {
          casilla.checked = cuenta.visible === 1;
          this.errorMessage.set(this.mensaje(err, 'cambiar la visibilidad'));
        },
      });
  }

  private cargarCampos(cuenta: Cuenta): void {
    this.nombre.set(cuenta.nombre ?? '');
    this.sedeId.set(cuenta.geograficaId ? String(cuenta.geograficaId) : '');
  }

  /** Solo lo que cambió; `geograficaId: 0` pide al core quitar la sede. */
  private cambios(existente: Cuenta, nombre: string, sede: number | null): CuentaCambios {
    const cambios: CuentaCambios = { nombre };
    const actual = existente.geograficaId || null;
    if (sede !== actual) {
      cambios.geograficaId = sede ?? 0;
    }
    return cambios;
  }

  private cargarSedes(): void {
    this.service.sedes().subscribe({
      next: (sedes) => this.sedes.set(sedes ?? []),
      error: () => this.errorMessage.set('No se pudieron cargar las sedes.'),
    });
  }

  /**
   * Pide el plan completo. Solo aplica la respuesta del último pedido: una recarga vieja (por
   * ejemplo, la de un grabado que terminó durante un recálculo) no pisa el plan más nuevo.
   * Con `siFormularioVacio` reabre la cuenta solo si nadie empezó a escribir otra mientras tanto.
   */
  private recargar(seleccionar?: number, siFormularioVacio = false): void {
    const carga = ++this.ultimaCarga;
    this.cargando.set(true);
    this.service.cuentas().subscribe({
      next: (cuentas) => {
        if (carga !== this.ultimaCarga) {
          return;
        }
        const ordenadas = [...(cuentas ?? [])].sort((a, b) => a.numeroCuenta - b.numeroCuenta);
        this.cuentas.set(ordenadas);
        this.planCargado.set(true);
        this.cargando.set(false);
        this.focoTrasCargar();
        const cuenta = seleccionar ? ordenadas.find((c) => c.numeroCuenta === seleccionar) : null;
        if (cuenta && (!siFormularioVacio || this.numero() === '')) {
          this.seleccionar(cuenta);
        }
      },
      error: () => {
        if (carga !== this.ultimaCarga) {
          return;
        }
        this.cargando.set(false);
        this.planCargado.set(false);
        this.focoTrasCargar();
        const actual = this.errorMessage();
        this.errorMessage.set(
          actual
            ? `${actual} No se pudo cargar el plan de cuentas.`
            : 'No se pudo cargar el plan de cuentas.',
        );
      },
    });
  }

  private limpiarMensajes(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  /** Muestra el motivo que informa el core (`message`) cuando rechaza una operación. */
  private mensaje(err: unknown, accion: string): string {
    const cuerpo = err instanceof HttpErrorResponse ? err.error : null;
    const motivo = cuerpo?.message ?? cuerpo?.detail;
    return motivo ? `No se pudo ${accion}: ${motivo}` : `No se pudo ${accion}.`;
  }
}
