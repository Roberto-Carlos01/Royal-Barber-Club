const ENTIDADES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escaparHtml(texto: string | null | undefined): string {
  return (texto ?? '').replace(/[&<>"']/g, (caracter) => ENTIDADES[caracter]);
}
