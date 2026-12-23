import type { PerfilItem } from '../core/api/auth-api.service';

/**
 * Usuarios de demostración del taller. Entran con su DNI y la contraseña común.
 *
 * - Ana es creadora en la DGPP, con bandejas propias.
 * - Luis (aprobador) y Carla (creador y aprobador), del Ministerio de Economía y Finanzas, están ocultos en el login.
 * - Rosa, Jorge, Elena y Mario recorren el clasificador programático de Relaciones Exteriores:
 *   creador, revisor, evaluador (DGPP) y aprobador.
 *
 * Son datos de ejemplo: no hay contraseñas reales ni se validan contra un servidor.
 */
export const CONTRASENA_DEMO = 'Taller2026*';

export interface UsuarioDemo {
  id: string;
  dni: string;
  email: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  /** Qué muestra en el panel de usuarios del login. */
  descripcion: string;
  /** No sale en la lista del login, aunque se puede entrar con su DNI. */
  oculto?: boolean;
  perfiles: PerfilItem[];
}

const ENTIDAD = {
  entidad: 'Ministerio de Economía y Finanzas',
  entidadId: 'ent-mef',
  entidadCodigo: '0001',
  entidadSiglas: 'MEF',
  ue: null,
  ueId: null,
  ueSiglas: null,
  unidad: 'Oficina General de Administración',
  unidadSigla: 'OGA',
  oficina: '111110008001 M. DE RELACIONES EXTERIORES - SECRETARÍA GENERAL',
  unidadId: 'uo-oga',
  procedimiento: 'Clasificador programático',
  procedimientoCodigo: 'CLP',
  nivelAmbito: 'PLIEGO' as const,
  entidadAmbitoId: 'amb-gn',
  entidadAmbitoCodigo: 'GN',
};

/** Ministerio de Relaciones Exteriores: sus solicitudes de clasificador pasan por Revisor, Evaluador (DGPP) y Aprobador. */
export const ENTIDAD_RREE = {
  ...ENTIDAD,
  entidad: 'Ministerio de Relaciones Exteriores',
  entidadId: 'ent-rree',
  entidadCodigo: '0008',
  entidadSiglas: 'RREE',
  unidad: 'Secretaría General',
  unidadSigla: 'SG',
  unidadId: 'uo-rree-sg',
};

const DGPP = {
  ...ENTIDAD,
  unidad: 'Dirección General de Presupuesto Público',
  unidadSigla: 'DGPP',
  entidadId: 'ent-dgpp',
  oficina: 'Dirección General de Presupuesto Público',
  unidadId: 'uo-dgpp',
};

type RolDemo = 'CREADOR' | 'REVISOR' | 'EVALUADOR' | 'APROBADOR';

function perfil(id: string, rolCodigo: RolDemo, rol: string, perfilFuncional: string, entidad = ENTIDAD): PerfilItem {
  return { id, ...entidad, rol, rolCodigo, perfilFuncional };
}

function usuarioDelFlujo(
  id: string,
  dni: string,
  nombres: string,
  apellidoPaterno: string,
  apellidoMaterno: string,
  rolCodigo: RolDemo,
  rol: string,
  entidad: typeof ENTIDAD,
): UsuarioDemo {
  return {
    id,
    dni,
    email: `${nombres}.${apellidoPaterno}@taller.pe`.toLowerCase(),
    nombres,
    apellidoPaterno,
    apellidoMaterno,
    descripcion: `${rol} · ${entidad === DGPP ? 'DGPP' : 'Relaciones Exteriores'} (clasificador programático)`,
    perfiles: [perfil(`perfil-${id}`, rolCodigo, rol, `${rol} de clasificador programático`, entidad)],
  };
}

export const USUARIOS_DEMO: UsuarioDemo[] = [
  {
    id: 'usr-ana',
    dni: '11111111',
    email: 'ana.torres@taller.pe',
    nombres: 'Ana',
    apellidoPaterno: 'Torres',
    apellidoMaterno: 'Díaz',
    descripcion: 'Creador · DGPP (clasificador programático)',
    perfiles: [perfil('perfil-ana-creador', 'CREADOR', 'Creador', 'Creador de clasificador programático', DGPP)],
  },
  {
    id: 'usr-luis',
    dni: '22222222',
    email: 'luis.ramirez@taller.pe',
    oculto: true,
    nombres: 'Luis',
    apellidoPaterno: 'Ramírez',
    apellidoMaterno: 'Soto',
    descripcion: 'Aprobador: aprueba, observa o rechaza',
    perfiles: [perfil('perfil-luis-aprobador', 'APROBADOR', 'Aprobador', 'Aprobador del clasificador programático')],
  },
  {
    id: 'usr-carla',
    dni: '33333333',
    email: 'carla.mendoza@taller.pe',
    oculto: true,
    nombres: 'Carla',
    apellidoPaterno: 'Mendoza',
    apellidoMaterno: 'Ríos',
    descripcion: 'Dos perfiles: creador y aprobador (cambia de perfil)',
    perfiles: [
      perfil('perfil-carla-creador', 'CREADOR', 'Creador', 'Operador del clasificador programático'),
      perfil('perfil-carla-aprobador', 'APROBADOR', 'Aprobador', 'Aprobador del clasificador programático'),
    ],
  },
  usuarioDelFlujo('usr-rosa', '44444444', 'Rosa', 'Quispe', 'Huamán', 'CREADOR', 'Creador', ENTIDAD_RREE),
  usuarioDelFlujo('usr-jorge', '55555555', 'Jorge', 'Salas', 'Vega', 'REVISOR', 'Revisor', ENTIDAD_RREE),
  usuarioDelFlujo('usr-elena', '66666666', 'Elena', 'Paredes', 'Campos', 'EVALUADOR', 'Evaluador', DGPP),
  usuarioDelFlujo('usr-mario', '77777777', 'Mario', 'Cárdenas', 'León', 'APROBADOR', 'Aprobador', ENTIDAD_RREE),
];

for (const usuario of USUARIOS_DEMO) {
  const usuarioNombre = `${usuario.nombres} ${usuario.apellidoPaterno} ${usuario.apellidoMaterno}`;
  usuario.perfiles = usuario.perfiles.map((p) => ({ ...p, usuarioNombre }));
}

export function buscarUsuarioPorPerfil(perfilId: string): { usuario: UsuarioDemo; perfil: PerfilItem } | null {
  for (const usuario of USUARIOS_DEMO) {
    const encontrado = usuario.perfiles.find((p) => p.id === perfilId);
    if (encontrado) return { usuario, perfil: encontrado };
  }
  return null;
}
