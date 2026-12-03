import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { HttpErrorResponse, HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { API_URL } from '@tesoreria/shared-api';
import { normalizarPersonaExacta, PersonaBusqueda } from '../buscador-persona/persona-busqueda';

let secuencia = 0;

/**
 * Campo de documento exacto para elegir una persona sin pasar por el buscador.
 *
 * En tesorería el número de documento es `personaId`: el legacy lo pedía en `txtPersonaID`
 * de `frmImpChequera.frm` (ENTER → `findByPersonaId`) y `documentoId` es el tipo (DNI, LC…).
 * Por eso consulta `GET /persona/bypersonaId/{documento}`: un request, una persona, sin
 * ambigüedad de subcadena ni reordenamiento por apellido.
 *
 * Se usa junto a `<ui-buscador-persona>`: la pantalla pasa la persona en pantalla por
 * `[persona]` y ambos caminos emiten por `(seleccionada)`.
 */
@Component({
  selector: 'ui-persona-exacta',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './persona-exacta.html',
})
export class PersonaExactaComponent {
  /** Persona seleccionada en la pantalla; sincroniza el campo sin volver a consultar. */
  readonly persona = input<PersonaBusqueda | null>(null);
  readonly label = input('Documento');
  readonly placeholder = input('DNI + ENTER');
  readonly inputId = input(`ui-persona-exacta-${++secuencia}`);
  readonly disabled = input(false);

  /** Persona encontrada por documento. */
  readonly seleccionada = output<PersonaBusqueda>();

  /**
   * Documento en doble vía: permite que la pantalla conozca lo tipeado antes de que el
   * `blur` resuelva la persona (p. ej. para el botón «Buscar»). El widget sigue siendo el
   * dueño de la búsqueda exacta.
   */
  readonly documento = model('');
  readonly buscando = signal(false);
  readonly error = signal<string | null>(null);

  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly apiUrl = inject(API_URL, { optional: true });
  /** Base del core: el `API_URL` de la app (`.../core/auth`) sin el sufijo `/auth`. */
  private readonly coreBaseUrl = (this.apiUrl ?? '/api/tesoreria/core/auth').replace(
    /\/auth\/?$/,
    '',
  );

  /** Persona ya entregada o recibida; evita repetir el GET del mismo valor. */
  private personaActual: PersonaBusqueda | null = null;
  /** Último documento que falló, para no repetir el GET en el blur inmediato. */
  private ultimoFallido: string | null = null;
  /** Documento cuya búsqueda está en vuelo; evita el doble disparo ENTER + blur. */
  private enVuelo: string | null = null;
  /** Secuencia de búsquedas para descartar respuestas fuera de orden. */
  private solicitud = 0;

  constructor() {
    effect(() => {
      const persona = this.persona();
      if (persona?.personaId === this.personaActual?.personaId) {
        return;
      }
      this.personaActual = persona;
      this.documento.set(persona?.personaId ?? '');
      this.ultimoFallido = null;
      this.error.set(null);
    });
  }

  protected errorId(): string {
    return `${this.inputId()}-error`;
  }

  protected escribir(evento: Event): void {
    this.documento.set((evento.target as HTMLInputElement).value);
    this.ultimoFallido = null;
    this.error.set(null);
  }

  /** ENTER o blur: resuelve la persona por número de documento. */
  buscar(): void {
    const texto = this.documento().trim();
    if (texto === '') {
      this.error.set(null);
      return;
    }
    if (!/^\d+$/.test(texto)) {
      this.error.set('El documento debe contener sólo números.');
      return;
    }
    if (
      texto === this.personaActual?.personaId ||
      texto === this.ultimoFallido ||
      texto === this.enVuelo
    ) {
      return;
    }
    const secuenciaActual = ++this.solicitud;
    this.enVuelo = texto;
    this.buscando.set(true);
    this.error.set(null);
    this.http
      .get<unknown>(`${this.coreBaseUrl}/persona/bypersonaId/${texto}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          if (secuenciaActual !== this.solicitud) {
            return;
          }
          this.enVuelo = null;
          this.buscando.set(false);
          const persona = normalizarPersonaExacta(data);
          if (!persona) {
            this.ultimoFallido = texto;
            this.error.set(`No existe una persona con el documento ${texto}.`);
            return;
          }
          this.personaActual = persona;
          this.documento.set(persona.personaId);
          this.ultimoFallido = null;
          this.error.set(null);
          this.seleccionada.emit(persona);
        },
        error: (error: unknown) => {
          if (secuenciaActual !== this.solicitud) {
            return;
          }
          this.enVuelo = null;
          this.buscando.set(false);
          this.ultimoFallido = texto;
          this.error.set(
            error instanceof HttpErrorResponse && error.status === 400
              ? `No existe una persona con el documento ${texto}.`
              : 'No se pudo buscar la persona por documento. Reintentá.',
          );
        },
      });
  }
}
