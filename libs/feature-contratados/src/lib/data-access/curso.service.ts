import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CargoTipo, CursoAsignado, CursoHaberes } from '../models/contratados.models';
import { coreBase, haberesBase } from './api.tokens';

/**
 * Cursos y asignaciones. Los catálogos se consultan a haberes-core directo, igual que el
 * legacy (`clsREPCursoHaberes.collectionByGeograficaAndConditions`): sin filtro por GET y
 * con filtro por POST de palabras. Las asignaciones viven en tesorería.
 */
@Injectable({ providedIn: 'root' })
export class CursoService {
  private readonly http = inject(HttpClient);
  private readonly haberes = haberesBase();
  private readonly base = coreBase();

  cursos(facultadId: number, geograficaId: number, filtro: string): Observable<CursoHaberes[]> {
    const palabras = filtro
      .split(/\s+/)
      .map((termino) => termino.trim())
      .filter((termino) => termino.length > 0);
    if (palabras.length === 0) {
      return this.http.get<CursoHaberes[]>(
        `${this.haberes}/curso/geograficasinfiltro/${facultadId}/${geograficaId}`,
      );
    }
    return this.http.post<CursoHaberes[]>(
      `${this.haberes}/curso/geografica/${facultadId}/${geograficaId}`,
      palabras,
    );
  }

  cargos(): Observable<CargoTipo[]> {
    return this.http.get<CargoTipo[]>(`${this.haberes}/cargotipo/`);
  }

  asignados(
    contratoId: number,
    anho: number,
    mes: number,
    personaId: string,
    documentoId: number,
  ): Observable<CursoAsignado[]> {
    return this.http.get<CursoAsignado[]>(
      `${this.base}/cursocargocontratado/cursos/contrato/${contratoId}/periodo/${anho}/${mes}` +
        `/persona/${personaId}/${documentoId}`,
    );
  }

  agregar(
    cursoId: number,
    contratoId: number,
    cargoTipoId: number,
    horasSemanales: number,
  ): Observable<boolean> {
    return this.http.get<boolean>(
      `${this.base}/contratotool/savecurso/${cursoId}/${contratoId}/${cargoTipoId}/${horasSemanales}`,
    );
  }

  /** Borra todas las asignaciones del curso en el contrato (todos los períodos), como el legacy. */
  eliminar(cursoCargoContratadoId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.base}/contratotool/deleteCurso/${cursoCargoContratadoId}`,
    );
  }
}
