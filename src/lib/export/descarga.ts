/** Descarga un texto como archivo desde el navegador (sin servidor). */
export function descargarArchivo(
  nombre: string,
  contenido: string,
  tipo: string,
): void {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  // Firefox y Safari leen la URL después del clic: se libera más tarde.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
