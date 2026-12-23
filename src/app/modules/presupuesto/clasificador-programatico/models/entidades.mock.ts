/** Entidades ficticias para «Identificar entidad», que usa la DGPP al registrar en el clasificador (Figma, panel «Seleccionar entidad»). */

export interface EntidadClasificada {
  id: string;
  /** Código de la unidad ejecutora en el clasificador institucional. */
  codigo: string;
  clasificador: string;
  subgrupo: string;
  area: string;
  pliegoCodigo: string;
  pliego: string;
  unidad: string;
}

const AREAS: Record<string, string> = { GR: 'GOBIERNOS REGIONALES', GL: 'GOBIERNOS LOCALES', GN: 'GOBIERNO NACIONAL' };

function entidad(codigo: string, subgrupo: keyof typeof AREAS, pliego: string, unidad: string): EntidadClasificada {
  return {
    id: `entidad-${codigo}`,
    codigo,
    clasificador: 'INSTITUCIONAL',
    subgrupo,
    area: AREAS[subgrupo],
    pliegoCodigo: `${codigo.slice(0, 9)}000`,
    pliego,
    unidad,
  };
}

const region = (codigo: string, departamento: string, unidad: string): EntidadClasificada =>
  entidad(codigo, 'GR', `GOBIERNO REGIONAL DEL DEPARTAMENTO DE ${departamento}`, unidad);

export const ENTIDADES_CLASIFICADAS: EntidadClasificada[] = [
  region('112110457300', 'PIURA', 'EDUCACIÓN PIURA'),
  region('112110445300', 'CAJAMARCA', 'EDUCACIÓN CAJAMARCA'),
  region('112110446300', 'LA LIBERTAD', 'EDUCACIÓN LA LIBERTAD'),
  region('112110458300', 'CUSCO', 'EDUCACIÓN CUSCO'),
  region('112110452300', 'PUNO', 'EDUCACIÓN PUNO'),
  region('112110461300', 'LAMBAYEQUE', 'EDUCACIÓN CHICLAYO'),
  region('112110462300', 'TUMBES', 'EDUCACIÓN TUMBES'),
  region('112110459300', 'SAN MARTÍN', 'EDUCACIÓN SAN MARTÍN'),
  region('112110440300', 'AMAZONAS', 'EDUCACIÓN AMAZONAS'),
  region('112110441300', 'ÁNCASH', 'EDUCACIÓN ÁNCASH'),
  region('112110442300', 'APURÍMAC', 'EDUCACIÓN APURÍMAC'),
  region('112110443300', 'AREQUIPA', 'EDUCACIÓN AREQUIPA'),
  region('112110444300', 'AYACUCHO', 'EDUCACIÓN AYACUCHO'),
  region('112110447300', 'HUANCAVELICA', 'EDUCACIÓN HUANCAVELICA'),
  region('112110448300', 'HUÁNUCO', 'EDUCACIÓN HUÁNUCO'),
  region('112110449300', 'ICA', 'EDUCACIÓN ICA'),
  region('112110450300', 'JUNÍN', 'EDUCACIÓN JUNÍN'),
  region('112110453300', 'LORETO', 'EDUCACIÓN LORETO'),
  region('112110454300', 'MADRE DE DIOS', 'EDUCACIÓN MADRE DE DIOS'),
  region('112110455300', 'MOQUEGUA', 'EDUCACIÓN MOQUEGUA'),
  region('112110456300', 'PASCO', 'EDUCACIÓN PASCO'),
  region('112110460300', 'TACNA', 'EDUCACIÓN TACNA'),
  region('112110463300', 'UCAYALI', 'EDUCACIÓN UCAYALI'),
  entidad('113150101300', 'GL', 'MUNICIPALIDAD PROVINCIAL DE LIMA', 'SERVICIO DE PARQUES DE LIMA'),
  entidad('113040101300', 'GL', 'MUNICIPALIDAD PROVINCIAL DE AREQUIPA', 'MUNICIPALIDAD DE AREQUIPA'),
  entidad('113080101300', 'GL', 'MUNICIPALIDAD PROVINCIAL DEL CUSCO', 'MUNICIPALIDAD DEL CUSCO'),
  entidad('111110011300', 'GN', 'MINISTERIO DE SALUD', 'ADMINISTRACIÓN CENTRAL'),
  entidad('111110010300', 'GN', 'MINISTERIO DE EDUCACIÓN', 'SEDE CENTRAL'),
  entidad('111110008001', 'GN', 'MINISTERIO DE RELACIONES EXTERIORES', 'SECRETARÍA GENERAL'),
];
