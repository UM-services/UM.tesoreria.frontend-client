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
import { descargarBlob } from '../../cobranzas/shared/descarga-archivo';
import { ChequeraSerie } from '../../cobranzas/models/chequera-consulta.models';
import { ChequeraSedeService } from '../data-access/chequera-sede.service';
import {
  FacultadOpcion,
  LectivoOpcion,
  SedeOpcion,
  TipoChequeraOpcion,
} from '../models/chequera-sede.models';

@Component({
  selector: 'app-estado-sin-persona',
  standalone: true,
  imports: [RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sin-persona.html',
})
export class EstadoSinPersonaComponent implements OnInit {
  private readonly servicio = inject(ChequeraSedeService);
  private readonly auth = inject(AuthService);

  readonly facultades = signal<FacultadOpcion[]>([]);
  readonly sedes = signal<SedeOpcion[]>([]);
  readonly tipos = signal<TipoChequeraOpcion[]>([]);
  readonly lectivos = signal<LectivoOpcion[]>([]);
  readonly facultadId = signal<number | null>(null);
  private readonly sedeManual = signal<number | null>(null);
  readonly geograficaId = computed(() =>
    resolverSedeSeleccionada(this.auth.currentUserSignal(), this.sedes(), this.sedeManual(), false),
  );
  readonly tipoChequeraId = signal<number | null>(null);
  readonly lectivoId = signal<number | null>(null);
  readonly numero = signal('');
  readonly series = signal<ChequeraSerie[]>([]);
  readonly cargando = signal(false);
  readonly descargando = signal<number | null>(null);
  readonly error = signal<string | null>(null);
  readonly aviso = signal<string | null>(null);

  ngOnInit(): void {
    this.cargando.set(true);
    this.auth
      .whenPerfilListo()
      .pipe(
        switchMap(() =>
          forkJoin({
            facultades: this.servicio.facultades(),
            sedes: this.servicio.sedes(),
            lectivos: this.servicio.lectivos(),
          }),
        ),
      )
      .subscribe({
        next: ({ facultades, sedes, lectivos }) => {
          this.facultades.set(facultades);
          this.sedes.set(sedes);
          this.lectivos.set(lectivos);
          this.facultadId.set(facultades[0]?.facultadId ?? null);
          this.lectivoId.set(lectivos[0]?.lectivoId ?? null);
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
    this.facultadId.set(this.numeroValido(valor));
    this.tipoChequeraId.set(null);
    this.limpiar();
    this.cargarTipos();
  }

  cambiarSede(valor: string): void {
    this.sedeManual.set(this.numeroValido(valor));
    this.tipoChequeraId.set(null);
    this.limpiar();
    this.cargarTipos();
  }

  cambiarTipo(valor: string): void {
    this.tipoChequeraId.set(this.numeroValido(valor));
    this.limpiar();
  }

  cambiarLectivo(valor: string): void {
    this.lectivoId.set(this.numeroValido(valor));
    this.limpiar();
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
    this.servicio.seriesPorNumero(facultadId, numero).subscribe({
      next: (series) => {
        const tipo = this.tipoChequeraId();
        const lectivo = this.lectivoId();
        const filtradas = series.filter(
          (item) =>
            (tipo === null || item.tipoChequeraId === tipo) &&
            (lectivo === null || item.lectivoId === lectivo),
        );
        this.series.set(filtradas);
        this.cargando.set(false);
        if (filtradas.length === 0) {
          this.error.set('No se encontró una chequera con esos filtros.');
        }
      },
      error: (error) => {
        this.error.set(this.mensaje(error));
        this.cargando.set(false);
      },
    });
  }

  descargar(serie: ChequeraSerie): void {
    this.descargando.set(serie.chequeraId);
    this.error.set(null);
    this.aviso.set(null);
    this.servicio.descargarEstadoPdf(serie).subscribe({
      next: (blob) => {
        descargarBlob(blob, `estado-chequera-${serie.chequeraSerieId}.pdf`, null);
        this.descargando.set(null);
        this.aviso.set('Estado de chequera descargado.');
      },
      error: (error) => {
        this.error.set(this.mensaje(error));
        this.descargando.set(null);
      },
    });
  }

  esSinPersona(serie: ChequeraSerie): boolean {
    return !serie.personaId;
  }

  personaDe(serie: ChequeraSerie): string {
    if (serie.persona) {
      return `${serie.persona.apellido}, ${serie.persona.nombre}`;
    }
    return serie.personaId ? `${serie.personaId}.${serie.documentoId}` : 'Sin persona';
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

  private limpiar(): void {
    this.series.set([]);
    this.error.set(null);
    this.aviso.set(null);
  }

  private numeroValido(valor: string): number | null {
    const numero = Number(valor);
    return Number.isFinite(numero) && numero > 0 ? numero : null;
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
      if (error.status === 403) {
        return 'No tiene permisos para consultar esta sede.';
      }
      if (error.status === 404) {
        return 'No se encontró la chequera.';
      }
    }
    return 'No se pudo completar la operación.';
  }
}
