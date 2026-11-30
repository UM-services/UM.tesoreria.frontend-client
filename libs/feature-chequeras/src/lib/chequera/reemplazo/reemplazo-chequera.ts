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
import { BuscadorPersonaComponent, PersonaBusqueda } from '@tesoreria/ui-layout';
import { forkJoin } from 'rxjs';
import { ChequeraSerie } from '../../cobranzas/models/chequera-consulta.models';
import { ChequeraSedeService } from '../data-access/chequera-sede.service';
import {
  ChequeraReemplazada,
  FacultadOpcion,
  LectivoOpcion,
  SedeOpcion,
  TipoChequeraOpcion,
} from '../models/chequera-sede.models';

@Component({
  selector: 'app-reemplazo-chequera',
  standalone: true,
  imports: [RouterModule, BuscadorPersonaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reemplazo-chequera.html',
})
export class ReemplazoChequeraComponent implements OnInit {
  private readonly servicio = inject(ChequeraSedeService);

  readonly lectivos = signal<LectivoOpcion[]>([]);
  readonly facultades = signal<FacultadOpcion[]>([]);
  readonly sedes = signal<SedeOpcion[]>([]);
  readonly tipos = signal<TipoChequeraOpcion[]>([]);
  readonly texto = signal('');
  readonly persona = signal<PersonaBusqueda | null>(null);
  readonly lectivoId = signal<number | null>(null);
  readonly series = signal<ChequeraSerie[]>([]);
  readonly reemplazadas = signal<ChequeraReemplazada[]>([]);
  readonly origen = signal<ChequeraSerie | null>(null);
  readonly destino = signal<ChequeraSerie | null>(null);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly aviso = signal<string | null>(null);

  readonly destinos = computed(() => {
    const origen = this.origen();
    return origen
      ? this.series().filter((serie) => serie.chequeraId !== origen.chequeraId)
      : this.series();
  });

  readonly puedeReemplazar = computed(
    () => this.origen() !== null && this.destino() !== null && !this.cargando(),
  );

  ngOnInit(): void {
    this.cargando.set(true);
    forkJoin({
      lectivos: this.servicio.lectivos(),
      facultades: this.servicio.facultades(),
      sedes: this.servicio.sedes(),
      tipos: this.servicio.tiposChequeraTodos(),
    }).subscribe({
      next: ({ lectivos, facultades, sedes, tipos }) => {
        this.lectivos.set(lectivos);
        this.facultades.set(facultades);
        this.sedes.set(sedes);
        this.tipos.set(tipos);
        this.lectivoId.set(lectivos[0]?.lectivoId ?? null);
        this.cargando.set(false);
      },
      error: (error) => {
        this.error.set(this.mensaje(error));
        this.cargando.set(false);
      },
    });
  }

  elegirPersona(persona: PersonaBusqueda): void {
    this.persona.set(persona);
    this.limpiarSelecciones();
    this.cargar();
  }

  cambiarLectivo(valor: string): void {
    const lectivoId = Number(valor);
    this.lectivoId.set(Number.isFinite(lectivoId) && lectivoId > 0 ? lectivoId : null);
    this.limpiarSelecciones();
    this.cargar();
  }

  seleccionarOrigen(serie: ChequeraSerie): void {
    this.origen.set(serie);
    if (this.destino()?.chequeraId === serie.chequeraId) {
      this.destino.set(null);
    }
    this.error.set(null);
    this.aviso.set(null);
  }

  seleccionarDestino(serie: ChequeraSerie): void {
    this.destino.set(serie);
    this.error.set(null);
    this.aviso.set(null);
  }

  reemplazar(): void {
    const origen = this.origen();
    const destino = this.destino();
    const lectivoId = this.lectivoId();
    if (!origen || !destino || lectivoId === null) {
      return;
    }
    if (
      !globalThis.confirm(
        `¿Reemplazar la chequera ${origen.facultadId}/${origen.tipoChequeraId}/${origen.chequeraSerieId} por la ${destino.facultadId}/${destino.tipoChequeraId}/${destino.chequeraSerieId}?`,
      )
    ) {
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.aviso.set(null);
    this.servicio
      .reemplazar({
        facultadId: origen.facultadId,
        tipoChequeraId: origen.tipoChequeraId,
        chequeraSerieId: origen.chequeraSerieId,
        facultadIdNueva: destino.facultadId,
        tipoChequeraIdNueva: destino.tipoChequeraId,
        chequeraSerieIdNueva: destino.chequeraSerieId,
      })
      .subscribe({
        next: () => {
          this.origen.set(null);
          this.destino.set(null);
          this.aviso.set('Chequera reemplazada.');
          this.cargar();
        },
        error: (error) => {
          this.error.set(this.mensaje(error));
          this.cargando.set(false);
        },
      });
  }

  deshacer(item: ChequeraReemplazada): void {
    if (
      !globalThis.confirm(
        `¿Deshacer el reemplazo de la chequera ${item.facultadId}/${item.tipoChequeraId}/${item.chequeraSerieId}? Se restaura la chequera original.`,
      )
    ) {
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.aviso.set(null);
    this.servicio.deshacerReemplazo(item.chequeraReemplazoId).subscribe({
      next: () => {
        this.aviso.set('Reemplazo deshecho.');
        this.cargar();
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

  arancelDe(serie: ChequeraSerie): string {
    return serie.arancelTipo?.descripcion ?? '—';
  }

  nombreFacultad(id: number): string {
    return this.facultades().find((facultad) => facultad.facultadId === id)?.nombre ?? String(id);
  }

  nombreSede(id: number | null): string {
    return id === null
      ? '—'
      : (this.sedes().find((sede) => sede.geograficaId === id)?.nombre ?? String(id));
  }

  nombreTipo(id: number): string {
    return this.tipos().find((tipo) => tipo.tipoChequeraId === id)?.nombre ?? String(id);
  }

  fecha(item: ChequeraReemplazada): string {
    if (!item.fecha) {
      return '—';
    }
    return item.fecha.slice(0, 10);
  }

  private cargar(): void {
    const persona = this.persona();
    const lectivoId = this.lectivoId();
    if (!persona || lectivoId === null) {
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    forkJoin({
      series: this.servicio.seriesPorPersona(persona.personaId, persona.documentoId),
      reemplazadas: this.servicio.reemplazadas(persona.personaId, persona.documentoId, lectivoId),
    }).subscribe({
      next: ({ series, reemplazadas }) => {
        this.series.set(series.filter((serie) => serie.lectivoId === lectivoId));
        this.reemplazadas.set(reemplazadas);
        this.cargando.set(false);
      },
      error: (error) => {
        this.error.set(this.mensaje(error));
        this.cargando.set(false);
      },
    });
  }

  private limpiarSelecciones(): void {
    this.origen.set(null);
    this.destino.set(null);
    this.series.set([]);
    this.reemplazadas.set([]);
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
        return 'La chequera ya tiene un reemplazo registrado.';
      }
      if (error.status === 400) {
        return 'El reemplazo no es válido: verificá que las chequeras sean de la misma persona y lectivo.';
      }
      if (error.status === 403) {
        return 'No tiene permisos para operar sobre esta sede.';
      }
      if (error.status === 404) {
        return 'No se encontró la chequera o el reemplazo.';
      }
    }
    return 'No se pudo completar la operación.';
  }
}
