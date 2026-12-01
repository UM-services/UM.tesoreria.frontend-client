// El filtrado por asignaciones (facultad, sede geográfica y clase de chequera) lo hace el core según
// `usuario_chequera_facultad`, `usuario_chequera_geografica` y `usuario_chequera_clase_chequera`, pero el
// `userId` sale de la sesión guardada en localStorage y ni el gateway ni el core lo autentican todavía.
// Esto es una guarda de experiencia de usuario, no un control de acceso: no exponer a usuarios
// externos reales hasta que el backend vincule el `userId` a la sesión.
import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpErrorResponse } from '@angular/common/http';
import { catchError, map, Observable, of, throwError } from 'rxjs';
import { EXTERNO_API_BASE } from '@tesoreria/shared-api';
import {
  ChequeraEstado,
  ChequeraPorNumero,
  ChequeraSerie,
  ClaseChequeraAsignada,
  DeudaChequera,
  Documento,
  EstadoChequera,
  FacultadAsignada,
  Lectivo,
  MateriasEstado,
  Pagina,
  PersonaSuspendido,
  RecalcularPagadoResultado,
  SedeAsignada,
  SolicitudSuspension,
} from './chequeras.models';
import { normalizarLista } from './chequeras.utils';

export const TAMANIO_PAGINA = 100;

@Injectable({ providedIn: 'root' })
export class ChequerasService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = inject(EXTERNO_API_BASE);
  private readonly coreBaseUrl = `${this.apiBase}/core`;
  // El generador del PDF de estado migró del core al servicio `report` del gateway.
  private readonly reportBaseUrl = `${this.apiBase}/report`;

  facultadesUsuario(userId: number): Observable<FacultadAsignada[]> {
    return this.http
      .get<FacultadAsignada[]>(`${this.coreBaseUrl}/usuarioChequeraFacultad/user/${userId}`)
      .pipe(map((data) => normalizarLista<FacultadAsignada>(data)));
  }

  sedesUsuario(userId: number): Observable<SedeAsignada[]> {
    return this.http
      .get<SedeAsignada[]>(`${this.coreBaseUrl}/usuarioChequeraGeografica/user/${userId}`)
      .pipe(map((data) => normalizarLista<SedeAsignada>(data)));
  }

  clasesUsuario(userId: number): Observable<ClaseChequeraAsignada[]> {
    return this.http
      .get<
        ClaseChequeraAsignada[]
      >(`${this.coreBaseUrl}/usuarioChequeraClaseChequera/user/${userId}`)
      .pipe(map((data) => normalizarLista<ClaseChequeraAsignada>(data)));
  }

  documentos(): Observable<Documento[]> {
    return this.http
      .get<Documento[]>(`${this.coreBaseUrl}/documento/`)
      .pipe(map((data) => normalizarLista<Documento>(data)));
  }

  lectivos(): Observable<Lectivo[]> {
    return this.http
      .get<Lectivo[]>(`${this.coreBaseUrl}/lectivo/reverse`)
      .pipe(map((data) => normalizarLista<Lectivo>(data)));
  }

  chequeraPorNumero(
    facultadId: number,
    tipoChequeraId: number,
    chequeraSerieId: number,
  ): Observable<ChequeraPorNumero> {
    return this.http.get<ChequeraPorNumero>(
      `${this.coreBaseUrl}/chequeraSerie/unique/${facultadId}/${tipoChequeraId}/${chequeraSerieId}`,
    );
  }

  chequerasPorSerie(facultadId: number, chequeraSerieId: number): Observable<ChequeraPorNumero[]> {
    return this.http
      .get<
        ChequeraPorNumero[]
      >(`${this.coreBaseUrl}/chequeraSerie/bynumber/${facultadId}/${chequeraSerieId}`)
      .pipe(map((data) => normalizarLista<ChequeraPorNumero>(data)));
  }

  chequerasPorUsuario(
    userId: number,
    lectivoId: number,
    personaId: string,
    documentoId: number,
    page = 0,
  ): Observable<Pagina<ChequeraEstado>> {
    const params = new HttpParams()
      .set('personaId', personaId)
      .set('documentoId', documentoId)
      .set('page', page)
      .set('size', TAMANIO_PAGINA);
    return this.http.get<Pagina<ChequeraEstado>>(
      `${this.coreBaseUrl}/chequeraSerie/usuario/${userId}/lectivo/${lectivoId}/asignaciones`,
      { params },
    );
  }

  /** Misma fuente que el PDF "Estado de Chequera": productos, cuotas, subtotales y estados. */
  estado(chequera: ChequeraEstado): Observable<EstadoChequera> {
    const { facultadId, tipoChequeraId, chequeraSerieId, alternativaId } = chequera;
    return this.http.get<EstadoChequera>(
      `${this.coreBaseUrl}/chequera/estado/${facultadId}/${tipoChequeraId}/${chequeraSerieId}/${alternativaId}`,
    );
  }

  /**
   * Materias de grado del alumno en el lectivo de la chequera, un elemento por fuente (SIUM, Guaraní).
   * Endpoint aparte del estado: si la fuente tarda, el detalle de cuotas no espera.
   */
  materiasInscriptas(chequera: ChequeraEstado): Observable<MateriasEstado[]> {
    const { facultadId, tipoChequeraId, chequeraSerieId } = chequera;
    return this.http
      .get<
        MateriasEstado[]
      >(`${this.coreBaseUrl}/materiasInscriptas/${facultadId}/${tipoChequeraId}/${chequeraSerieId}`)
      .pipe(map((data) => normalizarLista<MateriasEstado>(data)));
  }

  deuda(chequera: ChequeraEstado): Observable<DeudaChequera> {
    const { facultadId, tipoChequeraId, chequeraSerieId } = chequera;
    return this.http.get<DeudaChequera>(
      `${this.coreBaseUrl}/chequeraCuota/deuda/${facultadId}/${tipoChequeraId}/${chequeraSerieId}`,
    );
  }

  /**
   * "Estado de Chequera": todas las cuotas (pagas e impagas) por producto con subtotales, y los
   * débitos automáticos agrupados por tipo. Lo genera el servicio
   * `report` del gateway; antes servía el core en `/chequera/generateEstadoPdf`.
   */
  descargarPdfEstado(chequera: ChequeraEstado): Observable<Blob> {
    const { facultadId, tipoChequeraId, chequeraSerieId, alternativaId } = chequera;
    return this.http.get(
      `${this.reportBaseUrl}/chequeras/estado/facultad/${facultadId}/tipoChequera/${tipoChequeraId}/chequeraSerie/${chequeraSerieId}/alternativa/${alternativaId}`,
      { responseType: 'blob' },
    );
  }

  // --- Acciones del operador de sede (sólo se muestran desde la app Sede) ---

  /** Serie completa: se necesita `chequeraId` y el objeto entero para el `PUT`. */
  serie(chequera: ChequeraEstado): Observable<ChequeraSerie> {
    const { facultadId, tipoChequeraId, chequeraSerieId } = chequera;
    return this.http.get<ChequeraSerie>(
      `${this.coreBaseUrl}/chequeraSerie/unique/${facultadId}/${tipoChequeraId}/${chequeraSerieId}`,
    );
  }

  /** El core reemplaza todos los campos de la serie: se envía el objeto original. */
  guardarObservaciones(serie: ChequeraSerie, observaciones: string): Observable<ChequeraSerie> {
    return this.http.put<ChequeraSerie>(`${this.coreBaseUrl}/chequeraSerie/${serie.chequeraId}`, {
      ...serie,
      observaciones,
    });
  }

  /** `null` cuando la persona no está suspendida (el core responde 400 si no existe). */
  suspension(personaId: number, documentoId: number): Observable<PersonaSuspendido | null> {
    return this.http
      .get<PersonaSuspendido>(
        `${this.coreBaseUrl}/personaSuspendido/unique/${personaId}/${documentoId}`,
      )
      .pipe(
        catchError((error: unknown) =>
          error instanceof HttpErrorResponse && (error.status === 400 || error.status === 404)
            ? of(null)
            : throwError(() => error),
        ),
      );
  }

  suspender(solicitud: SolicitudSuspension): Observable<PersonaSuspendido> {
    return this.http.post<PersonaSuspendido>(`${this.coreBaseUrl}/personaSuspendido/`, solicitud);
  }

  desuspender(personaSuspendidoId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.coreBaseUrl}/personaSuspendido/${personaSuspendidoId}`,
    );
  }

  /** Paridad con «Recalcular Pagado» del legacy: vuelve a marcar cada cuota con pagos. */
  recalcularPagado(chequera: ChequeraEstado): Observable<RecalcularPagadoResultado> {
    const { facultadId, tipoChequeraId, chequeraSerieId } = chequera;
    return this.http.post<RecalcularPagadoResultado>(
      `${this.coreBaseUrl}/chequera/estado/${facultadId}/${tipoChequeraId}/${chequeraSerieId}/recalcularPagado`,
      {},
    );
  }
}