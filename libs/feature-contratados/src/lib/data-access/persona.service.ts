import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PersonaResumen } from '../models/contratados.models';
import { coreBase } from './api.tokens';

/** Lectura mínima de personas para enriquecer grillas de contratados. */
@Injectable({ providedIn: 'root' })
export class PersonaService {
  private readonly http = inject(HttpClient);
  private readonly base = coreBase();

  porUnique(personaId: string, documentoId: number): Observable<PersonaResumen> {
    return this.http.get<PersonaResumen>(
      `${this.base}/persona/unique/${personaId}/${documentoId}`,
    );
  }
}
