import {
  ChangeDetectionStrategy,
  Component,
  computed,
  afterNextRender,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AuthService,
  esUsuarioCentral,
  mensajeDeError,
  SalidaConCambios,
} from '@tesoreria/shared-api';
import { BuscadorCuentaContableComponent, CuentaSearchResponse } from '@tesoreria/ui-layout';
import { forkJoin, Observable, Subscription } from 'rxjs';
import {
  AsignacionCuentasService,
  ClaveImputacion,
  CuentaResumen,
  FacultadDisenho,
  ImputacionRequest,
  LectivoOpcion,
  LectivoTotal,
  LectivoTotalImputacion,
  ProductoTipoChequera,
  TipoChequeraDisenho,
} from './asignacion-cuentas.service';

export type EstadoCarga = 'inicial' | 'cargando' | 'listo' | 'error';
export type EstadoFila = 'asignada' | 'sin-cuenta' | 'revisar';

export interface FilaProducto {
  productoId: number;
  nombre: string;
  estado: EstadoFila;
  /** Por qué la fila hay que revisarla; `null` si no hace falta. */
  motivo: string | null;
  /** Asignación vigente del producto (`null` si no tiene fila). */
  imputacion: LectivoTotalImputacion | null;
  numeroCuenta: number | null;
  nombreCuenta: string | null;
  /** Se puede asignar o cambiar la cuenta desde la pantalla. */
  editable: boolean;
}

/** Facultades del lectivo sin repetir (la vista trae una fila por sede), ordenadas por nombre. */
export function facultadesUnicas(filas: readonly FacultadDisenho[]): FacultadDisenho[] {
  const porId = new Map<number, FacultadDisenho>();
  for (const fila of filas) if (!porId.has(fila.facultadId)) porId.set(fila.facultadId, fila);
  return [...porId.values()].sort((a, b) => (a.nombre ?? '').localeCompare(b.nombre ?? '', 'es'));
}

/** Tipos de chequera sin repetir, ordenados por nombre como el combo del escritorio. */
export function tiposUnicos(filas: readonly TipoChequeraDisenho[]): TipoChequeraDisenho[] {
  const porId = new Map<number, TipoChequeraDisenho>();
  for (const fila of filas)
    if (!porId.has(fila.tipoChequeraId)) porId.set(fila.tipoChequeraId, fila);
  return [...porId.values()].sort((a, b) => (a.nombre ?? '').localeCompare(b.nombre ?? '', 'es'));
}

function numeroOrNull(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === '') return null;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
}

/**
 * Cruza los productos del lectivo para el tipo (`lectivototal`) con las asignaciones guardadas,
 * por producto y no por orden, como la grilla del escritorio. Muestra todos los productos, tengan
 * o no pagos. Un producto sin fila o con cuenta nula queda «Sin cuenta»; una cuenta que no está en
 * el plan, una asignación duplicada o un producto que no figura en el tipo quedan para revisar.
 */
export function armarFilas(
  totales: readonly LectivoTotal[],
  productos: readonly ProductoTipoChequera[],
  imputaciones: readonly LectivoTotalImputacion[],
): FilaProducto[] {
  const productoIds = [...new Set(totales.map((total) => total.productoId))].sort((a, b) => a - b);
  return productoIds.map((productoId) => {
    const producto = productos.find((p) => p.productoId === productoId);
    const propias = imputaciones.filter((i) => i.productoId === productoId);
    const imputacion = propias.length === 1 ? propias[0] : null;
    const numeroCuenta = numeroOrNull(imputacion?.numeroCuenta);
    const cuenta = imputacion?.cuenta;
    const nombreCuenta =
      cuenta && numeroOrNull(cuenta.numeroCuenta) === numeroCuenta ? (cuenta.nombre ?? '') : null;
    const base = {
      productoId,
      nombre: producto?.nombre?.trim() || `Producto ${productoId}`,
      imputacion,
      numeroCuenta,
      nombreCuenta,
    };
    if (propias.length > 1) {
      return {
        ...base,
        numeroCuenta: null,
        nombreCuenta: null,
        estado: 'revisar',
        motivo: 'Tiene más de una asignación guardada.',
        editable: false,
      };
    }
    if (!producto) {
      return {
        ...base,
        estado: 'revisar',
        motivo: 'El producto no figura entre los productos del tipo de chequera.',
        editable: false,
      };
    }
    if (numeroCuenta === null) {
      return { ...base, estado: 'sin-cuenta', motivo: null, editable: true };
    }
    if (nombreCuenta === null) {
      return {
        ...base,
        estado: 'revisar',
        motivo: 'La cuenta asignada no está en el plan de cuentas.',
        editable: true,
      };
    }
    return { ...base, estado: 'asignada', motivo: null, editable: true };
  });
}

/** Número y nombre de una cuenta, o «Sin cuenta». */
export function textoCuenta(numero: number | null, nombre: string | null): string {
  if (numero === null) return 'Sin cuenta';
  return nombre ? `${numero} - ${nombre}` : String(numero);
}

interface Contexto extends Omit<ClaveImputacion, 'productoId'> {
  lectivo: string;
  facultad: string;
  tipoChequera: string;
}

/**
 * Asignación de cuentas contables de ingresos (escritorio: Gestión → Ingresos → Asignación de
 * Cuentas Contables). Para un lectivo, facultad y tipo de chequera muestra todos los productos con
 * su cuenta y permite asignarla o reemplazarla de a una. Como Gestión, los catálogos traen todas
 * las sedes y la pantalla es sólo para usuarios de Central; la asignación vale para todas las sedes
 * y no modifica asientos ya generados.
 */
@Component({
  selector: 'app-asignacion-cuentas',
  standalone: true,
  imports: [BuscadorCuentaContableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './asignacion-cuentas.html',
})
export class AsignacionCuentasComponent implements OnInit, SalidaConCambios {
  private readonly api = inject(AsignacionCuentasService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  private readonly editorTitulo = viewChild<ElementRef<HTMLElement>>('editorTitulo');
  private readonly descarteBoton = viewChild<ElementRef<HTMLElement>>('descarteBoton');

  private cargaFacultades: Subscription | null = null;
  private cargaTipos: Subscription | null = null;
  private cargaGrilla: Subscription | null = null;
  /** Guardado respondido que falta comprobar en la lista recargada (sobrevive a Reintentar). */
  private verificacion: { esperado: ImputacionRequest; mensaje: string } | null = null;

  readonly lectivos = signal<LectivoOpcion[]>([]);
  readonly facultades = signal<FacultadDisenho[]>([]);
  readonly tipos = signal<TipoChequeraDisenho[]>([]);
  readonly estadoLectivos = signal<EstadoCarga>('inicial');
  readonly estadoFacultades = signal<EstadoCarga>('inicial');
  readonly estadoTipos = signal<EstadoCarga>('inicial');
  readonly estadoGrilla = signal<EstadoCarga>('inicial');

  readonly lectivoId = signal<number | null>(null);
  readonly facultadId = signal<number | null>(null);
  readonly tipoChequeraId = signal<number | null>(null);

  readonly filas = signal<FilaProducto[]>([]);
  readonly soloSinCuenta = signal(false);
  readonly errorGrilla = signal('');

  /** Producto en edición y la cuenta elegida para él. */
  readonly seleccionada = signal<FilaProducto | null>(null);
  readonly cuentaNueva = signal<CuentaResumen | null>(null);
  readonly buscadorAbierto = signal(false);
  readonly confirmando = signal(false);
  readonly guardando = signal(false);
  readonly errorEdicion = signal('');
  readonly successMessage = signal('');
  /** Hay un cambio de contexto o de producto esperando que se confirme el descarte. */
  readonly pidiendoDescarte = signal(false);
  private descartePendiente: (() => void) | null = null;
  private origenDescarte: HTMLElement | null = null;

  /** Central con la geográfica confirmada: una revalidación de `/me` fallida o incompleta no alcanza. */
  readonly esCentral = computed(() => {
    const usuario = this.auth.currentUserSignal();
    return esUsuarioCentral(usuario) && this.auth.perfilSinVerificar() !== usuario?.userId;
  });

  readonly contador = computed(() => {
    const filas = this.filas();
    return {
      total: filas.length,
      asignadas: filas.filter((f) => f.estado === 'asignada').length,
      sinCuenta: filas.filter((f) => f.estado === 'sin-cuenta').length,
      revisar: filas.filter((f) => f.estado === 'revisar').length,
    };
  });

  readonly filasVisibles = computed(() =>
    this.soloSinCuenta() ? this.filas().filter((f) => f.estado !== 'asignada') : this.filas(),
  );

  readonly contexto = computed<Contexto | null>(() => {
    const lectivoId = this.lectivoId();
    const facultadId = this.facultadId();
    const tipoChequeraId = this.tipoChequeraId();
    if (lectivoId === null || facultadId === null || tipoChequeraId === null) return null;
    return {
      lectivoId,
      facultadId,
      tipoChequeraId,
      lectivo: this.lectivos().find((l) => l.lectivoId === lectivoId)?.nombre ?? String(lectivoId),
      facultad:
        this.facultades().find((f) => f.facultadId === facultadId)?.nombre ?? String(facultadId),
      tipoChequera: this.etiquetaTipo(
        this.tipos().find((t) => t.tipoChequeraId === tipoChequeraId),
        tipoChequeraId,
      ),
    };
  });

  /** Hay otra cuenta elegida que todavía no se guardó. */
  readonly hayCambioPendiente = computed(() => {
    const fila = this.seleccionada();
    const nueva = this.cuentaNueva();
    return fila !== null && nueva !== null && nueva.numeroCuenta !== fila.numeroCuenta;
  });

  readonly puedeGuardar = computed(
    () =>
      this.esCentral() &&
      this.hayCambioPendiente() &&
      this.estadoGrilla() === 'listo' &&
      !this.guardando(),
  );

  readonly textoCuenta = textoCuenta;

  ngOnInit(): void {
    this.cargarLectivos();
  }

  /** Sin sesión (vencida o cerrada) no retiene la salida: el reingreso tiene prioridad. */
  hayCambiosSinGuardar(): boolean {
    if (this.auth.currentUserSignal() === null) return false;
    return this.hayCambioPendiente() || this.guardando();
  }

  etiquetaTipo(tipo: TipoChequeraDisenho | undefined, tipoChequeraId: number): string {
    if (!tipo) return String(tipoChequeraId);
    return tipo.sede?.trim() ? `${tipo.nombre} · ${tipo.sede.trim()}` : tipo.nombre;
  }

  cargarLectivos(): void {
    this.estadoLectivos.set('cargando');
    this.api
      .lectivos()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (lectivos) => {
          this.lectivos.set(lectivos ?? []);
          this.estadoLectivos.set('listo');
          const primero = this.lectivos()[0]?.lectivoId ?? null;
          if (primero !== null) this.aplicarLectivo(primero);
        },
        error: () => this.estadoLectivos.set('error'),
      });
  }

  /**
   * Cambio de combo: con una cuenta elegida sin guardar deja el combo como estaba y pide en la
   * pantalla confirmar el descarte; recién al confirmarlo aplica el valor nuevo.
   */
  cambiarLectivo(select: HTMLSelectElement): void {
    const valor = select.value === '' ? null : Number(select.value);
    select.value = this.lectivoId()?.toString() ?? '';
    this.siDescarta(() => this.aplicarLectivo(valor), select);
  }

  cambiarFacultad(select: HTMLSelectElement): void {
    const valor = select.value === '' ? null : Number(select.value);
    select.value = this.facultadId()?.toString() ?? '';
    this.siDescarta(() => this.aplicarFacultad(valor), select);
  }

  cambiarTipo(select: HTMLSelectElement): void {
    const valor = select.value === '' ? null : Number(select.value);
    select.value = this.tipoChequeraId()?.toString() ?? '';
    this.siDescarta(() => this.aplicarTipo(valor), select);
  }

  /**
   * Ejecuta la acción si no hay cambios pendientes; si los hay, la deja esperando confirmación.
   * `origen` es el control que la pidió: recibe el foco cuando se confirma el descarte.
   */
  private siDescarta(accion: () => void, origen: HTMLElement | null = null): void {
    if (this.guardando()) return;
    if (!this.hayCambioPendiente()) {
      this.descartePendiente = null;
      this.origenDescarte = null;
      this.pidiendoDescarte.set(false);
      accion();
      return;
    }
    this.descartePendiente = accion;
    this.origenDescarte = origen;
    this.pidiendoDescarte.set(true);
    afterNextRender(() => this.descarteBoton()?.nativeElement.focus(), {
      injector: this.injector,
    });
  }

  confirmarDescarte(): void {
    const accion = this.descartePendiente;
    const origen = this.origenDescarte;
    this.descartePendiente = null;
    this.origenDescarte = null;
    this.pidiendoDescarte.set(false);
    if (!accion || this.guardando()) return;
    this.cuentaNueva.set(null);
    accion();
    if (origen) afterNextRender(() => origen.focus(), { injector: this.injector });
  }

  private enfocarEditor(): void {
    afterNextRender(() => this.editorTitulo()?.nativeElement.focus(), { injector: this.injector });
  }

  cancelarDescarte(): void {
    this.descartePendiente = null;
    this.origenDescarte = null;
    this.pidiendoDescarte.set(false);
    this.enfocarEditor();
  }

  private aplicarLectivo(lectivoId: number | null): void {
    this.cargaFacultades?.unsubscribe();
    this.lectivoId.set(lectivoId);
    this.facultades.set([]);
    this.estadoFacultades.set('inicial');
    this.aplicarFacultad(null);
    if (lectivoId !== null) this.cargarFacultades();
  }

  cargarFacultades(): void {
    const lectivoId = this.lectivoId();
    this.cargaFacultades?.unsubscribe();
    if (lectivoId === null) return;
    this.estadoFacultades.set('cargando');
    this.cargaFacultades = this.api
      .facultades(lectivoId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (facultades) => {
          this.facultades.set(facultadesUnicas(facultades ?? []));
          this.estadoFacultades.set('listo');
        },
        error: () => this.estadoFacultades.set('error'),
      });
  }

  private aplicarFacultad(facultadId: number | null): void {
    this.facultadId.set(facultadId);
    this.tipos.set([]);
    this.estadoTipos.set('inicial');
    this.cargaTipos?.unsubscribe();
    this.aplicarTipo(null);
    if (facultadId !== null) this.cargarTipos();
  }

  cargarTipos(): void {
    const lectivoId = this.lectivoId();
    const facultadId = this.facultadId();
    this.cargaTipos?.unsubscribe();
    if (lectivoId === null || facultadId === null) return;
    this.estadoTipos.set('cargando');
    this.cargaTipos = this.api
      .tiposChequera(facultadId, lectivoId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (tipos) => {
          this.tipos.set(tiposUnicos(tipos ?? []));
          this.estadoTipos.set('listo');
        },
        error: () => this.estadoTipos.set('error'),
      });
  }

  private aplicarTipo(tipoChequeraId: number | null): void {
    this.tipoChequeraId.set(tipoChequeraId);
    this.verificacion = null;
    this.cerrarEditor();
    this.successMessage.set('');
    this.cargaGrilla?.unsubscribe();
    this.filas.set([]);
    this.errorGrilla.set('');
    this.estadoGrilla.set('inicial');
    if (tipoChequeraId !== null) this.cargarGrilla();
  }

  /**
   * Lee totales, productos y asignaciones del tipo. Si cualquiera de las tres falla no muestra una
   * grilla parcial. Una lectura nueva descarta la anterior para que no pise otro contexto.
   */
  cargarGrilla(alTerminar?: (ok: boolean) => void): void {
    const contexto = this.contexto();
    this.cargaGrilla?.unsubscribe();
    if (contexto === null) return;
    const { facultadId, lectivoId, tipoChequeraId } = contexto;
    this.estadoGrilla.set('cargando');
    this.errorGrilla.set('');
    this.cargaGrilla = forkJoin({
      totales: this.api.totales(facultadId, lectivoId, tipoChequeraId),
      productos: this.api.productos(facultadId, lectivoId, tipoChequeraId),
      imputaciones: this.api.imputaciones(facultadId, lectivoId, tipoChequeraId),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ totales, productos, imputaciones }) => {
          this.filas.set(armarFilas(totales ?? [], productos ?? [], imputaciones ?? []));
          this.estadoGrilla.set('listo');
          this.verificarGuardado();
          alTerminar?.(true);
        },
        error: (err) => {
          this.filas.set([]);
          this.estadoGrilla.set('error');
          const lectura = mensajeDeError(
            err,
            'No se pudieron leer los productos y sus cuentas para este tipo.',
          );
          this.errorGrilla.set(
            this.verificacion
              ? `${lectura} El servidor respondió el guardado, pero falta verificarlo en la lista: usá Reintentar.`
              : lectura,
          );
          alTerminar?.(false);
        },
      });
  }

  setSoloSinCuenta(valor: boolean): void {
    this.soloSinCuenta.set(valor);
  }

  editar(fila: FilaProducto): void {
    if (!fila.editable || !this.esCentral() || this.guardando()) return;
    if (this.seleccionada()?.productoId === fila.productoId) {
      this.enfocarEditor();
      return;
    }
    this.siDescarta(() => this.abrirEditor(fila));
  }

  private abrirEditor(fila: FilaProducto): void {
    if (!this.esCentral()) return;
    this.seleccionada.set(fila);
    this.cuentaNueva.set(null);
    this.confirmando.set(false);
    this.errorEdicion.set('');
    this.successMessage.set('');
    this.enfocarEditor();
  }

  abrirBuscador(): void {
    if (this.guardando()) return;
    this.confirmando.set(false);
    this.buscadorAbierto.set(true);
  }

  elegirCuenta(cuenta: CuentaSearchResponse): void {
    const numeroCuenta = numeroOrNull(cuenta?.numeroCuenta);
    if (numeroCuenta === null || !Number.isSafeInteger(numeroCuenta) || numeroCuenta <= 0) {
      this.errorEdicion.set('La cuenta elegida no tiene un número válido. Elegí otra.');
      return;
    }
    this.cuentaNueva.set({ numeroCuenta, nombre: cuenta.nombre });
    this.errorEdicion.set('');
  }

  cerrarBuscador(): void {
    this.buscadorAbierto.set(false);
  }

  pedirConfirmacion(): void {
    if (!this.puedeGuardar()) return;
    this.errorEdicion.set('');
    this.confirmando.set(true);
  }

  volverAEditar(): void {
    if (this.guardando()) return;
    this.confirmando.set(false);
  }

  cancelar(): void {
    if (this.guardando()) return;
    this.cerrarEditor();
  }

  private cerrarEditor(): void {
    this.descartePendiente = null;
    this.origenDescarte = null;
    this.pidiendoDescarte.set(false);
    this.seleccionada.set(null);
    this.cuentaNueva.set(null);
    this.confirmando.set(false);
    this.buscadorAbierto.set(false);
    this.errorEdicion.set('');
  }

  /**
   * Guarda como el escritorio: relee la asignación del producto y, si no tiene, la da de alta
   * (POST); si tiene, reemplaza la cuenta en esa fila (PUT). Si lo leído ya no es lo que se mostró
   * (otro usuario la cambió), no escribe y recarga la grilla. Después de guardar relee la grilla.
   */
  confirmar(): void {
    const fila = this.seleccionada();
    const nueva = this.cuentaNueva();
    const contexto = this.contexto();
    if (!this.esCentral()) {
      this.errorEdicion.set('Sólo los usuarios de Central pueden asignar cuentas.');
      return;
    }
    if (!this.puedeGuardar() || !this.confirmando() || !fila || !nueva || !contexto) return;
    const clave: ClaveImputacion = {
      facultadId: contexto.facultadId,
      lectivoId: contexto.lectivoId,
      tipoChequeraId: contexto.tipoChequeraId,
      productoId: fila.productoId,
    };
    const request: ImputacionRequest = { ...clave, numeroCuenta: nueva.numeroCuenta };
    this.guardando.set(true);
    this.errorEdicion.set('');
    this.api
      .imputacion(clave)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (vigente) => {
          const mostrada = fila.imputacion;
          const igual =
            vigente === null
              ? mostrada === null
              : mostrada !== null &&
                vigente.lectivoTotalImputacionId === mostrada.lectivoTotalImputacionId &&
                numeroOrNull(vigente.numeroCuenta) === fila.numeroCuenta;
          if (!igual) {
            this.terminarConRecarga(
              'La asignación de este producto cambió mientras la editabas. Se recargó la lista: revisala y volvé a elegir la cuenta.',
              false,
            );
            return;
          }
          this.escribir(vigente, request, fila.nombre);
        },
        error: (err) => {
          this.guardando.set(false);
          this.errorEdicion.set(
            mensajeDeError(err, 'No se pudo leer la asignación actual. No se guardó nada.'),
          );
        },
      });
  }

  private escribir(
    vigente: LectivoTotalImputacion | null,
    request: ImputacionRequest,
    producto: string,
  ): void {
    if (!this.esCentral()) {
      this.guardando.set(false);
      this.errorEdicion.set(
        'Sólo los usuarios de Central pueden asignar cuentas. No se guardó nada.',
      );
      return;
    }
    const escritura: Observable<LectivoTotalImputacion> =
      vigente === null
        ? this.api.agregar(request)
        : this.api.modificar(vigente.lectivoTotalImputacionId, {
            ...request,
            lectivoTotalImputacionId: vigente.lectivoTotalImputacionId,
          });
    escritura.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (guardada) => {
        const ok =
          guardada != null &&
          guardada.lectivoTotalImputacionId != null &&
          numeroOrNull(guardada.numeroCuenta) === request.numeroCuenta;
        this.terminarConRecarga(
          ok
            ? `Se asignó la cuenta ${request.numeroCuenta} al producto ${producto}.`
            : 'El servidor no confirmó la asignación. Se recargó la lista: verificá la cuenta del producto antes de reintentar.',
          ok,
          request,
        );
      },
      error: (err) =>
        this.terminarConRecarga(
          `${mensajeDeError(err, 'No se pudo guardar la asignación.')} Se recargó la lista: verificá la cuenta del producto antes de reintentar.`,
          false,
        ),
    });
  }

  /** Cierra la edición, relee la grilla y avisa el resultado; nunca reintenta la escritura. */
  private terminarConRecarga(
    mensaje: string,
    exito: boolean,
    esperado: ImputacionRequest | null = null,
  ): void {
    this.guardando.set(false);
    this.cerrarEditor();
    this.verificacion = exito && esperado ? { esperado, mensaje } : null;
    this.cargarGrilla((recargada) => {
      if (!exito) {
        this.errorGrilla.set(recargada ? mensaje : `${mensaje} ${this.errorGrilla()}`);
      }
    });
  }

  /** Anuncia el guardado sólo cuando la lista recargada muestra la cuenta enviada. */
  private verificarGuardado(): void {
    const pendiente = this.verificacion;
    if (!pendiente) return;
    this.verificacion = null;
    const fila = this.filas().find((f) => f.productoId === pendiente.esperado.productoId);
    if (fila?.estado !== 'asignada' || fila.numeroCuenta !== pendiente.esperado.numeroCuenta) {
      this.errorGrilla.set(
        'El servidor respondió el guardado, pero la lista recargada muestra otra cuenta para el producto. Verificá la asignación antes de reintentar.',
      );
      return;
    }
    this.successMessage.set(pendiente.mensaje);
  }
}
