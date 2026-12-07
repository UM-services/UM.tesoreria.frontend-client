import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '@tesoreria/shared-api';

/** Rango de días contables: el core toma el día de calendario de cada fecha; el máximo de días lo valida el core. */
export interface RangoFechasRequest {
  desde: string;
  hasta: string;
}

/** Una línea de un asiento. Viene `debe` o `haber`; el otro es `null`. Nombre, comprobante y proveedor pueden ser `null`. */
export interface LineaAsiento {
  fechaContable: string | null;
  ordenContable: number | null;
  item: number | null;
  numeroCuenta: number | null;
  nombreCuenta: string | null;
  comprobante: string | null;
  proveedor: string | null;
  concepto: string | null;
  debe: number | null;
  haber: number | null;
}

/** Un asiento con sus líneas y totales (`GET /movimientoConsulta/asiento/{fecha}/{orden}`). */
export interface AsientoResponse {
  fechaContable: string;
  ordenContable: number;
  lineas: LineaAsiento[];
  totalDebe: number | null;
  totalHaber: number | null;
}

/** Asiento cuyo debe difiere del haber; `diferencia` es `totalDebe - totalHaber` y la calcula el core. */
export interface AsientoNoCuadrado extends AsientoResponse {
  diferencia: number | null;
}

export interface AsientosNoCuadradosResponse {
  desde: string;
  hasta: string;
  asientos: AsientoNoCuadrado[];
}

/** Línea de Movimientos contables: además del asiento trae el proveedor con su CUIT. */
export interface LineaMovimientoContable {
  fechaContable: string | null;
  ordenContable: number | null;
  item: number | null;
  numeroCuenta: number | null;
  nombreCuenta: string | null;
  comprobante: string | null;
  proveedorId: number | null;
  proveedor: string | null;
  cuitProveedor: string | null;
  concepto: string | null;
  debe: number | null;
  haber: number | null;
}

export interface MovimientosContablesResponse {
  desde: string;
  hasta: string;
  lineas: LineaMovimientoContable[];
  totalDebe: number | null;
  totalHaber: number | null;
}

/** Ejercicio del catálogo `GET /ejercicio/`; las fechas son días calendario en texto ISO. */
export interface EjercicioContable {
  ejercicioId: number;
  nombre: string | null;
  fechaInicio: string | null;
  fechaFinal: string | null;
}

/**
 * Consultas de solo lectura sobre los movimientos contables (`/movimientoConsulta` del core).
 * Todo el cálculo lo hace el core; los rechazos llegan como `{status, error, codigo, message}`.
 */
@Injectable({ providedIn: 'root' })
export class MovimientoConsultaService {
  private readonly http = inject(HttpClient);
  private readonly coreUrl = inject(API_URL).replace(/\/auth\/?$/, '');

  /** Catálogo de ejercicios para elegir el rango con un clic. */
  ejercicios(): Observable<EjercicioContable[]> {
    return this.http.get<EjercicioContable[]>(`${this.coreUrl}/ejercicio/`);
  }

  /** "Diferencia": asientos del rango cuyo debe no es igual al haber. */
  noCuadrados(pedido: RangoFechasRequest): Observable<AsientosNoCuadradosResponse> {
    return this.http.post<AsientosNoCuadradosResponse>(
      `${this.coreUrl}/movimientoConsulta/noCuadrados`,
      pedido,
    );
  }

  /** Las líneas del rango sin agrupar, con comprobante, proveedor y CUIT. */
  movimientos(pedido: RangoFechasRequest): Observable<MovimientosContablesResponse> {
    return this.http.post<MovimientosContablesResponse>(
      `${this.coreUrl}/movimientoConsulta/movimientos`,
      pedido,
    );
  }

  /** Un asiento por día (`yyyy-MM-dd`) y número de orden; el core toma el día de calendario. */
  asiento(dia: string, orden: number): Observable<AsientoResponse> {
    return this.http.get<AsientoResponse>(
      `${this.coreUrl}/movimientoConsulta/asiento/${dia}T00:00:00Z/${orden}`,
    );
  }
}
