import type { RegistroClasificador } from './clasificador-programatico.model';
import { ENTIDADES_CLASIFICADAS } from './entidades.mock';

/** El registro «dgpp-1» del clasificador, con la vigencia en Programación cambiada a «Si», para tres entidades. */
export const REGISTROS_MODIFICADOS_DGPP: RegistroClasificador[] = ENTIDADES_CLASIFICADAS.slice(0, 3).map((entidad, i) => ({
  id: i === 0 ? 'dgpp-1' : `dgpp-1|${entidad.id}`,
  procesos: ['P', 'G'],
  categoriaPresupuestaria: 'APNOP',
  tipoCadena: 'actividad',
  estructura: {
    producto: { id: 'producto-3000144', codigo: '3000144', nombre: '' },
    actividad: { id: 'actividad-5000991', codigo: '5000991', nombre: 'Obligaciones previsionales' },
    funcional: { id: 'funcional', funcion: '24 Previsión social', division: '052 Previsión social', grupo: '0116 Sistema de pensiones' },
  },
  entidad,
  modificacion: { programacion: 'Si', gestion: 'Si', vigente: 'Si' },
}));
