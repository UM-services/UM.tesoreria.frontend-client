import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { AuthService, resolverSedeSeleccionada } from '@tesoreria/shared-api';
import { PermisoDirective } from '@tesoreria/ui-layout';
import { Subscription, switchMap, takeWhile, timer } from 'rxjs';
import { descargarBlob } from '../../cobranzas/shared/descarga-archivo';
import { EntregaService } from '../data-access/entrega.service';
import {
  SIN_CUOTAS_ADEUDADAS,
  mensajeImpresionBorrador,
  sinCuotasAdeudadas,
} from '../data-access/impresion-borrador';
import { GeneracionService } from './data-access/generacion.service';
import {
  GeneracionClaseOpcion,
  GeneracionFacultadOpcion,
  GeneracionFiltro,
  GeneracionJob,
  GeneracionJobTarea,
  GeneracionLectivoOpcion,
  GeneracionPadronItem,
  GeneracionSedeOpcion,
  etiquetaEtapa,
  jobFinalizado,
  numeroChequera,
} from './models/generacion.models';

const POLLING_MS = 1500;

/**
 * Generación masiva de borradores sobre las chequeras de una facultad y sede (etapa BORRADORES) y
 * emisión previa al envío (etapa EMISION). El job corre en el core y el front consulta el avance.
 */
@Component({
  selector: 'app-generacion-borradores',
  standalone: true,
  imports: [RouterModule, PermisoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './generacion.html',
})
export class GeneracionBorradoresComponent implements OnInit, OnDestroy {
  private readonly servicio = inject(GeneracionService);
  private readonly entrega = inject(EntregaService);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private polling?: Subscription;

  readonly lectivos = signal<GeneracionLectivoOpcion[]>([]);
  readonly sedes = signal<GeneracionSedeOpcion[]>([]);
  readonly facultades = signal<GeneracionFacultadOpcion[]>([]);
  readonly clases = signal<GeneracionClaseOpcion[]>([]);

  readonly lectivoId = signal<number | null>(null);
  private readonly sedeManual = signal<number | null>(null);
  readonly sedeId = computed(() =>
    resolverSedeSeleccionada(this.auth.currentUserSignal(), this.sedes(), this.sedeManual(), false),
  );
  readonly facultadId = signal<number | null>(null);
  readonly claseId = signal<number | null>(null);
  readonly soloNoEnviadas = signal(true);

  readonly filas = signal<GeneracionPadronItem[]>([]);
  readonly seleccion = signal<ReadonlySet<number>>(new Set<number>());
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly aviso = signal<string | null>(null);

  readonly job = signal<GeneracionJob | null>(null);
  readonly tareas = signal<GeneracionJobTarea[]>([]);
  readonly seleccionBorradores = signal<ReadonlySet<number>>(new Set<number>());
  readonly imprimiendo = signal<number | null>(null);

  readonly forzarDeuda = signal(false);
  readonly motivoOverride = signal('');

  readonly puedeBuscar = computed(
    () => this.lectivoId() !== null && this.sedeId() !== null && this.facultadId() !== null,
  );
  readonly enCurso = computed(() => {
    const job = this.job();
    return job !== null && !jobFinalizado(job);
  });
  readonly tituloJob = computed(() => etiquetaEtapa(this.job()?.etapa ?? null));
  readonly borradores = computed(() =>
    this.tareas().filter(
      (tarea) =>
        tarea.borradorId !== null &&
        (tarea.estado === 'BORRADOR_CREADO' || tarea.estado === 'BORRADOR_REUTILIZADO'),
    ),
  );
  readonly omitidas = computed(() => this.tareas().filter((tarea) => tarea.estado === 'OMITIDA'));
  readonly errores = computed(() => this.tareas().filter((tarea) => tarea.estado === 'ERROR'));

  ngOnInit(): void {
    this.auth.whenPerfilListo().subscribe(() => this.cargarCatalogos());
  }

  ngOnDestroy(): void {
    this.polling?.unsubscribe();
  }

  cambiarLectivo(valor: string): void {
    this.lectivoId.set(Number(valor));
    this.limpiarPadron();
  }

  cambiarSede(valor: string): void {
    this.sedeManual.set(Number(valor));
    this.limpiarPadron();
  }

  cambiarFacultad(valor: string): void {
    this.facultadId.set(Number(valor));
    this.limpiarPadron();
  }

  cambiarClase(valor: string): void {
    this.claseId.set(valor ? Number(valor) : null);
    this.limpiarPadron();
  }

  buscar(): void {
    if (!this.puedeBuscar()) {
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.aviso.set(null);
    this.servicio.preview(this.filtro()).subscribe({
      next: (filas) => {
        this.filas.set(filas);
        this.seleccion.set(new Set<number>());
        this.cargando.set(false);
      },
      error: (error) => {
        this.error.set(this.mensaje(error, 'No se pudo consultar el padrón de chequeras.'));
        this.cargando.set(false);
      },
    });
  }

  estaSeleccionada(fila: GeneracionPadronItem): boolean {
    return this.seleccion().has(fila.chequeraId);
  }

  toggleFila(fila: GeneracionPadronItem): void {
    this.seleccion.update((actual) => {
      const seleccion = new Set(actual);
      if (seleccion.has(fila.chequeraId)) {
        seleccion.delete(fila.chequeraId);
      } else {
        seleccion.add(fila.chequeraId);
      }
      return seleccion;
    });
  }

  toggleTodas(marcar: boolean): void {
    this.seleccion.set(marcar ? new Set(this.filas().map((fila) => fila.chequeraId)) : new Set());
  }

  invertir(): void {
    this.seleccion.update((actual) => {
      const seleccion = new Set<number>();
      for (const fila of this.filas()) {
        if (!actual.has(fila.chequeraId)) {
          seleccion.add(fila.chequeraId);
        }
      }
      return seleccion;
    });
  }

  generarBorradores(): void {
    const cantidad = this.seleccion().size > 0 ? this.seleccion().size : this.filas().length;
    if (cantidad === 0) {
      return;
    }
    const confirmado = globalThis.confirm(
      `Se van a generar ${cantidad} borradores sobre las chequeras seleccionadas. ` +
        'No modifica las chequeras hasta que los emitas. ¿Continuar?',
    );
    if (!confirmado) {
      return;
    }
    this.aviso.set(null);
    this.error.set(null);
    this.servicio.iniciarBorradores(this.filtro()).subscribe({
      next: (job) => this.seguirJob(job),
      error: (error) => this.error.set(this.mensaje(error, 'No se pudo iniciar la generación.')),
    });
  }

  emitir(): void {
    const job = this.job();
    if (!job) {
      return;
    }
    const seleccionados = [...this.seleccionBorradores()];
    const cantidad = seleccionados.length > 0 ? seleccionados.length : this.borradores().length;
    if (cantidad === 0) {
      return;
    }
    if (this.forzarDeuda() && this.motivoOverride().trim().length === 0) {
      this.error.set('Indicá el motivo para forzar la emisión con deuda excedida.');
      return;
    }
    const confirmado = globalThis.confirm(
      `Se van a emitir ${cantidad} chequeras. Se regeneran cuotas, totales, alternativas y débitos, ` +
        'y las series quedan como NO enviadas. ¿Continuar?',
    );
    if (!confirmado) {
      return;
    }
    this.aviso.set(null);
    this.error.set(null);
    this.servicio
      .iniciarEmision(job.jobId, {
        borradorIds: seleccionados.length > 0 ? seleccionados : null,
        forzarDeuda: this.forzarDeuda(),
        motivoOverride: this.forzarDeuda() ? this.motivoOverride().trim() : null,
      })
      .subscribe({
        next: (nuevo) => {
          this.seleccionBorradores.set(new Set<number>());
          this.seguirJob(nuevo);
        },
        error: (error) => this.error.set(this.mensaje(error, 'No se pudo iniciar la emisión.')),
      });
  }

  toggleBorrador(borradorId: number): void {
    this.seleccionBorradores.update((actual) => {
      const seleccion = new Set(actual);
      if (seleccion.has(borradorId)) {
        seleccion.delete(borradorId);
      } else {
        seleccion.add(borradorId);
      }
      return seleccion;
    });
  }

  imprimir(borradorId: number): void {
    this.imprimiendo.set(borradorId);
    this.entrega.descargarBorrador(borradorId).subscribe({
      next: (respuesta) => {
        this.imprimiendo.set(null);
        if (sinCuotasAdeudadas(respuesta)) {
          this.aviso.set(SIN_CUOTAS_ADEUDADAS);
          return;
        }
        descargarBlob(
          respuesta.body!,
          `borrador-chequera-${borradorId}.pdf`,
          respuesta.headers.get('Content-Disposition'),
        );
      },
      error: (error) => {
        this.error.set(
          mensajeImpresionBorrador(error, this.mensaje(error, 'No se pudo imprimir.')),
        );
        this.imprimiendo.set(null);
      },
    });
  }

  cancelar(): void {
    const job = this.job();
    if (!job) {
      return;
    }
    this.servicio.cancelar(job.jobId).subscribe({
      next: (actualizado) => this.job.set(actualizado),
      error: (error) => this.error.set(this.mensaje(error, 'No se pudo cancelar el proceso.')),
    });
  }

  documento(fila: GeneracionPadronItem): string {
    return `${fila.personaId}.${fila.documentoId}`;
  }

  numero(fila: GeneracionPadronItem): string {
    return numeroChequera(fila);
  }

  numeroTarea(tarea: GeneracionJobTarea): string {
    return `${tarea.facultadId}/${tarea.tipoChequeraId}/${tarea.chequeraSerieId ?? 'nueva'}`;
  }

  private filtro(): GeneracionFiltro {
    return {
      lectivoId: this.lectivoId()!,
      facultadId: this.facultadId()!,
      geograficaId: this.sedeId()!,
      claseChequeraId: this.claseId(),
      tipoChequeraId: null,
      soloNoEnviadas: this.soloNoEnviadas(),
      chequeraSerieIds: this.seleccion().size > 0 ? [...this.seleccion()] : null,
    };
  }

  private limpiarPadron(): void {
    this.filas.set([]);
    this.seleccion.set(new Set<number>());
    this.aviso.set(null);
    this.error.set(null);
  }

  private seguirJob(job: GeneracionJob): void {
    this.polling?.unsubscribe();
    this.job.set(job);
    this.tareas.set([]);
    this.polling = timer(0, POLLING_MS)
      .pipe(
        switchMap(() => this.servicio.job(job.jobId)),
        takeWhile((detalle) => !jobFinalizado(detalle.job), true),
      )
      .subscribe({
        next: (detalle) => {
          this.job.set(detalle.job);
          this.tareas.set(detalle.tareas);
          if (jobFinalizado(detalle.job)) {
            this.cerrarJob(detalle.job);
          }
        },
        error: (error) => this.error.set(this.mensaje(error, 'No se pudo consultar el avance.')),
      });
  }

  private cerrarJob(job: GeneracionJob): void {
    if (job.estado === 'CANCELADO') {
      this.aviso.set(`Proceso ${job.jobId} cancelado.`);
      return;
    }
    if (job.estado === 'ERROR') {
      this.error.set(job.mensaje ?? `El proceso ${job.jobId} terminó con error.`);
      return;
    }
    this.aviso.set(
      `${etiquetaEtapa(job.etapa)} terminada: ${job.tareasOk} ok, ` +
        `${job.tareasOmitidas} omitidas y ${job.tareasError} con error.`,
    );
    if (job.etapa === 'EMISION') {
      this.filas.set([]);
      this.seleccion.set(new Set<number>());
    }
  }

  private cargarCatalogos(): void {
    this.servicio.lectivos().subscribe({
      next: (lectivos) => {
        this.lectivos.set(lectivos);
        if (lectivos.length > 0) {
          this.lectivoId.set(lectivos[0].lectivoId);
        }
        this.aplicarParametros();
      },
      error: (error) => this.error.set(this.mensaje(error, 'No se pudieron cargar los lectivos.')),
    });
    this.servicio.sedes().subscribe({
      next: (sedes) => {
        this.sedes.set(sedes);
        this.aplicarParametros();
      },
      error: (error) => this.error.set(this.mensaje(error, 'No se pudieron cargar las sedes.')),
    });
    this.servicio.facultades().subscribe({
      next: (facultades) => {
        this.facultades.set(facultades);
        if (facultades.length > 0) {
          this.facultadId.set(facultades[0].facultadId);
        }
        this.aplicarParametros();
      },
      error: (error) =>
        this.error.set(this.mensaje(error, 'No se pudieron cargar las unidades académicas.')),
    });
    this.servicio.clases().subscribe({
      next: (clases) => this.clases.set(clases),
      error: (error) => this.error.set(this.mensaje(error, 'No se pudieron cargar las clases.')),
    });
  }

  /** Prefiltro cuando se llega desde el envío masivo. */
  private aplicarParametros(): void {
    const params = this.route.snapshot.queryParamMap;
    const lectivo = Number(params.get('lectivo'));
    if (Number.isFinite(lectivo) && this.lectivos().some((item) => item.lectivoId === lectivo)) {
      this.lectivoId.set(lectivo);
    }
    const sede = Number(params.get('sede'));
    if (Number.isFinite(sede) && this.sedes().some((item) => item.geograficaId === sede)) {
      this.sedeManual.set(sede);
    }
    const facultad = Number(params.get('facultad'));
    if (
      Number.isFinite(facultad) &&
      this.facultades().some((item) => item.facultadId === facultad)
    ) {
      this.facultadId.set(facultad);
    }
  }

  private mensaje(error: unknown, porDefecto: string): string {
    const detalle = (error as { error?: { mensaje?: string; message?: string } })?.error;
    return detalle?.mensaje ?? detalle?.message ?? porDefecto;
  }
}
