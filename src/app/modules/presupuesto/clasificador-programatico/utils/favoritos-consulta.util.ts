import type { QueryReportParameters } from '../../../../shared/types/query-report.types';
import type { CondicionFiltro } from './filtros-consulta.util';

/** Una consulta guardada: sus parámetros, las columnas que tenía ocultas y las condiciones de sus filtros. */
export interface FavoritoConsulta {
  id: string;
  descripcion: string;
  predeterminado: boolean;
  parametros: QueryReportParameters;
  ocultas: string[];
  condiciones?: CondicionFiltro[];
}

export const CLAVE_FAVORITOS = 'taller-siaf-rp:clasificador-favoritos';

/** Favoritos de todos los usuarios del navegador; vacío si no hay nada guardado o no se puede leer. */
function leerTodos(): Record<string, FavoritoConsulta[]> {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_FAVORITOS) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export const leerFavoritos = (usuario: string): FavoritoConsulta[] => leerTodos()[usuario] ?? [];

export function guardarFavoritos(usuario: string, favoritos: FavoritoConsulta[]): void {
  localStorage.setItem(CLAVE_FAVORITOS, JSON.stringify({ ...leerTodos(), [usuario]: favoritos }));
}
