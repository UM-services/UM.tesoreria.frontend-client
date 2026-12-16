import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService, resolverSedeSeleccionada } from '@tesoreria/shared-api';
import { forkJoin, switchMap } from 'rxjs';
import { ChequeraPago, ChequeraSerie } from '../../cobranzas/models/chequera-consulta.models';
import { ChequeraSedeService } from '../data-access/chequera-sede.service';
import { FacultadOpcion, SedeOpcion, TipoChequeraOpcion } from '../models/chequera-sede.models';

@Component({
  selector: 'app-eliminacion-chequera',
  standalone: true,
  imports: [RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './eliminacion-chequera.html',
})
export class EliminacionChequeraComponent implements OnInit {
  private readonly servicio = inject(ChequeraSedeService);
  private readonly auth = inject(AuthService);

  readonly facultades = signal<FacultadOpcion[]>([]);
  readonly sedes = signal<SedeOpcion[]>([]);
  readonly tipos = signal<TipoChequeraOpcion[]>([]);
  readonly facultadId = signal<number | null>(null);
  private readonly sedeManual = signal<number | null>(null);
  readonly geograficaId = computed(() =>
    resolverSedeSeleccionada(this.auth.currentUserSignal(), this.sedes(), this.sedeManual(), false),
  );
  readonly tipoChequeraId = signal<number | null>(null);
  readonly numero = signal('');
  readonly series = signal<ChequeraSerie[]>([]);
  readonly seleccionada = signal<ChequeraSerie | null>(null);
  readonly pagos = signal<ChequeraPago[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly aviso = signal<string | null>(null);

  readonly tienePagos = computed(() => this.pagos().length > 0);
  readonly puedeEliminar = computed(
    () => this.seleccionada() !== null && !this.tienePagos() && !this.cargando(),
  );
  readonly puedeDesasignar = computed(() => this.seleccionada() !== null && !this.cargando());

  ngOnInit(): void {
    this.cargando.set(true);
    this.auth
      .whenPerfilListo()
      .pipe(
        switchMap(() =>
          forkJoin({ facultades: this.servicio.facultades(), sedes: this.servicio.sedes() }),
        ),
      )
      .subscribe({
        next: ({ facultades, sedes }) => {
          this.facultades.set(facultades);
          this.sedes.set(sedes);
          this.facultadId.set(facultades[0]?.facultadId ?? null);
          this.cargando.set(false);
          this.cargarTipos();
        },
        error: (error) => {
          this.error.set(this.mensaje(error));
          this.cargando.set(false);
        },
      });
  }

  cambiarFacultad(valor: string): void {
    const id = Number(valor);
    this.facultadId.set(Number.isFinite(id) && id > 0 ? id : null);
    this.tipoChequeraId.set(null);
    this.limpiarResultados();
    this.cargarTipos();
  }

  cambiarSede(valor: string): void {
    const id = Number(valor);
    this.sedeManual.set(Number.isFinite(id) && id > 0 ? id : null);
    this.tipoChequeraId.set(null);
    this.limpiarResultados();
    this.cargarTipos();
  }

  cambiarTipo(valor: string): void {
    const id = Number(valor);
    this.tipoChequeraId.set(Number.isFinite(id) && id > 0 ? id : null);
    this.limpiarResultados();
  }

  buscar(): void {
    const facultadId = this.facultadId();
    const numero = Number(this.numero());
    if (facultadId === null || !Number.isFinite(numero) || numero <= 0) {
      this.error.set('Ingresá la unidad académica y el número de chequera.');
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.aviso.set(null);
    this.seleccionada.set(null);
    this.pagos.set([]);
    this.servicio.seriesPorNumero(facultadId, numero).subscribe({
      next: (series) => {
        const tipo = this.tipoChequeraId();
        const filtradas =
          tipo === null ? series : series.filter((item) => item.tipoChequeraId === tipo);
        this.series.set(filtradas);
        this.cargando.set(false);
        if (filtradas.length === 0) {
          this.error.set('No se encontró una chequera con ese número.');
        } else if (filtradas.length === 1) {
          this.seleccionar(filtradas[0]);
        }
      },
      error: (error) => {
        this.error.set(this.mensaje(error));
        this.cargando.set(false);
      },
    });
  }

  seleccionar(serie: ChequeraSerie): void {
    this.seleccionada.set(serie);
    this.pagos.set([]);
    this.error.set(null);
    this.aviso.set(null);
    this.cargando.set(true);
    this.servicio.pagos(serie).subscribe({
      next: (pagos) => {
        this.pagos.set(pagos);
        this.cargando.set(false);
      },
      error: (error) => {
        this.error.set(this.mensaje(error));
        this.cargando.set(false);
      },
    });
  }

  desasignar(): void {
    const serie = this.seleccionada();
    if (!serie) {
      return;
    }
    if (
      !globalThis.confirm(
        `¿Desasignar la persona de la chequera ${serie.facultadId}/${serie.tipoChequeraId}/${serie.chequeraSerieId}? La chequera queda sin titular.`,
      )
    ) {
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.aviso.set(null);
    this.servicio.desasignar(serie).subscribe({
      next: () => {
        const actualizada: ChequeraSerie = {
          ...serie,
          personaId: 0,
          documentoId: 0,
          persona: null,
        };
        this.series.set(
          this.series().map((item) => (item.chequeraId === serie.chequeraId ? actualizada : item)),
        );
        this.seleccionada.set(actualizada);
        this.aviso.set('Chequera desasignada.');
        this.cargando.set(false);
      },
      error: (error) => {
        this.error.set(this.mensaje(error));
        this.cargando.set(false);
      },
    });
  }

  eliminar(): void {
    const serie = this.seleccionada();
    if (!serie || this.tienePagos()) {
      return;
    }
    if (
      !globalThis.confirm(
        `¿Eliminar la chequera ${serie.facultadId}/${serie.tipoChequeraId}/${serie.chequeraSerieId}? Esta acción no se puede deshacer.`,
      )
    ) {
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.aviso.set(null);
    this.servicio.eliminar(serie).subscribe({
      next: () => {
        this.series.set(this.series().filter((item) => item.chequeraId !== serie.chequeraId));
        this.seleccionada.set(null);
        this.pagos.set([]);
        this.aviso.set('Chequera eliminada.');
        this.cargando.set(false);
      },
      error: (error) => {
        this.error.set(this.mensaje(error));
        this.cargando.set(false);
      },
    });
  }

  personaDe(serie: ChequeraSerie): string {
    if (serie.persona) {
      return `${serie.persona.apellido}, ${serie.persona.nombre}`;
    }
    if (serie.personaId) {
      return `${serie.personaId}.${serie.documentoId}`;
    }
    return 'Sin persona';
  }

  facultadDe(serie: ChequeraSerie): string {
    return serie.facultad?.nombre ?? String(serie.facultadId);
  }

  tipoDe(serie: ChequeraSerie): string {
    return serie.tipoChequera?.nombre ?? String(serie.tipoChequeraId);
  }

  sedeDe(serie: ChequeraSerie): string {
    return serie.geografica?.nombre ?? String(serie.geograficaId);
  }

  private cargarTipos(): void {
    const facultadId = this.facultadId();
    const geograficaId = this.geograficaId();
    if (facultadId === null || geograficaId === null) {
      this.tipos.set([]);
      return;
    }
    this.servicio.tiposChequera(facultadId, geograficaId).subscribe({
      next: (tipos) => this.tipos.set(tipos),
      error: (error) => this.error.set(this.mensaje(error)),
    });
  }

  private limpiarResultados(): void {
    this.series.set([]);
    this.seleccionada.set(null);
    this.pagos.set([]);
    this.error.set(null);
    this.aviso.set(null);
  }

  private mensaje(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const body = error.error;
      if (typeof body === 'string' && body.trim()) {
        return body;
      }
      if (body && typeof body.message === 'string' && body.message.trim()) {
        return body.message;
      }
      if (error.status === 409) {
        return 'La chequera tiene pagos asociados y no puede eliminarse.';
      }
      if (error.status === 403) {
        return 'No tiene permisos para operar sobre esta sede.';
      }
      if (error.status === 404) {
        return 'No se encontró la chequera.';
      }
    }
    return 'No se pudo completar la operación.';
  }
}
