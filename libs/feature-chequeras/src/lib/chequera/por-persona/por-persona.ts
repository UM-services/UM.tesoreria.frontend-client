import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { BuscadorPersonaComponent, PersonaBusqueda } from '@tesoreria/ui-layout';
import { ChequeraSerie } from '../../cobranzas/models/chequera-consulta.models';
import { ChequeraSedeService } from '../data-access/chequera-sede.service';

@Component({
  selector: 'app-chequeras-por-persona',
  standalone: true,
  imports: [RouterModule, BuscadorPersonaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './por-persona.html',
})
export class ChequerasPorPersonaComponent {
  private readonly servicio = inject(ChequeraSedeService);

  readonly texto = signal('');
  readonly persona = signal<PersonaBusqueda | null>(null);
  readonly series = signal<ChequeraSerie[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  elegirPersona(persona: PersonaBusqueda): void {
    this.persona.set(persona);
    this.series.set([]);
    this.error.set(null);
    this.cargando.set(true);
    this.servicio.seriesPorPersona(persona.personaId, persona.documentoId).subscribe({
      next: (series) => {
        this.series.set(series);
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

  lectivoDe(serie: ChequeraSerie): string {
    return serie.lectivo?.nombre ?? String(serie.lectivoId);
  }

  private mensaje(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) {
        return 'No tiene permisos para consultar estas chequeras.';
      }
      const body = error.error;
      if (typeof body === 'string' && body.trim()) {
        return body;
      }
      if (body && typeof body.message === 'string' && body.message.trim()) {
        return body.message;
      }
    }
    return 'No se pudieron cargar las chequeras de la persona.';
  }
}
