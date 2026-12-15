export interface Intervalo {
  inicio: number;
  fin: number;
}

export interface ParametrosHorarios {
  ventanas: Intervalo[];
  ocupados: Intervalo[];
  duracionMs: number;
  intervaloMs: number;
  inicioMinimo: number;
}

export function seSolapan(a: Intervalo, b: Intervalo): boolean {
  return a.inicio < b.fin && b.inicio < a.fin;
}

export function intersectar(a: Intervalo, b: Intervalo): Intervalo | null {
  const inicio = Math.max(a.inicio, b.inicio);
  const fin = Math.min(a.fin, b.fin);
  return inicio < fin ? { inicio, fin } : null;
}

export function calcularHorariosLibres(parametros: ParametrosHorarios): number[] {
  const { ventanas, ocupados, duracionMs, intervaloMs, inicioMinimo } = parametros;
  const libres: number[] = [];
  for (const ventana of ventanas) {
    for (let inicio = ventana.inicio; inicio + duracionMs <= ventana.fin; inicio += intervaloMs) {
      if (inicio < inicioMinimo) {
        continue;
      }
      const candidato = { inicio, fin: inicio + duracionMs };
      if (!ocupados.some((ocupado) => seSolapan(candidato, ocupado))) {
        libres.push(inicio);
      }
    }
  }
  return libres;
}

export function cabeEnVentanas(candidato: Intervalo, ventanas: Intervalo[]): boolean {
  return ventanas.some((ventana) => candidato.inicio >= ventana.inicio && candidato.fin <= ventana.fin);
}
