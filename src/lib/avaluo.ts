/**
 * Avalúo de vivienda: tablas de factores y fórmulas.
 * Los coeficientes vienen de la hoja "Avalúo de vivienda – Tungurahua" (pestaña Factores),
 * basados en la ordenanza de valoración 2026-2027 del cantón Baños, y de referencias de Ambato.
 * Este archivo no depende de React ni de Supabase, para poder probarlo solo.
 */

export interface Opcion<C extends string = string> {
  codigo: C;
  texto: string;
  ayuda?: string;
  coef: number;
}

/* ------------------------------------------------------------ Terreno */

export const FACTORES_TERRENO = {
  f_forma: {
    titulo: 'Forma del lote',
    opciones: [
      { codigo: 'regular', texto: 'Regular', ayuda: 'Rectangular o cuadrado', coef: 1 },
      { codigo: 'irregular_leve', texto: 'Irregular leve', coef: 0.97 },
      { codigo: 'muy_irregular', texto: 'Muy irregular', ayuda: 'O triangular', coef: 0.94 },
    ],
  },
  f_superficie: {
    titulo: 'Tamaño frente al lote típico del sector',
    opciones: [
      { codigo: 'similar', texto: 'Similar', coef: 1 },
      { codigo: 'hasta_2', texto: 'Hasta 2 veces', coef: 0.97 },
      { codigo: 'mas_2', texto: 'Más de 2 veces', coef: 0.94 },
    ],
  },
  f_manzana: {
    titulo: 'Ubicación en la manzana',
    opciones: [
      { codigo: 'esquinero', texto: 'Esquinero', coef: 1 },
      { codigo: 'intermedio', texto: 'Intermedio', ayuda: 'Un frente a la vía', coef: 0.98 },
      { codigo: 'pasaje', texto: 'Pasaje', ayuda: 'O callejón', coef: 0.97 },
      { codigo: 'interior', texto: 'Interior', ayuda: 'Sin frente a vía', coef: 0.95 },
    ],
  },
  f_suelo: {
    titulo: 'Suelo',
    opciones: [
      { codigo: 'firme', texto: 'Firme y seco', coef: 1 },
      { codigo: 'humedo', texto: 'Húmedo', coef: 0.97 },
      { codigo: 'relleno', texto: 'Relleno', ayuda: 'O inestable', coef: 0.95 },
    ],
  },
  f_topografia: {
    titulo: 'Topografía',
    opciones: [
      { codigo: 'plano', texto: 'Plano', coef: 1 },
      { codigo: 'pendiente_leve', texto: 'Pendiente leve', coef: 0.98 },
      { codigo: 'pendiente_fuerte', texto: 'Pendiente fuerte', ayuda: 'O bajo el nivel de la vía', coef: 0.95 },
    ],
  },
  f_servicios: {
    titulo: 'Servicios básicos',
    ayuda: 'Agua potable, alcantarillado y luz',
    opciones: [
      { codigo: 'tres', texto: 'Los tres', coef: 1 },
      { codigo: 'dos', texto: 'Dos', coef: 0.94 },
      { codigo: 'uno', texto: 'Uno', coef: 0.91 },
      { codigo: 'ninguno', texto: 'Ninguno', coef: 0.88 },
    ],
  },
  f_via: {
    titulo: 'Vía de acceso',
    opciones: [
      { codigo: 'asfalto', texto: 'Asfalto u hormigón', coef: 1 },
      { codigo: 'adoquin', texto: 'Adoquín', coef: 0.98 },
      { codigo: 'empedrado', texto: 'Empedrado', coef: 0.94 },
      { codigo: 'lastre', texto: 'Lastre', coef: 0.91 },
      { codigo: 'tierra', texto: 'Tierra', coef: 0.88 },
    ],
  },
  f_complementaria: {
    titulo: 'Infraestructura complementaria',
    ayuda: 'Aceras, bordillos, alumbrado y recolección de basura',
    opciones: [
      { codigo: 'completa', texto: 'Completa', coef: 1 },
      { codigo: 'parcial', texto: 'Parcial', coef: 0.965 },
      { codigo: 'ninguna', texto: 'Ninguna', coef: 0.93 },
    ],
  },
} as const satisfies Record<string, { titulo: string; ayuda?: string; opciones: Opcion[] }>;

export type ClaveFactor = keyof typeof FACTORES_TERRENO;
export const CLAVES_FACTOR = Object.keys(FACTORES_TERRENO) as ClaveFactor[];
export type Factores = { [K in ClaveFactor]: (typeof FACTORES_TERRENO)[K]['opciones'][number]['codigo'] };

export const FACTORES_POR_DEFECTO: Factores = {
  f_forma: 'regular',
  f_superficie: 'similar',
  f_manzana: 'intermedio',
  f_suelo: 'firme',
  f_topografia: 'plano',
  f_servicios: 'tres',
  f_via: 'asfalto',
  f_complementaria: 'completa',
};

/** Relación frente/fondo: fondo/frente ≤ 3 → 1,00; de 3 a 5 → 0,97; más de 5 → 0,94. */
export function coefFrenteFondo(frente: number | null, fondo: number | null): number | null {
  if (!frente || !fondo || frente <= 0 || fondo <= 0) return null;
  const r = fondo / frente;
  return r <= 3 ? 1 : r <= 5 ? 0.97 : 0.94;
}

/** Valores de suelo de referencia en Ambato (municipio, bienio 2026-2027). */
export const SUELO_REFERENCIA = [
  { zona: 'Centro (parque Cevallos)', valor: 1350, nota: 'Rango 1.200 a 1.500' },
  { zona: 'Máximo comercial', valor: 2090 },
  { zona: 'Pinllo', valor: 205 },
  { zona: 'Quisapincha', valor: 104.5 },
  { zona: 'Atahualpa y Picaihua', valor: 83.58, nota: 'Hasta' },
  { zona: 'Montalvo y Totoras', valor: 41.8 },
  { zona: 'Pasa y San Fernando', valor: 26.12 },
  { zona: 'Zona agrícola', valor: 14, nota: 'Rango 13 a 15' },
];

/* ------------------------------------------------------- Construcción */

export const ESTRUCTURAS = [
  { codigo: 'hormigon', texto: 'Hormigón armado', vida: 75, columnaAme: 0 },
  { codigo: 'metalica', texto: 'Metálica', vida: 70, columnaAme: 1 },
  { codigo: 'ladrillo', texto: 'Ladrillo o bloque con columnas', vida: 60, columnaAme: 5 },
  { codigo: 'bloque', texto: 'Bloque sin estructura', vida: 50, columnaAme: 4 },
  { codigo: 'madera', texto: 'Madera', vida: 40, columnaAme: 3 },
  { codigo: 'adobe', texto: 'Adobe, tapial o bahareque', vida: 35, columnaAme: 6 },
] as const;
export type Estructura = (typeof ESTRUCTURAS)[number]['codigo'];

/** Estado de conservación (Heidecke): depreciación según el estado. */
export const ESTADOS_CONSERVACION = [
  { valor: 1, texto: 'Nuevo', ayuda: 'Sin reparaciones', heidecke: 0 },
  { valor: 1.5, texto: 'Muy bueno', heidecke: 0.00032 },
  { valor: 2, texto: 'Bueno', ayuda: 'Mantenimiento normal', heidecke: 0.0252 },
  { valor: 2.5, texto: 'Bueno a reparaciones sencillas', heidecke: 0.0809 },
  { valor: 3, texto: 'Reparaciones sencillas', heidecke: 0.181 },
  { valor: 3.5, texto: 'Sencillas a importantes', heidecke: 0.332 },
  { valor: 4, texto: 'Reparaciones importantes', heidecke: 0.526 },
  { valor: 4.5, texto: 'Importantes a sin valor', heidecke: 0.752 },
  { valor: 5, texto: 'Para demoler', ayuda: 'Sin valor', heidecke: 1 },
] as const;

export const COSTOS_REFERENCIA = [
  { texto: 'Permisos Ambato', valor: 333, nota: 'Costo declarado, suele quedar bajo' },
  { texto: 'Interés social', valor: 490 },
  { texto: 'Económica', valor: 650 },
  { texto: 'Media', valor: 880 },
  { texto: 'Lujo', valor: 1250 },
];

/**
 * Tabla AME de depreciación por edad y material (la que usan los municipios).
 * Columnas: hormigón, hierro, madera fina, madera común, bloque, ladrillo, adobe.
 * Se muestra como referencia junto al método Ross-Heidecke.
 */
const AME: Array<[number, number[]]> = [
  [2, [1, 1, 1, 1, 1, 1, 1]],
  [4, [0.97, 0.97, 0.96, 0.96, 0.95, 0.94, 0.94]],
  [6, [0.93, 0.93, 0.92, 0.9, 0.92, 0.88, 0.88]],
  [8, [0.9, 0.9, 0.88, 0.85, 0.89, 0.86, 0.86]],
  [10, [0.87, 0.86, 0.85, 0.8, 0.86, 0.83, 0.83]],
  [12, [0.84, 0.83, 0.82, 0.75, 0.83, 0.78, 0.78]],
  [14, [0.81, 0.8, 0.79, 0.7, 0.8, 0.74, 0.74]],
  [16, [0.79, 0.78, 0.76, 0.65, 0.77, 0.69, 0.69]],
  [18, [0.76, 0.75, 0.73, 0.6, 0.74, 0.65, 0.65]],
  [20, [0.73, 0.73, 0.71, 0.56, 0.71, 0.61, 0.61]],
  [22, [0.7, 0.7, 0.68, 0.52, 0.68, 0.58, 0.58]],
  [24, [0.68, 0.68, 0.66, 0.48, 0.65, 0.54, 0.54]],
  [26, [0.66, 0.65, 0.63, 0.45, 0.63, 0.52, 0.52]],
  [28, [0.64, 0.63, 0.61, 0.42, 0.61, 0.49, 0.49]],
  [30, [0.62, 0.61, 0.59, 0.4, 0.59, 0.44, 0.44]],
  [32, [0.6, 0.59, 0.57, 0.39, 0.56, 0.39, 0.39]],
  [34, [0.58, 0.57, 0.55, 0.38, 0.53, 0.37, 0.37]],
  [36, [0.56, 0.56, 0.53, 0.37, 0.51, 0.35, 0.35]],
  [38, [0.54, 0.54, 0.51, 0.36, 0.49, 0.34, 0.34]],
  [40, [0.52, 0.53, 0.49, 0.35, 0.47, 0.33, 0.33]],
  [42, [0.51, 0.51, 0.48, 0.34, 0.45, 0.32, 0.32]],
  [44, [0.5, 0.5, 0.46, 0.33, 0.43, 0.31, 0.31]],
  [46, [0.49, 0.48, 0.45, 0.32, 0.42, 0.3, 0.3]],
  [48, [0.48, 0.47, 0.43, 0.31, 0.4, 0.29, 0.29]],
  [50, [0.47, 0.45, 0.42, 0.3, 0.39, 0.28, 0.28]],
  [52, [0.46, 0.44, 0.41, 0.29, 0.37, 0.27, 0.27]],
  [54, [0.45, 0.43, 0.4, 0.29, 0.36, 0.26, 0.26]],
  [56, [0.46, 0.42, 0.39, 0.28, 0.34, 0.25, 0.25]],
  [58, [0.45, 0.41, 0.38, 0.28, 0.33, 0.24, 0.24]],
  [60, [0.44, 0.4, 0.37, 0.28, 0.32, 0.23, 0.23]],
  [64, [0.43, 0.39, 0.36, 0.28, 0.31, 0.22, 0.22]],
  [68, [0.42, 0.38, 0.35, 0.28, 0.3, 0.21, 0.21]],
  [72, [0.41, 0.37, 0.34, 0.28, 0.29, 0.2, 0.2]],
  [76, [0.41, 0.37, 0.33, 0.28, 0.28, 0.2, 0.2]],
  [80, [0.4, 0.36, 0.33, 0.28, 0.27, 0.2, 0.2]],
  [84, [0.4, 0.36, 0.32, 0.28, 0.26, 0.2, 0.2]],
  [88, [0.4, 0.35, 0.32, 0.28, 0.26, 0.2, 0.2]],
  [Infinity, [0.4, 0.35, 0.32, 0.28, 0.25, 0.2, 0.2]],
];

export function factorAme(estructura: Estructura, edad: number): number {
  const columna = ESTRUCTURAS.find((e) => e.codigo === estructura)?.columnaAme ?? 0;
  const fila = AME.find(([hasta]) => edad <= hasta) ?? AME[AME.length - 1];
  return fila[1][columna];
}

/* --------------------------------------------------------- Adicionales */

export const ADICIONALES_SUGERIDOS = [
  { rubro: 'Cerramiento de bloque', unidad: 'm', valor: 70 },
  { rubro: 'Cerramiento de ladrillo', unidad: 'm', valor: 80 },
  { rubro: 'Cerramiento de malla', unidad: 'm', valor: 65 },
  { rubro: 'Muro de hormigón armado', unidad: 'm³', valor: 500 },
  { rubro: 'Patio o vía interior de adoquín', unidad: 'm²', valor: 25 },
  { rubro: 'Aire acondicionado', unidad: 'global', valor: 1200 },
  { rubro: 'Sistema de seguridad', unidad: 'global', valor: 1000 },
];

/* -------------------------------------------------------------- Tipos */

export interface Bloque {
  nombre: string;
  area_m2: number | null;
  estructura: Estructura;
  edad_anios: number | null;
  estado_conservacion: number;
  costo_nuevo_m2: number | null;
}

export interface Adicional {
  rubro: string;
  cantidad: number | null;
  unidad: string;
  valor_unitario: number | null;
}

export interface Comparable {
  referencia: string;
  precio_usd: number | null;
  area_construida_m2: number | null;
  area_terreno_m2: number | null;
  f_negociacion: number;
  f_ubicacion: number;
  f_estado: number;
  f_superficie: number;
}

export interface DatosAvaluo extends Factores {
  cod_propiedad: number | null;
  propietario: string;
  direccion: string;
  parroquia: string;
  canton: string;
  proposito: 'compraventa' | 'credito' | 'referencia' | 'particion' | 'otro';
  fecha: string;
  area_terreno_m2: number | null;
  frente_m: number | null;
  fondo_m: number | null;
  valor_base_m2: number | null;
  peso_mercado: number;
  pct_realizacion: number;
  avaluo_catastral: number | null;
  notas: string;
  bloques: Bloque[];
  adicionales: Adicional[];
  comparables: Comparable[];
}

/* ----------------------------------------------------------- Cálculos */

const n = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const redondear = (v: number) => Math.round(v * 100) / 100;

export function calcularTerreno(d: Pick<DatosAvaluo, ClaveFactor | 'area_terreno_m2' | 'frente_m' | 'fondo_m' | 'valor_base_m2'>) {
  const frenteFondo = coefFrenteFondo(d.frente_m, d.fondo_m);
  const coeficientes = [
    { titulo: 'Relación frente/fondo', texto: frenteFondo == null ? 'Sin medidas' : `Fondo/frente ${(n(d.fondo_m) / n(d.frente_m)).toFixed(1)}`, coef: frenteFondo ?? 1 },
    ...CLAVES_FACTOR.map((clave) => {
      const f = FACTORES_TERRENO[clave];
      const op = (f.opciones as readonly Opcion[]).find((o) => o.codigo === d[clave]) ?? f.opciones[0];
      return { titulo: f.titulo, texto: op.texto, coef: op.coef };
    }),
  ];
  const fa = coeficientes.reduce((p, c) => p * c.coef, 1);
  const listo = n(d.area_terreno_m2) > 0 && n(d.valor_base_m2) > 0;
  const m2Corregido = n(d.valor_base_m2) * fa;
  return { coeficientes, fa, m2Corregido, valor: listo ? redondear(n(d.area_terreno_m2) * m2Corregido) : 0, listo };
}

export function calcularBloque(b: Bloque) {
  const estructura = ESTRUCTURAS.find((e) => e.codigo === b.estructura) ?? ESTRUCTURAS[0];
  const estado = ESTADOS_CONSERVACION.find((e) => e.valor === b.estado_conservacion) ?? ESTADOS_CONSERVACION[2];
  const e = Math.min(n(b.edad_anios) / estructura.vida, 1);
  const ross = 0.5 * (e + e * e);
  const depreciacion = ross + (1 - ross) * estado.heidecke;
  const listo = n(b.area_m2) > 0 && n(b.costo_nuevo_m2) > 0 && b.edad_anios != null;
  const valor = listo ? redondear(n(b.area_m2) * n(b.costo_nuevo_m2) * (1 - depreciacion)) : 0;
  return { vida: estructura.vida, ross, heidecke: estado.heidecke, depreciacion, factorConservacion: 1 - depreciacion, ame: factorAme(b.estructura, n(b.edad_anios)), valor, listo };
}

export const subtotalAdicional = (a: Adicional) => redondear(n(a.cantidad) * n(a.valor_unitario));

export function calcularComparable(c: Comparable) {
  const factor = c.f_negociacion * c.f_ubicacion * c.f_estado * c.f_superficie;
  const listo = n(c.precio_usd) > 0 && n(c.area_construida_m2) > 0;
  return { factor, usdM2: listo ? (n(c.precio_usd) / n(c.area_construida_m2)) * factor : 0, listo };
}

export function calcularAvaluo(d: DatosAvaluo) {
  const terreno = calcularTerreno(d);
  const bloques = d.bloques.map(calcularBloque);
  const valorConstrucciones = redondear(bloques.reduce((s, b) => s + b.valor, 0));
  const areaConstruida = d.bloques.reduce((s, b) => s + n(b.area_m2), 0);
  const valorAdicionales = redondear(d.adicionales.reduce((s, a) => s + subtotalAdicional(a), 0));
  const valorCosto = redondear(terreno.valor + valorConstrucciones + valorAdicionales);

  const comparables = d.comparables.map(calcularComparable);
  const validos = comparables.filter((c) => c.listo).map((c) => c.usdM2);
  const promedio = validos.length ? validos.reduce((s, v) => s + v, 0) / validos.length : null;
  const desviacion =
    validos.length > 1 && promedio ? Math.sqrt(validos.reduce((s, v) => s + (v - promedio) ** 2, 0) / (validos.length - 1)) : null;
  const variacion = desviacion != null && promedio ? desviacion / promedio : null;
  const valorMercado = promedio != null && areaConstruida > 0 ? redondear(promedio * areaConstruida) : null;

  const peso = valorMercado == null ? 0 : d.peso_mercado;
  const valorComercial = redondear(valorCosto * (1 - peso) + n(valorMercado) * peso);
  const valorRealizacion = redondear(valorComercial * d.pct_realizacion);
  const relacionCatastral = n(d.avaluo_catastral) > 0 ? valorComercial / n(d.avaluo_catastral) : null;

  return {
    terreno,
    bloques,
    valorConstrucciones,
    areaConstruida,
    valorAdicionales,
    valorCosto,
    comparables,
    promedioUsdM2: promedio,
    variacion,
    valorMercado,
    pesoUsado: peso,
    valorComercial,
    valorRealizacion,
    relacionCatastral,
  };
}
export type ResultadoAvaluo = ReturnType<typeof calcularAvaluo>;

/** Avalúo vacío con los valores por defecto. */
export function avaluoNuevo(hoy: string): DatosAvaluo {
  return {
    ...FACTORES_POR_DEFECTO,
    cod_propiedad: null,
    propietario: '',
    direccion: '',
    parroquia: '',
    canton: 'Ambato',
    proposito: 'compraventa',
    fecha: hoy,
    area_terreno_m2: null,
    frente_m: null,
    fondo_m: null,
    valor_base_m2: null,
    peso_mercado: 0.5,
    pct_realizacion: 0.85,
    avaluo_catastral: null,
    notas: '',
    bloques: [],
    adicionales: [],
    comparables: [],
  };
}

export function bloqueNuevo(numero: number, anterior?: Bloque): Bloque {
  const nombres = ['Planta baja', 'Planta alta', 'Segundo piso alto', 'Terraza o altillo'];
  return {
    nombre: nombres[numero] ?? `Bloque ${numero + 1}`,
    area_m2: null,
    estructura: anterior?.estructura ?? 'hormigon',
    edad_anios: anterior?.edad_anios ?? null,
    estado_conservacion: anterior?.estado_conservacion ?? 2,
    costo_nuevo_m2: anterior?.costo_nuevo_m2 ?? null,
  };
}

export function comparableNuevo(): Comparable {
  return { referencia: '', precio_usd: null, area_construida_m2: null, area_terreno_m2: null, f_negociacion: 0.93, f_ubicacion: 1, f_estado: 1, f_superficie: 1 };
}
