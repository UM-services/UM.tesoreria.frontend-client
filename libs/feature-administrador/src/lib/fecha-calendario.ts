const ZONA_FINAL = /(Z|[+-]\d{2}:?\d{2})$/i;

/**
 * Los `T00:00:00Z` del core son fechas de calendario: sin la zona, `umFecha` muestra el día
 * guardado en vez de convertirlo a la hora local (un día antes en Argentina).
 */
export function fechaCalendario(valor: string | null | undefined): string | null {
  return valor ? valor.replace(ZONA_FINAL, '') : null;
}
