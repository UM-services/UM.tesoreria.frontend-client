import { HttpErrorResponse } from '@angular/common/http';

export function mensajeConsulta(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 403) {
      return 'No tiene permisos para consultar esta sede.';
    }
    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }
    if (error.error && typeof error.error.message === 'string' && error.error.message.trim()) {
      return error.error.message;
    }
  }
  return 'No se pudo generar el reporte.';
}
