import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterModule } from '@angular/router';
import { PermisoDirective } from '@tesoreria/ui-layout';
import { Subscription, forkJoin, timer } from 'rxjs';
import { EmisionService } from '../data-access/emision.service';
import { EnvioService } from '../envio/data-access/envio.service';
import {
  EnvioFacultadOpcion,
  EnvioLectivoOpcion,
  EnvioSedeOpcion,
} from '../envio/models/envio.models';
import { FacultadSedeBorradorResumen } from '../models/emision.models';
import { ProcesosService } from './data-access/procesos.service';
import {
  Proceso,
  ProcesoDetalle,
  ProcesoParRequest,
  clavePar,
  etiquetaEstado,
  procesoTerminado,
} from './models/procesos.models';

const POLLING_MS = 2000;

/**
 * Emisión y envío por lote: por cada facultad y sede seleccionada, emite los borradores abiertos,
 * extiende los débitos y envía las chequeras no enviadas. Los pares distintos corren en paralelo;
 * el mismo par queda bloqueado hasta terminar.
 */
@Component({
  selector: 'app-procesos-chequeras',
  standalone: true,
  imports: [RouterModule, PermisoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './procesos.html',
})
export class ProcesosComponent implements OnInit, OnDestroy {
  private readonly procesos = inject(ProcesosService);
  private readonly emision = inject(EmisionService);
  private readonly envio = inject(EnvioService);
  private polling?: Subscription;

  readonly lectivos = signal<EnvioLectivoOpcion[]>([]);
  readonly sedes = signal<EnvioSedeOpcion[]>([]);
  readonly facultades = signal<EnvioFacultadOpcion[]>([]);
  readonly lectivoId = signal<number | null>(null);
  readonly pares = signal<FacultadSedeBorradorResumen[]>([]);
  readonly seleccion = signal<ReadonlySet<string>>(new Set<string>());
  readonly soloNoEnviadas = signal(true);
  readonly codigoBarras = signal(false);
  readonly cargando = signal(false);
  readonly iniciando = signal(false);
  readonly error = signal<string | null>(null);
  readonly aviso = signal<string | null>(null);
  readonly detalles = signal<ProcesoDetalle[]>([]);

  readonly totalBorradores = computed(() =>
    this.pares()
      .filter((par) => this.seleccion().has(clavePar(par.facultadId, par.geograficaId)))
      .reduce((total, par) => total + par.cantidad, 0),
  );
  readonly puedeIniciar = computed(
    () => this.lectivoId() !== null && this.seleccion().size > 0 && !this.iniciando(),
  );
  readonly activos = computed(
    () => this.detalles().filter((detalle) => !procesoTerminado(detalle.proceso)).length,
  );
  readonly todosSeleccionados = computed(
    () => this.pares().length > 0 && this.seleccion().size === this.pares().length,
  );

  ngOnInit(): void {
    this.envio.lectivos().subscribe({
      next: (lectivos) => {
        this.lectivos.set(lectivos);
        if (lectivos.length > 0) {
          this.cambiarLectivo(lectivos[0].lectivoId);
        }
      },
      error: (err) => this.error.set(this.mensaje(err, 'No se pudieron cargar los lectivos.')),
    });
    this.envio.sedes().subscribe({
      next: (sedes) => this.sedes.set(sedes),
      error: () => this.sedes.set([]),
    });
    this.envio.facultades().subscribe({
      next: (facultades) => this.facultades.set(facultades),
      error: () => this.facultades.set([]),
    });
  }

  ngOnDestroy(): void {
    this.polling?.unsubscribe();
  }

  cambiarLectivo(valor: string | number | null): void {
    const lectivoId = valor === null || valor === '' ? null : Number(valor);
    this.lectivoId.set(lectivoId);
    this.seleccion.set(new Set<string>());
    this.pares.set([]);
    this.detalles.set([]);
    this.aviso.set(null);
    this.error.set(null);
    this.polling?.unsubscribe();
    if (lectivoId === null) {
      return;
    }
    this.cargar(lectivoId);
  }

  alternar(par: FacultadSedeBorradorResumen): void {
    const clave = clavePar(par.facultadId, par.geograficaId);
    const seleccion = new Set(this.seleccion());
    if (seleccion.has(clave)) {
      seleccion.delete(clave);
    } else {
      seleccion.add(clave);
    }
    this.seleccion.set(seleccion);
  }

  seleccionado(par: FacultadSedeBorradorResumen): boolean {
    return this.seleccion().has(clavePar(par.facultadId, par.geograficaId));
  }

  alternarTodos(): void {
    if (this.todosSeleccionados()) {
      this.seleccion.set(new Set<string>());
      return;
    }
    this.seleccion.set(
      new Set(this.pares().map((par) => clavePar(par.facultadId, par.geograficaId))),
    );
  }

  iniciar(): void {
    const lectivoId = this.lectivoId();
    if (lectivoId === null || this.seleccion().size === 0) {
      return;
    }
    const pares: ProcesoParRequest[] = this.pares()
      .filter((par) => this.seleccion().has(clavePar(par.facultadId, par.geograficaId)))
      .map((par) => ({ facultadId: par.facultadId, geograficaId: par.geograficaId }));
    const total = this.totalBorradores();
    const confirmado = window.confirm(
      `Se van a emitir ${total} borradores de ${pares.length} ` +
        `${pares.length === 1 ? 'unidad académica y sede' : 'unidades académicas y sedes'} y luego ` +
        'se extenderán los débitos y se enviarán las chequeras no enviadas de cada alcance. ¿Continuar?',
    );
    if (!confirmado) {
      return;
    }
    this.iniciando.set(true);
    this.error.set(null);
    this.aviso.set(null);
    this.procesos
      .iniciar({
        lectivoId,
        pares,
        soloNoEnviadas: this.soloNoEnviadas(),
        codigoBarras: this.codigoBarras(),
      })
      .subscribe({
        next: (creados) => {
          this.iniciando.set(false);
          this.aviso.set(
            `${creados.length} ${creados.length === 1 ? 'proceso iniciado' : 'procesos iniciados'}.`,
          );
          this.refrescar(creados.map((proceso) => proceso.procesoId));
          this.iniciarPolling();
        },
        error: (err) => {
          this.iniciando.set(false);
          this.error.set(this.mensaje(err, 'No se pudieron iniciar los procesos.'));
        },
      });
  }

  cancelar(proceso: Proceso): void {
    if (!window.confirm(`¿Cancelar el proceso de la facultad ${proceso.facultadId}?`)) {
      return;
    }
    this.procesos.cancelar(proceso.procesoId).subscribe({
      next: () => this.refrescar([proceso.procesoId]),
      error: (err) => this.error.set(this.mensaje(err, 'No se pudo cancelar el proceso.')),
    });
  }

  reanudar(proceso: Proceso): void {
    this.procesos.reanudar(proceso.procesoId).subscribe({
      next: () => {
        this.aviso.set(`Proceso ${proceso.procesoId} reanudado.`);
        this.refrescar([proceso.procesoId]);
        this.iniciarPolling();
      },
      error: (err) => this.error.set(this.mensaje(err, 'No se pudo reanudar el proceso.')),
    });
  }

  nombreFacultad(facultadId: number): string {
    const nombre = this.facultades().find((facultad) => facultad.facultadId === facultadId)?.nombre;
    return nombre ?? `Facultad ${facultadId}`;
  }

  nombreSede(geograficaId: number): string {
    const nombre = this.sedes().find((sede) => sede.geograficaId === geograficaId)?.nombre;
    return nombre ?? `Sede ${geograficaId}`;
  }

  etiqueta(estado: Proceso['estado']): string {
    return etiquetaEstado(estado);
  }

  terminado(proceso: Proceso): boolean {
    return procesoTerminado(proceso);
  }

  private cargar(lectivoId: number): void {
    this.cargando.set(true);
    this.emision.resumenBorradores(lectivoId).subscribe({
      next: (pares) => {
        if (this.lectivoId() !== lectivoId) {
          return;
        }
        this.pares.set(pares);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(this.mensaje(err, 'No se pudieron cargar los borradores abiertos.'));
      },
    });
    this.procesos.historial(lectivoId).subscribe({
      next: (procesos) => {
        if (this.lectivoId() !== lectivoId) {
          return;
        }
        this.detalles.set(
          procesos.map((proceso) => ({
            proceso,
            estadoEmision: null,
            estadoDebitos: null,
            estadoMailing: null,
          })),
        );
        const activos = procesos
          .filter((proceso) => !procesoTerminado(proceso))
          .map((proceso) => proceso.procesoId);
        if (activos.length > 0) {
          this.refrescar(activos);
          this.iniciarPolling();
        }
      },
      error: () => this.detalles.set([]),
    });
  }

  private refrescar(ids: number[]): void {
    if (ids.length === 0) {
      return;
    }
    forkJoin(ids.map((id) => this.procesos.detalle(id))).subscribe({
      next: (nuevos) => {
        const porId = new Map(this.detalles().map((detalle) => [detalle.proceso.procesoId, detalle]));
        nuevos.forEach((detalle) => porId.set(detalle.proceso.procesoId, detalle));
        this.detalles.set(
          [...porId.values()].sort((a, b) => a.proceso.procesoId - b.proceso.procesoId),
        );
      },
      error: () => {
        /* el próximo tick reintenta */
      },
    });
  }

  private iniciarPolling(): void {
    if (this.polling && !this.polling.closed) {
      return;
    }
    this.polling = timer(0, POLLING_MS).subscribe(() => {
      const ids = this.detalles()
        .filter((detalle) => !procesoTerminado(detalle.proceso))
        .map((detalle) => detalle.proceso.procesoId);
      if (ids.length === 0) {
        this.polling?.unsubscribe();
        return;
      }
      this.refrescar(ids);
    });
  }

  private mensaje(err: unknown, fallback: string): string {
    const cuerpo = (err as { error?: { mensaje?: string; message?: string } })?.error;
    return cuerpo?.mensaje ?? cuerpo?.message ?? fallback;
  }
}
