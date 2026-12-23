import type { DocumentsRecordsRow } from '../../../../../shared/types/documents-records.types';
import { ItemEstructura, RegistroClasificador } from '../../models/clasificador-programatico.model';
import { etiquetaDe } from '../solicitud/ver-clasificador/etiquetas-registro';

/** «0062 Nombre» → código y nombre; «-» es que la fila no tiene ese nivel. */
function item(fila: DocumentsRecordsRow, clave: string): ItemEstructura | undefined {
  const texto = etiquetaDe(fila, clave);
  if (texto === '-') return undefined;
  const [codigo, ...nombre] = texto.split(' ');
  return { id: `${clave}-${codigo}`, codigo, nombre: nombre.join(' ') };
}

/** El registro que muestra «Detalle de registro de clasificador» a partir de una fila de la pestaña Registros. */
export function registroDesdeFila(fila: DocumentsRecordsRow): RegistroClasificador {
  const proyecto = fila['tipoProducto'] === 'PROYECTO';
  return {
    id: String(fila['recordId']),
    procesos: ['P', 'G'],
    categoriaPresupuestaria: String(fila['categoria']),
    tipoCadena: fila['tipoActividad'] === 'ACTIVIDAD' ? 'actividad' : 'inversion',
    estructura: {
      programa: item(fila, 'programa'),
      ...(proyecto ? { proyecto: item(fila, 'producto') } : { producto: item(fila, 'producto') }),
      actividad: item(fila, 'actividad')!,
      funcional: {
        id: 'funcional',
        funcion: etiquetaDe(fila, 'funcion'),
        division: etiquetaDe(fila, 'division'),
        grupo: etiquetaDe(fila, 'grupoFuncional'),
      },
    },
  };
}
