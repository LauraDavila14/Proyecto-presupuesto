import type { RegistroClasificador } from './clasificador-programatico.model';

/**
 * Registros de la solicitud de modificación de ejemplo, con algunas vigencias ya cambiadas. Sus `id` son los de los
 * registros del clasificador. Van como datos sueltos porque el servicio de solicitudes no puede importar las pantallas.
 */
export const REGISTROS_MODIFICADOS_DE_EJEMPLO: RegistroClasificador[] = [
  {
    id: 'reg-1',
    procesos: ['P', 'G'],
    categoriaPresupuestaria: 'PP',
    tipoCadena: 'actividad',
    estructura: {
      programa: {
        id: 'programa-0062',
        codigo: '0062',
        nombre: 'Optimización de la política de protección y atención a las comunidades peruanas en el exterior',
      },
      producto: { id: 'producto-3000144', codigo: '3000144', nombre: 'Personas reciben servicios consulares en el exterior' },
      actividad: { id: 'actividad-5004339', codigo: '5004339', nombre: 'Atención de trámites consulares y difusión de derechos y deberes de los migrantes' },
      funcional: { id: 'funcional', funcion: '02 Relaciones exteriores', division: '002 Servicio diplomático', grupo: '0002 Servicio diplomático' },
    },
    modificacion: { programacion: 'No', gestion: 'Si', vigente: 'Si' },
  },
  {
    id: 'reg-2',
    procesos: ['P', 'G'],
    categoriaPresupuestaria: 'PP',
    tipoCadena: 'actividad',
    estructura: {
      programa: {
        id: 'programa-0062',
        codigo: '0062',
        nombre: 'Optimización de la política de protección y atención a las comunidades peruanas en el exterior',
      },
      producto: { id: 'producto-3000260', codigo: '3000260', nombre: 'Peruanos en el exterior reciben protección y asistencia' },
      actividad: { id: 'actividad-5002719', codigo: '5002719', nombre: 'Asistencia legal y humanitaria' },
      funcional: { id: 'funcional', funcion: '02 Relaciones exteriores', division: '002 Servicio diplomático', grupo: '0002 Servicio diplomático' },
    },
    modificacion: { programacion: 'No', gestion: 'No', vigente: 'No' },
  },
  {
    id: 'reg-3',
    procesos: ['P', 'G'],
    categoriaPresupuestaria: 'PP',
    tipoCadena: 'inversion',
    estructura: {
      programa: { id: 'programa-0133', codigo: '0133', nombre: 'Fortalecimiento de la representación del Estado peruano en el exterior' },
      proyecto: { id: 'producto-2732524', codigo: '2732524', nombre: 'Mejoramiento de los servicios de representación diplomática en el exterior' },
      actividad: {
        id: 'actividad-0000420',
        codigo: '0000420',
        nombre: 'Adquisición de inmueble para el servicio de acción consular y representación diplomática',
      },
      funcional: { id: 'funcional', funcion: '02 Relaciones exteriores', division: '002 Servicio diplomático', grupo: '0002 Servicio diplomático' },
    },
    modificacion: { programacion: 'Si', gestion: 'No', vigente: 'Si' },
  },
];
