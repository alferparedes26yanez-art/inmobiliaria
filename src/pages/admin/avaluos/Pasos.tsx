import { Copy, Home, Plus, Sparkles, Trash2 } from 'lucide-react';
import { Button } from '../../../components/ui/basicos';
import {
  ADICIONALES_SUGERIDOS,
  CLAVES_FACTOR,
  COSTOS_REFERENCIA,
  ESTADOS_CONSERVACION,
  ESTRUCTURAS,
  FACTORES_TERRENO,
  SUELO_REFERENCIA,
  bloqueNuevo,
  coefFrenteFondo,
  comparableNuevo,
  subtotalAdicional,
} from '../../../lib/avaluo';
import type { Adicional, Bloque, Comparable, DatosAvaluo, Estructura, ResultadoAvaluo } from '../../../lib/avaluo';
import { cn, numero, usd } from '../../../lib/utilidades';
import { CampoNumero, MiniResumen, OpcionesToque, Seccion, Sugerencias, TituloPaso } from './controles';

export interface PropiedadRoomi {
  cod_propiedad: number;
  nombre_comercial: string;
  direccion: string;
  precio_usd: number;
  area_terreno_m2: number | null;
  area_construccion_m2: number | null;
  estado: string;
  sector: { nombre: string; ciudad: string };
}

export interface PropsPaso {
  d: DatosAvaluo;
  set: (cambio: Partial<DatosAvaluo>) => void;
  r: ResultadoAvaluo;
  errores: Record<string, string>;
  propiedades: PropiedadRoomi[];
}

const coef = (v: number) => v.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
// Con valores muy pequeños (Heidecke 'muy bueno' = 0,032%) se muestran más decimales.
const pct = (v: number) => `${(v * 100).toLocaleString('es-EC', { maximumFractionDigits: v > 0 && v < 0.01 ? 2 : 1 })}%`;

const CANTONES = ['Ambato', 'Baños', 'Pelileo', 'Píllaro', 'Patate', 'Cevallos', 'Quero', 'Mocha', 'Tisaleo'];
const PROPOSITOS = [
  { valor: 'compraventa', texto: 'Compraventa' },
  { valor: 'credito', texto: 'Crédito', ayuda: 'Necesita perito calificado' },
  { valor: 'referencia', texto: 'Referencia' },
  { valor: 'particion', texto: 'Partición' },
  { valor: 'otro', texto: 'Otro' },
] as const;

/* -------------------------------------------------------------- Paso 1 */

export function PasoDatos({ d, set, errores, propiedades }: PropsPaso) {
  const vincular = (cod: string) => {
    const p = propiedades.find((x) => String(x.cod_propiedad) === cod);
    if (!p) return set({ cod_propiedad: null });
    set({
      cod_propiedad: p.cod_propiedad,
      direccion: d.direccion || `${p.direccion}, ${p.sector.nombre}`,
      canton: CANTONES.includes(p.sector.ciudad) ? p.sector.ciudad : d.canton,
      area_terreno_m2: d.area_terreno_m2 ?? p.area_terreno_m2,
      bloques: d.bloques.length || !p.area_construccion_m2 ? d.bloques : [{ ...bloqueNuevo(0), area_m2: p.area_construccion_m2 }],
    });
  };

  return (
    <>
      <TituloPaso numero={1} titulo="Datos rápidos" texto="Dónde está y para qué es el avalúo." />

      <Seccion titulo="¿Es una propiedad de ROOMI?" ayuda="Opcional: completa la dirección y las áreas que ya tenemos.">
        <select className="campo h-12" value={d.cod_propiedad ?? ''} onChange={(e) => vincular(e.target.value)}>
          <option value="">No, es otra vivienda</option>
          {propiedades.map((p) => (
            <option key={p.cod_propiedad} value={p.cod_propiedad}>
              {p.nombre_comercial} · {p.sector.ciudad}
            </option>
          ))}
        </select>
      </Seccion>

      <Seccion titulo="Dirección o sector">
        <input
          className={cn('campo h-12 text-base', errores.direccion && 'border-danger/60')}
          placeholder="Ej.: Av. Los Guaytambos, Ficoa"
          value={d.direccion}
          onChange={(e) => set({ direccion: e.target.value })}
        />
        {errores.direccion && <span className="mt-1 block text-xs text-danger">{errores.direccion}</span>}
      </Seccion>

      <Seccion titulo="Cantón">
        <div className="flex flex-wrap gap-2">
          {CANTONES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => set({ canton: c })}
              className={cn('h-10 rounded-full border px-4 text-sm transition', d.canton === c ? 'border-primary bg-primary/10 font-medium text-text ring-1 ring-primary' : 'border-border bg-surface-2 text-muted hover:text-text')}
            >
              {c}
            </button>
          ))}
        </div>
      </Seccion>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="etiqueta">Parroquia (opcional)</span>
          <input className="campo h-12" placeholder="Ej.: La Matriz" value={d.parroquia} onChange={(e) => set({ parroquia: e.target.value })} />
        </label>
        <label className="block">
          <span className="etiqueta">Propietario (opcional)</span>
          <input className="campo h-12" value={d.propietario} onChange={(e) => set({ propietario: e.target.value })} />
        </label>
      </div>

      <Seccion titulo="Propósito">
        <OpcionesToque etiqueta="Propósito" columnas={3} opciones={PROPOSITOS} valor={d.proposito} onCambio={(v) => set({ proposito: v })} />
      </Seccion>

      <MiniResumen>
        {d.direccion.trim() || 'Sin dirección'} · {d.canton} · {PROPOSITOS.find((p) => p.valor === d.proposito)?.texto}
      </MiniResumen>
    </>
  );
}

/* -------------------------------------------------------------- Paso 2 */

export function PasoTerreno({ d, set, r, errores }: PropsPaso) {
  const ff = coefFrenteFondo(d.frente_m, d.fondo_m);
  const bruto = (d.area_terreno_m2 ?? 0) * (d.valor_base_m2 ?? 0);
  return (
    <>
      <TituloPaso numero={2} titulo="Terreno" texto="Medidas aproximadas sirven. Las encuentras en la escritura o en la carta del predio." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <CampoNumero etiqueta="Área del terreno" sufijo="m²" placeholder="200" valor={d.area_terreno_m2} onCambio={(v) => set({ area_terreno_m2: v })} error={errores.area_terreno_m2} />
        <CampoNumero etiqueta="Frente" sufijo="m" placeholder="10" valor={d.frente_m} onCambio={(v) => set({ frente_m: v })} />
        <CampoNumero
          etiqueta="Fondo"
          sufijo="m"
          placeholder="20"
          valor={d.fondo_m}
          onCambio={(v) => set({ fondo_m: v })}
          ayuda={ff != null ? `Relación fondo/frente ${((d.fondo_m ?? 0) / (d.frente_m ?? 1)).toFixed(1)} → coeficiente ${coef(ff)}` : 'Opcional: corrige el valor si el lote es muy alargado.'}
        />
      </div>

      <Seccion titulo="Valor base del m² del sector" ayuda="Pídelo en Catastros y Avalúos (zona homogénea) o compáralo con terrenos en venta. ¿No lo sabes? Toca una referencia de Ambato y ajústala.">
        <CampoNumero etiqueta="USD por m²" prefijo="$" placeholder="150" valor={d.valor_base_m2} onCambio={(v) => set({ valor_base_m2: v })} error={errores.valor_base_m2} />
        <Sugerencias items={SUELO_REFERENCIA.map((s) => ({ texto: `${s.zona} · ${usd(s.valor)}`, valor: s.valor, nota: s.nota }))} onElegir={(v) => set({ valor_base_m2: v })} />
      </Seccion>

      <MiniResumen valor={bruto > 0 ? usd(bruto) : undefined}>
        {bruto > 0 ? `${numero(d.area_terreno_m2)} m² × ${usd(d.valor_base_m2, true)} (antes de factores)` : 'Falta el área o el valor base del m²'}
      </MiniResumen>
      {r.terreno.listo && <p className="mt-2 px-1 text-xs text-muted">En el siguiente paso se corrige con los factores del lote.</p>}
    </>
  );
}

/* -------------------------------------------------------------- Paso 3 */

export function PasoFactores({ d, set, r }: PropsPaso) {
  return (
    <>
      <TituloPaso numero={3} titulo="Factores del terreno" texto="Toca la opción que más se parezca. Ya vienen las más comunes marcadas." />

      {CLAVES_FACTOR.map((clave) => {
        const f = FACTORES_TERRENO[clave];
        return (
          <Seccion key={clave} titulo={f.titulo} ayuda={'ayuda' in f ? f.ayuda : undefined}>
            <OpcionesToque
              etiqueta={f.titulo}
              opciones={f.opciones.map((o) => ({ valor: o.codigo, texto: o.texto, ayuda: 'ayuda' in o ? o.ayuda : undefined, extra: coef(o.coef) }))}
              valor={d[clave]}
              onCambio={(v) => set({ [clave]: v } as Partial<DatosAvaluo>)}
            />
          </Seccion>
        );
      })}

      <MiniResumen valor={r.terreno.listo ? usd(r.terreno.valor) : undefined}>
        Factor total Fa = {coef(r.terreno.fa)}
        {r.terreno.listo ? ` · m² corregido ${usd(r.terreno.m2Corregido, true)}` : ' · falta el área o el valor base'}
      </MiniResumen>
    </>
  );
}

/* -------------------------------------------------------------- Paso 4 */

function TarjetaBloque({ b, i, total, calculo, cambiar, quitar, duplicar, errores }: {
  b: Bloque;
  i: number;
  total: number;
  calculo: ResultadoAvaluo['bloques'][number];
  cambiar: (c: Partial<Bloque>) => void;
  quitar: () => void;
  duplicar: () => void;
  errores: Record<string, string>;
}) {
  return (
    <div className="rounded-3xl border border-border bg-surface-2/50 p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-grad text-sm font-medium text-white">{i + 1}</span>
        <input className="campo h-10 flex-1 bg-surface font-medium" value={b.nombre} onChange={(e) => cambiar({ nombre: e.target.value })} aria-label="Nombre del piso o bloque" />
        <button type="button" onClick={duplicar} title="Duplicar" aria-label="Duplicar este bloque" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-muted transition hover:text-text">
          <Copy className="h-4 w-4" />
        </button>
        {total > 0 && (
          <button type="button" onClick={quitar} title="Quitar" aria-label="Quitar este bloque" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-muted transition hover:bg-danger/15 hover:text-danger">
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <CampoNumero etiqueta="Área" sufijo="m²" placeholder="100" valor={b.area_m2} onCambio={(v) => cambiar({ area_m2: v })} error={errores[`bloque${i}.area`]} />
        <CampoNumero etiqueta="Años de construida" sufijo="años" placeholder="15" valor={b.edad_anios} onCambio={(v) => cambiar({ edad_anios: v == null ? null : Math.round(v) })} error={errores[`bloque${i}.edad`]} />
      </div>

      <Seccion titulo="Estructura">
        <OpcionesToque
          etiqueta="Estructura"
          columnas={2}
          opciones={ESTRUCTURAS.map((e) => ({ valor: e.codigo, texto: e.texto, extra: `${e.vida} años` }))}
          valor={b.estructura}
          onCambio={(v) => cambiar({ estructura: v as Estructura })}
        />
      </Seccion>

      <Seccion titulo="Estado de conservación">
        <OpcionesToque
          etiqueta="Estado de conservación"
          opciones={ESTADOS_CONSERVACION.map((e) => ({ valor: e.valor, texto: `${String(e.valor).replace('.', ',')} · ${e.texto}`, ayuda: 'ayuda' in e ? e.ayuda : undefined, extra: e.heidecke ? `−${pct(e.heidecke)}` : undefined }))}
          valor={b.estado_conservacion}
          onCambio={(v) => cambiar({ estado_conservacion: v })}
        />
      </Seccion>

      <Seccion titulo="Costo nuevo por m²" ayuda="Lo que costaría construirlo hoy con los mismos materiales. Toca una referencia y ajústala.">
        <CampoNumero etiqueta="USD por m²" prefijo="$" placeholder="650" valor={b.costo_nuevo_m2} onCambio={(v) => cambiar({ costo_nuevo_m2: v })} error={errores[`bloque${i}.costo`]} />
        <Sugerencias items={COSTOS_REFERENCIA.map((c) => ({ texto: `${c.texto} · ${usd(c.valor)}`, valor: c.valor, nota: c.nota }))} onElegir={(v) => cambiar({ costo_nuevo_m2: v })} />
      </Seccion>

      <div className="mt-5 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
        {[
          ['Vida útil', `${calculo.vida} años`],
          ['Edad (Ross)', `−${pct(calculo.ross)}`],
          ['Estado (Heidecke)', `−${pct(calculo.heidecke)}`],
          ['Conserva', pct(calculo.factorConservacion)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-surface px-3 py-2">
            <p className="text-muted">{k}</p>
            <p className="mt-0.5 text-sm font-medium text-text">{v}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 px-1 text-xs text-muted">Referencia municipal (tabla AME por edad y material): conserva {pct(calculo.ame)}.</p>

      <div className="mt-4 flex items-center justify-between rounded-2xl bg-primary/10 px-4 py-3">
        <span className="text-sm text-text">Valor actual de este bloque</span>
        <span className="text-lg font-semibold text-primary">{calculo.listo ? usd(calculo.valor) : '—'}</span>
      </div>
    </div>
  );
}

export function PasoConstruccion({ d, set, r, errores }: PropsPaso) {
  const cambiarBloque = (i: number, c: Partial<Bloque>) => set({ bloques: d.bloques.map((b, j) => (j === i ? { ...b, ...c } : b)) });
  const agregar = () => set({ bloques: [...d.bloques, bloqueNuevo(d.bloques.length, d.bloques[d.bloques.length - 1])] });

  return (
    <>
      <TituloPaso numero={4} titulo="Construcción" texto="Un piso o bloque a la vez. El siguiente copia la estructura, edad, estado y costo del anterior." />

      {d.bloques.length === 0 ? (
        <div className="flex flex-col items-center rounded-3xl border border-dashed border-text/15 px-6 py-10 text-center">
          <Home className="h-8 w-8 text-muted" />
          <p className="mt-3 text-sm font-medium text-text">¿La vivienda tiene construcción?</p>
          <p className="mt-1 text-xs text-muted">Si es solo terreno, sigue al siguiente paso.</p>
          <Button icono={Plus} className="mt-5" onClick={agregar}>
            Agregar planta baja
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {d.bloques.map((b, i) => (
            <TarjetaBloque
              key={i}
              b={b}
              i={i}
              total={d.bloques.length}
              calculo={r.bloques[i]}
              errores={errores}
              cambiar={(c) => cambiarBloque(i, c)}
              quitar={() => set({ bloques: d.bloques.filter((_, j) => j !== i) })}
              duplicar={() => set({ bloques: [...d.bloques.slice(0, i + 1), { ...b, nombre: `${b.nombre} (copia)` }, ...d.bloques.slice(i + 1)] })}
            />
          ))}
          <button
            type="button"
            onClick={agregar}
            className="flex w-full items-center justify-center gap-2 rounded-3xl border border-dashed border-primary/50 py-4 text-sm font-medium text-primary transition hover:bg-primary/5"
          >
            <Plus className="h-4 w-4" /> ¿Hay otro piso o bloque? Agrégalo
          </button>
        </div>
      )}

      <MiniResumen valor={r.valorConstrucciones > 0 ? usd(r.valorConstrucciones) : undefined}>
        {d.bloques.length === 0 ? 'Sin construcción' : `${d.bloques.length} ${d.bloques.length === 1 ? 'bloque' : 'bloques'} · ${numero(r.areaConstruida)} m² construidos`}
      </MiniResumen>
    </>
  );
}

/* -------------------------------------------------------------- Paso 5 */

export function PasoAdicionales({ d, set, r }: PropsPaso) {
  const cambiar = (i: number, c: Partial<Adicional>) => set({ adicionales: d.adicionales.map((a, j) => (j === i ? { ...a, ...c } : a)) });
  const agregar = (s?: (typeof ADICIONALES_SUGERIDOS)[number]) =>
    set({ adicionales: [...d.adicionales, s ? { rubro: s.rubro, unidad: s.unidad, valor_unitario: s.valor, cantidad: null } : { rubro: '', unidad: 'global', valor_unitario: null, cantidad: 1 }] });
  const usados = new Set(d.adicionales.map((a) => a.rubro));

  return (
    <>
      <TituloPaso numero={5} titulo="Adicionales" texto="Opcional. Cerramientos, muros, patios y sistemas que suman al valor." />

      <div className="flex flex-wrap gap-2">
        {ADICIONALES_SUGERIDOS.filter((s) => !usados.has(s.rubro)).map((s) => (
          <button key={s.rubro} type="button" onClick={() => agregar(s)} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3.5 py-2 text-sm text-text transition hover:border-primary/50 active:scale-95">
            <Plus className="h-3.5 w-3.5 text-primary" /> {s.rubro}
          </button>
        ))}
        <button type="button" onClick={() => agregar()} className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-primary/50 px-3.5 py-2 text-sm text-primary">
          <Plus className="h-3.5 w-3.5" /> Otro
        </button>
      </div>

      {d.adicionales.length > 0 && (
        <div className="mt-5 space-y-3">
          {d.adicionales.map((a, i) => (
            <div key={i} className="rounded-3xl border border-border bg-surface-2/50 p-4">
              <div className="flex items-center gap-2">
                <input className="campo h-10 flex-1 bg-surface font-medium" placeholder="Rubro" value={a.rubro} onChange={(e) => cambiar(i, { rubro: e.target.value })} aria-label="Rubro" />
                <button type="button" aria-label="Quitar" onClick={() => set({ adicionales: d.adicionales.filter((_, j) => j !== i) })} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-muted transition hover:bg-danger/15 hover:text-danger">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <CampoNumero etiqueta="Cantidad" sufijo={a.unidad} placeholder="30" valor={a.cantidad} onCambio={(v) => cambiar(i, { cantidad: v })} />
                <CampoNumero etiqueta={`Valor por ${a.unidad}`} prefijo="$" valor={a.valor_unitario} onCambio={(v) => cambiar(i, { valor_unitario: v })} />
              </div>
              <p className="mt-2 text-right text-sm text-muted">
                Subtotal <span className="font-semibold text-text">{usd(subtotalAdicional(a))}</span>
              </p>
            </div>
          ))}
        </div>
      )}

      <MiniResumen valor={r.valorAdicionales > 0 ? usd(r.valorAdicionales) : undefined}>{d.adicionales.length ? `${d.adicionales.length} adicionales` : 'Sin adicionales (puedes seguir)'}</MiniResumen>
    </>
  );
}

/* -------------------------------------------------------------- Paso 6 */

const FACTORES_COMPARABLE = [
  { clave: 'f_ubicacion', titulo: 'Ubicación', opciones: [{ valor: 0.95, texto: 'Mejor que la mía' }, { valor: 1, texto: 'Similar' }, { valor: 1.05, texto: 'Peor' }] },
  { clave: 'f_estado', titulo: 'Estado y edad', opciones: [{ valor: 0.95, texto: 'Mejor que la mía' }, { valor: 1, texto: 'Similar' }, { valor: 1.05, texto: 'Peor' }] },
  { clave: 'f_superficie', titulo: 'Tamaño', opciones: [{ valor: 1.05, texto: 'Más grande' }, { valor: 1, texto: 'Similar' }, { valor: 0.95, texto: 'Más pequeña' }] },
] as const;

export function PasoMercado({ d, set, r, errores, propiedades }: PropsPaso) {
  const cambiar = (i: number, c: Partial<Comparable>) => set({ comparables: d.comparables.map((x, j) => (j === i ? { ...x, ...c } : x)) });
  const referencias = new Set(d.comparables.map((c) => c.referencia));
  const sugeridas = propiedades
    .filter((p) => p.area_construccion_m2 && p.cod_propiedad !== d.cod_propiedad && !referencias.has(p.nombre_comercial))
    .sort((a, b) => Number(b.sector.ciudad === d.canton) - Number(a.sector.ciudad === d.canton));

  const traerDeRoomi = () => {
    const nuevas = sugeridas
      .filter((p) => p.sector.ciudad === d.canton)
      .slice(0, Math.max(0, 6 - d.comparables.length))
      .map((p) => ({ ...comparableNuevo(), referencia: p.nombre_comercial, precio_usd: p.precio_usd, area_construida_m2: p.area_construccion_m2, area_terreno_m2: p.area_terreno_m2 }));
    set({ comparables: [...d.comparables, ...nuevas] });
  };
  const enCanton = sugeridas.filter((p) => p.sector.ciudad === d.canton).length;

  return (
    <>
      <TituloPaso numero={6} titulo="Mercado" texto="Opcional. De 3 a 6 casas parecidas en venta en el sector (Plusvalía, Marketplace, letreros)." />

      <div className="flex flex-wrap gap-2">
        <Button variante="secundario" icono={Plus} onClick={() => set({ comparables: [...d.comparables, comparableNuevo()] })} disabled={d.comparables.length >= 6}>
          Agregar casa en venta
        </Button>
        {enCanton > 0 && d.comparables.length < 6 && (
          <Button variante="secundario" icono={Sparkles} onClick={traerDeRoomi}>
            Usar {Math.min(enCanton, 6 - d.comparables.length)} de ROOMI en {d.canton}
          </Button>
        )}
      </div>

      <div className="mt-5 space-y-4">
        {d.comparables.map((c, i) => {
          const calc = r.comparables[i];
          return (
            <div key={i} className="rounded-3xl border border-border bg-surface-2/50 p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-sm font-medium text-text">{i + 1}</span>
                <input className="campo h-10 flex-1 bg-surface" placeholder="Dirección o link del anuncio" value={c.referencia} onChange={(e) => cambiar(i, { referencia: e.target.value })} aria-label="Referencia" />
                <button type="button" aria-label="Quitar" onClick={() => set({ comparables: d.comparables.filter((_, j) => j !== i) })} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-muted transition hover:bg-danger/15 hover:text-danger">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <CampoNumero etiqueta="Precio" prefijo="$" valor={c.precio_usd} onCambio={(v) => cambiar(i, { precio_usd: v })} error={errores[`comparable${i}.precio`]} />
                <CampoNumero etiqueta="Construidos" sufijo="m²" valor={c.area_construida_m2} onCambio={(v) => cambiar(i, { area_construida_m2: v })} error={errores[`comparable${i}.area`]} />
                <CampoNumero etiqueta="Terreno (opc.)" sufijo="m²" valor={c.area_terreno_m2} onCambio={(v) => cambiar(i, { area_terreno_m2: v })} />
              </div>

              <Seccion titulo="Negociación" ayuda="Cuánto suele bajar el precio de oferta al vender.">
                <OpcionesToque
                  etiqueta="Negociación"
                  columnas={3}
                  opciones={[{ valor: 0.9, texto: 'Baja 10%' }, { valor: 0.93, texto: 'Baja 7%' }, { valor: 0.95, texto: 'Baja 5%' }]}
                  valor={c.f_negociacion}
                  onCambio={(v) => cambiar(i, { f_negociacion: v })}
                />
              </Seccion>
              {FACTORES_COMPARABLE.map((f) => (
                <Seccion key={f.clave} titulo={`${f.titulo} frente a mi casa`}>
                  <OpcionesToque etiqueta={f.titulo} columnas={3} opciones={f.opciones.map((o) => ({ ...o, extra: coef(o.valor) }))} valor={c[f.clave]} onCambio={(v) => cambiar(i, { [f.clave]: v })} />
                </Seccion>
              ))}

              <div className="mt-4 flex items-center justify-between rounded-2xl bg-primary/10 px-4 py-3 text-sm">
                <span className="text-text">USD/m² homologado (factor {coef(calc.factor)})</span>
                <span className="text-lg font-semibold text-primary">{calc.listo ? usd(calc.usdM2, true) : '—'}</span>
              </div>
            </div>
          );
        })}
      </div>

      {d.comparables.length > 0 && (
        <Seccion titulo="Peso del método de mercado" ayuda="Cuánto pesa el mercado frente al costo en el valor comercial.">
          <OpcionesToque
            etiqueta="Peso del mercado"
            columnas={3}
            opciones={[{ valor: 0.3, texto: '30%' }, { valor: 0.5, texto: '50%', ayuda: 'Recomendado' }, { valor: 0.7, texto: '70%' }]}
            valor={d.peso_mercado}
            onCambio={(v) => set({ peso_mercado: v })}
          />
        </Seccion>
      )}

      {r.variacion != null && r.variacion > 0.15 && (
        <p className="mt-4 rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
          Los comparables están muy dispersos (variación {pct(r.variacion)}; lo ideal es menos de 15%). Revisa si alguno es muy distinto a tu casa.
        </p>
      )}

      <MiniResumen valor={r.valorMercado != null ? usd(r.valorMercado) : undefined}>
        {r.valorMercado != null
          ? `${r.comparables.filter((c) => c.listo).length} comparables · promedio ${usd(r.promedioUsdM2, true)}/m² × ${numero(r.areaConstruida)} m²`
          : d.comparables.length
            ? 'Completa precio y m² construidos; también hace falta la construcción del paso 4'
            : 'Sin comparables: el valor comercial será 100% por costo'}
      </MiniResumen>
    </>
  );
}
