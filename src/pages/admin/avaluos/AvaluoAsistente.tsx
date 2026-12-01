import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, Check, ChevronUp, Copy, MessageCircle, Printer, Save } from 'lucide-react';
import { Button, Card, EstadoVacio, Skeleton } from '../../../components/ui/basicos';
import { useToast } from '../../../components/ui/Toast';
import { avaluoNuevo, calcularAvaluo } from '../../../lib/avaluo';
import type { DatosAvaluo, Estructura } from '../../../lib/avaluo';
import { exigir, mensajeError, useConsulta } from '../../../lib/datos';
import { supabase } from '../../../lib/supabase';
import { cn, hoyEcuador, usd } from '../../../lib/utilidades';
import { PasoAdicionales, PasoConstruccion, PasoDatos, PasoFactores, PasoMercado, PasoTerreno } from './Pasos';
import type { PropiedadRoomi, PropsPaso } from './Pasos';
import { PasoResultado, textoResumen } from './Resultado';

const PASOS = [
  { titulo: 'Datos', componente: PasoDatos },
  { titulo: 'Terreno', componente: PasoTerreno },
  { titulo: 'Factores', componente: PasoFactores },
  { titulo: 'Construcción', componente: PasoConstruccion },
  { titulo: 'Adicionales', componente: PasoAdicionales },
  { titulo: 'Mercado', componente: PasoMercado },
  { titulo: 'Resultado', componente: PasoResultado },
];

const num = (v: unknown) => (v == null ? null : Number(v));

async function cargarAvaluo(cod: number): Promise<DatosAvaluo | null> {
  const [cab, bloques, adicionales, comparables] = await Promise.all([
    supabase.from('avaluo_vivienda').select('*').eq('cod_avaluo_vivienda', cod).maybeSingle(),
    supabase.from('avaluo_bloque').select('*').eq('cod_avaluo_vivienda', cod).order('orden'),
    supabase.from('avaluo_adicional').select('*').eq('cod_avaluo_vivienda', cod).order('orden'),
    supabase.from('avaluo_comparable').select('*').eq('cod_avaluo_vivienda', cod).order('orden'),
  ]);
  const a = exigir(cab);
  if (!a) return null;
  return {
    cod_propiedad: a.cod_propiedad,
    propietario: a.propietario ?? '',
    direccion: a.direccion,
    parroquia: a.parroquia ?? '',
    canton: a.canton,
    proposito: a.proposito as DatosAvaluo['proposito'],
    fecha: a.fecha,
    area_terreno_m2: num(a.area_terreno_m2),
    frente_m: num(a.frente_m),
    fondo_m: num(a.fondo_m),
    valor_base_m2: num(a.valor_base_m2),
    f_forma: a.f_forma as DatosAvaluo['f_forma'],
    f_superficie: a.f_superficie as DatosAvaluo['f_superficie'],
    f_manzana: a.f_manzana as DatosAvaluo['f_manzana'],
    f_suelo: a.f_suelo as DatosAvaluo['f_suelo'],
    f_topografia: a.f_topografia as DatosAvaluo['f_topografia'],
    f_servicios: a.f_servicios as DatosAvaluo['f_servicios'],
    f_via: a.f_via as DatosAvaluo['f_via'],
    f_complementaria: a.f_complementaria as DatosAvaluo['f_complementaria'],
    peso_mercado: Number(a.peso_mercado),
    pct_realizacion: Number(a.pct_realizacion),
    avaluo_catastral: num(a.avaluo_catastral),
    notas: a.notas ?? '',
    bloques: exigir(bloques).map((b) => ({
      nombre: b.nombre,
      area_m2: num(b.area_m2),
      estructura: b.estructura as Estructura,
      edad_anios: b.edad_anios,
      estado_conservacion: Number(b.estado_conservacion),
      costo_nuevo_m2: num(b.costo_nuevo_m2),
    })),
    adicionales: exigir(adicionales).map((x) => ({ rubro: x.rubro, cantidad: num(x.cantidad), unidad: x.unidad, valor_unitario: num(x.valor_unitario) })),
    comparables: exigir(comparables).map((c) => ({
      referencia: c.referencia,
      precio_usd: num(c.precio_usd),
      area_construida_m2: num(c.area_construida_m2),
      area_terreno_m2: num(c.area_terreno_m2),
      f_negociacion: Number(c.f_negociacion),
      f_ubicacion: Number(c.f_ubicacion),
      f_estado: Number(c.f_estado),
      f_superficie: Number(c.f_superficie),
    })),
  };
}

/** Resumen en vivo: se actualiza con cada dato. */
function ResumenVivo({ r, paso, onIr }: { r: ReturnType<typeof calcularAvaluo>; paso: number; onIr: (p: number) => void }) {
  const filas: Array<[string, string, number]> = [
    ['Terreno', usd(r.terreno.valor), 2],
    ['Construcciones', usd(r.valorConstrucciones), 3],
    ['Adicionales', usd(r.valorAdicionales), 4],
    ['Valor por costo', usd(r.valorCosto), 6],
    ['Valor por mercado', r.valorMercado == null ? '—' : usd(r.valorMercado), 5],
  ];
  return (
    <div>
      <dl className="space-y-1">
        {filas.map(([k, v, p]) => (
          <button key={k} type="button" onClick={() => onIr(p)} className={cn('flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-sm transition hover:bg-surface-2', paso === p && 'bg-surface-2')}>
            <dt className="text-muted">{k}</dt>
            <dd className="font-medium text-text">{v}</dd>
          </button>
        ))}
      </dl>
      <div className="mt-3 rounded-2xl bg-primary-grad px-4 py-3 text-white">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/80">Valor comercial</p>
        <p className="text-2xl font-semibold">{usd(r.valorComercial)}</p>
        <p className="text-xs text-white/80">Realización {usd(r.valorRealizacion)}</p>
      </div>
    </div>
  );
}

export default function AvaluoAsistente() {
  const { id } = useParams();
  const navegar = useNavigate();
  const toast = useToast();
  const cod = id && id !== 'nuevo' ? Number(id) : null;

  const existente = useConsulta(async () => (cod ? cargarAvaluo(cod) : null), [cod]);
  const propiedades = useConsulta(
    async () =>
      exigir(
        await supabase
          .from('propiedad')
          .select('cod_propiedad, nombre_comercial, direccion, precio_usd, area_terreno_m2, area_construccion_m2, estado, sector(nombre, ciudad)')
          .order('nombre_comercial'),
      ) as PropiedadRoomi[],
    [],
  );

  const [d, setD] = useState<DatosAvaluo>(() => avaluoNuevo(hoyEcuador()));
  const [paso, setPaso] = useState(0);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const [sucio, setSucio] = useState(false);
  const [resumenAbierto, setResumenAbierto] = useState(false);

  useEffect(() => {
    if (existente.datos) {
      setD(existente.datos);
      setPaso(6);
      setSucio(false);
    }
  }, [existente.datos]);

  // Avisa antes de cerrar la pestaña con cambios sin guardar.
  useEffect(() => {
    if (!sucio) return;
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', aviso);
    return () => window.removeEventListener('beforeunload', aviso);
  }, [sucio]);

  const r = useMemo(() => calcularAvaluo(d), [d]);
  const set = useCallback((cambio: Partial<DatosAvaluo>) => {
    setD((x) => ({ ...x, ...cambio }));
    setSucio(true);
  }, []);

  const ir = (p: number) => {
    setPaso(Math.max(0, Math.min(PASOS.length - 1, p)));
    setResumenAbierto(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const validar = (): Record<string, string> => {
    const e: Record<string, string> = {};
    if (d.direccion.trim().length < 3) e.direccion = 'Escribe la dirección o el sector.';
    d.bloques.forEach((b, i) => {
      if (!b.area_m2) e[`bloque${i}.area`] = 'Falta el área.';
      if (b.edad_anios == null) e[`bloque${i}.edad`] = 'Faltan los años.';
      if (b.costo_nuevo_m2 == null) e[`bloque${i}.costo`] = 'Falta el costo nuevo.';
    });
    d.comparables.forEach((c, i) => {
      if (!c.precio_usd) e[`comparable${i}.precio`] = 'Falta el precio.';
      if (!c.area_construida_m2) e[`comparable${i}.area`] = 'Faltan los m².';
    });
    return e;
  };

  const siguiente = () => {
    if (paso === 0 && d.direccion.trim().length < 3) {
      setErrores({ direccion: 'Escribe la dirección o el sector para continuar.' });
      return;
    }
    setErrores({});
    ir(paso + 1);
  };

  const guardar = async (terminado: boolean) => {
    const e = validar();
    setErrores(e);
    if (Object.keys(e).length) {
      const primero = Object.keys(e)[0];
      const pasoError = primero === 'direccion' ? 0 : primero.startsWith('bloque') ? 3 : 5;
      ir(pasoError);
      toast.error('Faltan datos para guardar', 'Completa los campos marcados o quita el bloque o comparable incompleto.');
      return;
    }
    setGuardando(true);
    const { data, error } = await supabase.rpc('guardar_avaluo_vivienda', {
      p_cod: cod as number,
      p_datos: {
        cod_propiedad: d.cod_propiedad ?? '',
        propietario: d.propietario,
        direccion: d.direccion,
        parroquia: d.parroquia,
        canton: d.canton,
        proposito: d.proposito,
        fecha: d.fecha,
        area_terreno_m2: d.area_terreno_m2 ?? '',
        frente_m: d.frente_m ?? '',
        fondo_m: d.fondo_m ?? '',
        valor_base_m2: d.valor_base_m2 ?? '',
        f_forma: d.f_forma,
        f_superficie: d.f_superficie,
        f_manzana: d.f_manzana,
        f_suelo: d.f_suelo,
        f_topografia: d.f_topografia,
        f_servicios: d.f_servicios,
        f_via: d.f_via,
        f_complementaria: d.f_complementaria,
        peso_mercado: d.peso_mercado,
        pct_realizacion: d.pct_realizacion,
        avaluo_catastral: d.avaluo_catastral ?? '',
        valor_terreno: r.terreno.valor,
        valor_construcciones: r.valorConstrucciones,
        valor_adicionales: r.valorAdicionales,
        valor_costo: r.valorCosto,
        valor_mercado: r.valorMercado ?? '',
        valor_comercial: r.valorComercial,
        valor_realizacion: r.valorRealizacion,
        notas: d.notas,
        estado: terminado ? 'terminado' : 'borrador',
      },
      p_bloques: d.bloques.map((b, i) => ({ ...b, valor: r.bloques[i].valor })),
      // Los adicionales sin cantidad o sin valor no suman: no se guardan.
      p_adicionales: d.adicionales.filter((a) => a.rubro.trim() && (a.cantidad ?? 0) > 0 && a.valor_unitario != null).map((a) => ({ ...a })),
      p_comparables: d.comparables.map((c) => ({ ...c })),
    });
    setGuardando(false);
    if (error) {
      toast.error('No se pudo guardar el avalúo', mensajeError(error));
      return;
    }
    setSucio(false);
    toast.exito(terminado ? 'Avalúo guardado' : 'Borrador guardado', `${d.direccion.trim()} · ${usd(r.valorComercial)}`);
    if (!cod) navegar(`/admin/avaluos/${data}`, { replace: true });
  };

  const compartir = () => window.open(`https://wa.me/?text=${encodeURIComponent(textoResumen(d, r))}`, '_blank', 'noopener');
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(textoResumen(d, r).replace(/\*/g, ''));
      toast.exito('Resumen copiado');
    } catch {
      toast.error('No se pudo copiar', 'Tu navegador no permitió acceder al portapapeles.');
    }
  };

  if (existente.error || (cod && existente.datos === null && !existente.cargando)) {
    return (
      <Card>
        <EstadoVacio icono={AlertCircle} titulo="No se pudo abrir el avalúo" descripcion={existente.error ?? 'No existe o fue eliminado.'} accion={<Link to="/admin/avaluos"><Button variante="secundario">Volver a avalúos</Button></Link>} />
      </Card>
    );
  }
  if (cod && !existente.datos) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 rounded-full" />
        <Skeleton className="h-[480px] rounded-3xl" />
      </div>
    );
  }

  const Paso = PASOS[paso].componente;
  const props: PropsPaso = { d, set, r, errores, propiedades: propiedades.datos ?? [] };
  const ultimo = paso === PASOS.length - 1;

  return (
    <div className="pb-40 lg:pb-0">
      {/* Encabezado */}
      <div className="mb-4 flex items-center gap-3">
        <Link to="/admin/avaluos" aria-label="Volver a avalúos" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-muted transition hover:text-text">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-medium text-text sm:text-2xl">{cod ? d.direccion || 'Avalúo' : 'Nuevo avalúo'}</h1>
          <p className="text-xs text-muted">{sucio ? 'Cambios sin guardar' : cod ? 'Guardado' : 'Aún no se ha guardado'}</p>
        </div>
        <Button variante="secundario" icono={Save} cargando={guardando} onClick={() => guardar(false)} className="hidden sm:inline-flex">
          Guardar borrador
        </Button>
      </div>

      {/* Pasos */}
      <nav aria-label="Pasos del avalúo" className="-mx-4 mb-5 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {PASOS.map((p, i) => (
          <button
            key={p.titulo}
            type="button"
            onClick={() => (i > 0 && d.direccion.trim().length < 3 ? setErrores({ direccion: 'Escribe la dirección o el sector para continuar.' }) : ir(i))}
            aria-current={i === paso ? 'step' : undefined}
            className={cn(
              'flex h-10 shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] transition',
              i === paso ? 'bg-primary-grad font-medium text-white shadow-primary' : i < paso ? 'bg-primary/10 text-text' : 'bg-surface-2 text-muted',
            )}
          >
            <span className={cn('inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px]', i === paso ? 'bg-white/25' : i < paso ? 'bg-primary text-white' : 'bg-surface')}>
              {i < paso ? <Check className="h-3 w-3" /> : i + 1}
            </span>
            {p.titulo}
          </button>
        ))}
      </nav>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="min-w-0">
          <Paso {...props} />

          {/* Navegación (escritorio) */}
          <div className="mt-8 hidden items-center justify-between gap-3 border-t border-border pt-5 lg:flex">
            <Button variante="secundario" icono={ArrowLeft} onClick={() => ir(paso - 1)} disabled={paso === 0}>
              Atrás
            </Button>
            {ultimo ? (
              <div className="flex flex-wrap gap-2">
                <Button variante="secundario" icono={Copy} onClick={copiar}>
                  Copiar
                </Button>
                <Button variante="secundario" icono={Printer} onClick={() => window.print()}>
                  Imprimir
                </Button>
                <Button variante="secundario" icono={MessageCircle} onClick={compartir}>
                  WhatsApp
                </Button>
                <Button icono={Save} cargando={guardando} onClick={() => guardar(true)}>
                  Guardar avalúo
                </Button>
              </div>
            ) : (
              <Button onClick={siguiente}>
                {paso === 4 || paso === 5 ? 'Siguiente (o saltar)' : 'Siguiente'} <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </Card>

        {/* Resumen en vivo (escritorio) */}
        <aside className="hidden lg:block">
          <Card className="sticky top-24" titulo="Resumen en vivo" subtitulo="Toca una fila para ir a ese paso">
            <ResumenVivo r={r} paso={paso} onIr={ir} />
          </Card>
        </aside>
      </div>

      {/* Barra inferior (celular): valor en vivo, resumen desplegable y navegación */}
      <div className="glass fixed inset-x-3 bottom-[88px] z-40 rounded-[26px] p-2 lg:hidden">
        {resumenAbierto && (
          <div className="animate-fade-up px-2 pb-2 pt-1">
            <ResumenVivo r={r} paso={paso} onIr={ir} />
            {ultimo && (
              <div className="mt-2 grid grid-cols-3 gap-2">
                <Button variante="secundario" tamano="sm" icono={Copy} onClick={copiar}>
                  Copiar
                </Button>
                <Button variante="secundario" tamano="sm" icono={MessageCircle} onClick={compartir}>
                  WhatsApp
                </Button>
                <Button variante="secundario" tamano="sm" icono={Save} onClick={() => guardar(false)}>
                  Borrador
                </Button>
              </div>
            )}
          </div>
        )}
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setResumenAbierto((v) => !v)} aria-expanded={resumenAbierto} className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl px-3 py-1.5 text-left">
            <span className="min-w-0">
              <span className="block text-[11px] text-muted">Valor comercial</span>
              <span className="block truncate text-lg font-semibold leading-tight text-primary">{usd(r.valorComercial)}</span>
            </span>
            <ChevronUp className={cn('h-4 w-4 shrink-0 text-muted transition', !resumenAbierto && 'rotate-180')} />
          </button>
          <button type="button" aria-label="Paso anterior" disabled={paso === 0} onClick={() => ir(paso - 1)} className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface-2 text-text transition disabled:opacity-40">
            <ArrowLeft className="h-5 w-5" />
          </button>
          {ultimo ? (
            <Button icono={Save} cargando={guardando} onClick={() => guardar(true)} className="h-12">
              Guardar
            </Button>
          ) : (
            <Button onClick={siguiente} className="h-12">
              Siguiente <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
