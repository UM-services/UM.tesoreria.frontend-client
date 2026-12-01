/** Nombre de archivo sugerido desde `Content-Disposition`, si viene. */
export function nombreDesdeCabecera(cabecera: string | null, porDefecto: string): string {
  if (!cabecera) {
    return porDefecto;
  }
  const coincidencia = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cabecera);
  return coincidencia ? decodeURIComponent(coincidencia[1]) : porDefecto;
}

/** Dispara la descarga de un blob en el navegador. */
export function descargar(contenido: Blob, nombre: string): void {
  const url = URL.createObjectURL(contenido);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  URL.revokeObjectURL(url);
}
