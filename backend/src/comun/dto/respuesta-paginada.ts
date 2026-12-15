export interface MetaPaginacion {
  pagina: number;
  limite: number;
  total: number;
  totalPaginas: number;
}

export interface RespuestaPaginada<T> {
  datos: T[];
  meta: MetaPaginacion;
}

export function paginar<T>(datos: T[], total: number, pagina: number, limite: number): RespuestaPaginada<T> {
  return {
    datos,
    meta: { pagina, limite, total, totalPaginas: Math.max(1, Math.ceil(total / limite)) },
  };
}
