import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from '@tesoreria/shared-api';
import { catchError, map, Observable, of, throwError, timeout } from 'rxjs';

/**
 * Tope de espera de cada lectura. Si el core no responde (base caída) el gateway tarda casi un
 * minuto en cortar: la pantalla corta antes y ofrece Reintentar. Las escrituras no tienen tope para
 * no dar por fallido un guardado que el servidor todavía puede confirmar.
 */
export const LECTURA_TIMEOUT_MS = 20_000;

/** Geográfica con la que Gestión pide los catálogos: 0 trae todas las sedes. */
export const GEOGRAFICA_TODAS = 0;

export interface LectivoOpcion {
  lectivoId: number;
  nombre: string;
}

/** Fila de `vw_facultad_lectivo_sede`: una por facultad y sede. */
export interface FacultadDisenho {
  facultadId: number;
  nombre: string;
  geograficaId?: number;
}

/** Fila de `vw_tipochequera_lectivo_sede`: una por tipo de chequera y sede. */
export interface TipoChequeraDisenho {
  tipoChequeraId: number;
  nombre: string;
  geograficaId?: number;
  sede?: string | null;
}

/** Producto del lectivo para el tipo (`lectivototal`): la base de la grilla. */
export interface LectivoTotal {
  lectivoTotalId: number;
  facultadId: number;
  lectivoId: number;
  tipoChequeraId: number;
  productoId: number;
}

/** Producto del tipo (`vw_producto_tipochequera`), con el nombre del producto. */
export interface ProductoTipoChequera {
  lectivototalId: number;
  productoId: number;
  nombre: string | null;
  facultadId: number;
  lectivoId: number;
  tipochequeraId: number;
}

export interface CuentaResumen {
  numeroCuenta: number;
  nombre: string | null;
}

/** Cuenta asignada a un producto de una facultad, lectivo y tipo de chequera. */
export interface LectivoTotalImputacion {
  lectivoTotalImputacionId: number;
  facultadId: number;
  lectivoId: number;
  tipoChequeraId: number;
  productoId: number;
  numeroCuenta: number | null;
  cuenta?: CuentaResumen | null;
}

export interface ClaveImputacion {
  facultadId: number;
  lectivoId: number;
  tipoChequeraId: number;
  productoId: number;
}

export interface ImputacionRequest extends ClaveImputacion {
  lectivoTotalImputacionId?: number;
  numeroCuenta: number;
}

/**
 * Asignación de cuentas contables a los productos de cada tipo de chequera. Usa los mismos
 * servicios del core que el escritorio: catálogos de diseño, `lectivototal`, productos del tipo y
 * el alta (POST) o modificación (PUT) de `lectivototalimputacion`. No borra ni regenera asientos.
 */
@Injectable({ providedIn: 'root' })
export class AsignacionCuentasService {
  private readonly http = inject(HttpClient);
  private readonly core = inject(API_URL).replace(/\/auth\/?$/, '');

  private leer<T>(url: string): Observable<T> {
    return this.http.get<T>(url).pipe(timeout(LECTURA_TIMEOUT_MS));
  }

  lectivos(): Observable<LectivoOpcion[]> {
    return this.leer<LectivoOpcion[]>(`${this.core}/lectivo/reverse`);
  }

  facultades(lectivoId: number): Observable<FacultadDisenho[]> {
    return this.leer<FacultadDisenho[]>(
      `${this.core}/facultad/disenho/${lectivoId}/${GEOGRAFICA_TODAS}`,
    );
  }

  tiposChequera(facultadId: number, lectivoId: number): Observable<TipoChequeraDisenho[]> {
    return this.leer<TipoChequeraDisenho[]>(
      `${this.core}/tipochequeralectivosede/disenho/${facultadId}/${lectivoId}/${GEOGRAFICA_TODAS}`,
    );
  }

  totales(
    facultadId: number,
    lectivoId: number,
    tipoChequeraId: number,
  ): Observable<LectivoTotal[]> {
    return this.leer<LectivoTotal[]>(
      `${this.core}/lectivototal/tipo/${facultadId}/${lectivoId}/${tipoChequeraId}`,
    );
  }

  productos(
    facultadId: number,
    lectivoId: number,
    tipoChequeraId: number,
  ): Observable<ProductoTipoChequera[]> {
    return this.leer<ProductoTipoChequera[]>(
      `${this.core}/producto/bytipochequera/${facultadId}/${lectivoId}/${tipoChequeraId}`,
    );
  }

  imputaciones(
    facultadId: number,
    lectivoId: number,
    tipoChequeraId: number,
  ): Observable<LectivoTotalImputacion[]> {
    return this.leer<LectivoTotalImputacion[]>(
      `${this.core}/lectivototalimputacion/tipo/${facultadId}/${lectivoId}/${tipoChequeraId}`,
    );
  }

  /** Asignación vigente del producto, o `null` si no tiene (el core responde 404). */
  imputacion(clave: ClaveImputacion): Observable<LectivoTotalImputacion | null> {
    const { facultadId, lectivoId, tipoChequeraId, productoId } = clave;
    return this.leer<LectivoTotalImputacion>(
      `${this.core}/lectivototalimputacion/producto/${facultadId}/${lectivoId}/${tipoChequeraId}/${productoId}`,
    ).pipe(
      map((imputacion) => imputacion ?? null),
      catchError((err: unknown) =>
        err instanceof HttpErrorResponse && err.status === 404 ? of(null) : throwError(() => err),
      ),
    );
  }

  /** Alta de la asignación de un producto que no tenía fila. */
  agregar(request: ImputacionRequest): Observable<LectivoTotalImputacion> {
    const { facultadId, lectivoId, tipoChequeraId, productoId, numeroCuenta } = request;
    return this.http.post<LectivoTotalImputacion>(`${this.core}/lectivototalimputacion/`, {
      facultadId,
      lectivoId,
      tipoChequeraId,
      productoId,
      numeroCuenta,
    });
  }

  /** Reemplazo de la cuenta en la fila existente. */
  modificar(
    lectivoTotalImputacionId: number,
    request: ImputacionRequest,
  ): Observable<LectivoTotalImputacion> {
    return this.http.put<LectivoTotalImputacion>(
      `${this.core}/lectivototalimputacion/${lectivoTotalImputacionId}`,
      { ...request, lectivoTotalImputacionId },
    );
  }
}
