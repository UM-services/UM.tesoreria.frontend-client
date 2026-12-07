/** Rango máximo del core (`app.contabilidad.consulta.max-dias`); cuenta los dos extremos. */
export const MAXIMO_DIAS = 400;
/** Desde esta cantidad de días se avisa que la consulta puede tardar. */
export const AVISO_DIAS = 31;

const MS_POR_DIA = 86_400_000;
const FECHA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

function dos(n: number): string {
  return String(n).padStart(2, '0');
}

/** Primer y último día del mes actual, con las partes locales de la fecha (no `toISOString`, que corre el día). */
export function mesActual(): { desde: string; hasta: string } {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = hoy.getMonth();
  const ultimo = new Date(anio, mes + 1, 0).getDate();
  return { desde: `${anio}-${dos(mes + 1)}-01`, hasta: `${anio}-${dos(mes + 1)}-${dos(ultimo)}` };
}

/** Días del rango con los dos extremos incluidos, igual que el core (`hasta - desde + 1`). */
export function diasDelRango(desde: string, hasta: string): number {
  const a = FECHA_ISO.exec(desde);
  const b = FECHA_ISO.exec(hasta);
  if (!a || !b) return 0;
  const inicio = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
  const fin = Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]));
  return Math.round((fin - inicio) / MS_POR_DIA) + 1;
}

/** Motivo por el que el rango no sirve; vacío si es válido o si falta alguna fecha. */
export function problemaDelRango(desde: string, hasta: string): string {
  if (!desde || !hasta) return '';
  if (desde > hasta) return 'La fecha desde no puede ser posterior a la fecha hasta.';
  const dias = diasDelRango(desde, hasta);
  if (dias > MAXIMO_DIAS) {
    return `El rango tiene ${dias} días y el máximo es ${MAXIMO_DIAS}: acorte el rango.`;
  }
  return '';
}

/** Pedido al core con las fechas a medianoche UTC, como el Libro Diario; `null` si el rango no sirve. */
export function pedidoDelRango(
  desde: string,
  hasta: string,
): { desde: string; hasta: string } | null {
  if (!FECHA_ISO.test(desde) || !FECHA_ISO.test(hasta) || problemaDelRango(desde, hasta))
    return null;
  return { desde: `${desde}T00:00:00Z`, hasta: `${hasta}T00:00:00Z` };
}

/** Diferencia debe − haber en importe, comparada en centavos enteros; 0 si cuadra. */
export function diferenciaEnCentavos(
  debe: number | null | undefined,
  haber: number | null | undefined,
): number {
  return (Math.round((debe ?? 0) * 100) - Math.round((haber ?? 0) * 100)) / 100;
}

/** Ruta de la consulta de un asiento: día `yyyy-MM-dd` y orden. */
export function rutaAsiento(
  fechaContable: string | null | undefined,
  orden: number | null | undefined,
): string[] | null {
  const dia = /^(\d{4}-\d{2}-\d{2})/.exec(fechaContable ?? '')?.[1];
  return dia && orden ? ['/consultas/asiento', dia, String(orden)] : null;
}
