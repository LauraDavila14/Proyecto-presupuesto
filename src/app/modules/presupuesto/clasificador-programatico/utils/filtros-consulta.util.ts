import type { QueryReportRow } from '../../../../shared/types/query-report.types';
import { COLUMNAS_CONSULTA } from '../config/clasificador-programatico-consultas.config';

export type OperadorFiltro = 'igual' | 'distinto' | 'contiene';

/** Una condición de «Filtros avanzados»: un campo, cómo se compara y contra qué. */
export interface CondicionFiltro {
  campo: string;
  operador: OperadorFiltro | '';
  valor: string;
}

/** «Año» (el de la fecha desde) y las columnas de la grilla. */
export const CAMPOS_FILTRO = [{ value: 'anio', label: 'Año' }, ...COLUMNAS_CONSULTA.map((c) => ({ value: c.key, label: c.label }))];

export const OPERADORES_FILTRO: { value: OperadorFiltro; label: string }[] = [
  { value: 'igual', label: '=  Es igual a' },
  { value: 'distinto', label: '≠  No es igual a' },
  { value: 'contiene', label: 'Contiene' },
];

export const condicionCompleta = (c: CondicionFiltro): boolean => !!c.campo && !!c.operador && !!c.valor.trim();

/** Texto de la etiqueta de una condición: «Año: 2026», «Año ≠ 2026» o «Programa contiene: 00». */
export function etiquetaDeCondicion({ campo, operador, valor }: CondicionFiltro): string {
  const nombre = CAMPOS_FILTRO.find((c) => c.value === campo)?.label ?? campo;
  if (operador === 'distinto') return `${nombre} ≠ ${valor.trim()}`;
  return operador === 'contiene' ? `${nombre} contiene: ${valor.trim()}` : `${nombre}: ${valor.trim()}`;
}

/** Sin mayúsculas ni tildes. */
const normalizar = (texto: string): string => texto.trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Las filas que cumplen todas las condiciones. */
export function filtrarPorCondiciones(filas: readonly QueryReportRow[], condiciones: readonly CondicionFiltro[]): QueryReportRow[] {
  return filas.filter((fila) =>
    condiciones.every(({ campo, operador, valor }) => {
      const dato = normalizar(campo === 'anio' ? (fila['fechaDesde'] ?? '').slice(-4) : (fila[campo] ?? ''));
      const buscado = normalizar(valor);
      if (operador === 'contiene') return dato.includes(buscado);
      return operador === 'distinto' ? dato !== buscado : dato === buscado;
    }),
  );
}
