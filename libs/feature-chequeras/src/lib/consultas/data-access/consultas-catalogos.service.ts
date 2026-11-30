import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthService } from '@tesoreria/shared-api';
import { Observable, forkJoin, map, shareReplay, tap } from 'rxjs';
import {
  FacultadOpcion,
  LectivoOpcion,
  SedeOpcion,
} from '../models/consultas.models';
import { ConsultasService } from './consultas.service';

/**
 * Catálogos compartidos por las pantallas de Consultas. Se cargan una sola vez
 * y se reutilizan entre reportes.
 */
@Injectable({ providedIn: 'root' })
export class ConsultasCatalogosService {
  private readonly servicio = inject(ConsultasService);
  private readonly auth = inject(AuthService);

  readonly facultades = signal<FacultadOpcion[]>([]);
  readonly sedes = signal<SedeOpcion[]>([]);
  readonly lectivos = signal<LectivoOpcion[]>([]);
  readonly cargando = signal(false);

  readonly sedeBloqueada = computed(() => {
    const user = this.auth.currentUserSignal();
    const geograficaId = user?.geograficaId;
    return geograficaId != null && geograficaId > 1 && user?.administrador !== 1;
  });

  private carga$?: Observable<void>;

  cargar(): Observable<void> {
    if (!this.carga$) {
      this.cargando.set(true);
      this.carga$ = forkJoin({
        facultades: this.servicio.facultades(),
        sedes: this.servicio.sedes(),
        lectivos: this.servicio.lectivos(),
      }).pipe(
        tap(({ facultades, sedes, lectivos }) => {
          this.facultades.set(facultades);
          this.sedes.set(sedes);
          this.lectivos.set(lectivos);
          this.cargando.set(false);
        }),
        map(() => void 0),
        shareReplay(1),
      );
    }
    return this.carga$;
  }

  sedeUsuario(): number | null {
    const geograficaId = this.auth.currentUserSignal()?.geograficaId ?? null;
    return this.sedes().find((sede) => sede.geograficaId === geograficaId)?.geograficaId
      ?? this.sedes()[0]?.geograficaId
      ?? null;
  }
}
