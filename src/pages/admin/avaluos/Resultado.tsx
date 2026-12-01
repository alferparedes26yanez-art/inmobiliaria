import { AlertTriangle, Info, Search } from 'lucide-react';
import { ESTADOS_CONSERVACION, ESTRUCTURAS, SUELO_REFERENCIA } from '../../../lib/avaluo';
import type { DatosAvaluo, ResultadoAvaluo } from '../../../lib/avaluo';
import { cn, numero, usd } from '../../../lib/utilidades';
import { CampoNumero, OpcionesToque, Seccion, TituloPaso } from './controles';
import type { PropsPaso } from './Pasos';

// Con valores muy pequeños (Heidecke 'muy bueno' = 0,032%) se muestran más decimales.
const pct = (v: number) => `${(v * 100).toLocaleString('es-EC', { maximumFractionDigits: v > 0 && v < 0.01 ? 2 : 1 })}%`;

export const AVISO_PERITO = 'Es una estimación propia: para un crédito o un trámite legal hace falta un perito calificado por la Superintendencia de Bancos.';

/** Los 2 o 3 supuestos que más pesan en el resultado. */
export function supuestos(d: DatosAvaluo, r: ResultadoAvaluo): string[] {
  const lista: string[] = [];
  if (r.terreno.listo) lista.push(`Suelo a ${usd(d.valor_base_m2, true)}/m² con factor ${r.terreno.fa.toFixed(3).replace('.', ',')} (${numero(d.area_terreno_m2)} m²).`);
  const principal = [...d.bloques].sort((a, b) => (b.area_m2 ?? 0) - (a.area_m2 ?? 0))[0];
  if (principal) {
    const est = ESTRUCTURAS.find((e) => e.codigo === principal.estructura)?.texto.toLowerCase();
    const cons = ESTADOS_CONSERVACION.find((e) => e.valor === principal.estado_conservacion)?.texto.toLowerCase();
    lista.push(`Construcción a ${usd(principal.costo_nuevo_m2)}/m² nuevo, ${est}, ${principal.edad_anios ?? '?'} años, estado ${cons}.`);
  }
  lista.push(
    r.valorMercado == null
      ? 'Sin comparables de mercado: el valor comercial es 100% por costo.'
      : `${r.comparables.filter((c) => c.listo).length} comparables a ${usd(r.promedioUsdM2)}/m² homologado; el mercado pesa ${pct(r.pesoUsado)}.`,
  );
  return lista.slice(0, 3);
}

/** Qué dato conviene verificar, según lo que más incertidumbre deja. */
export function porVerificar(d: DatosAvaluo, r: ResultadoAvaluo): string[] {
  const lista: string[] = [];
  if (d.valor_base_m2 != null && SUELO_REFERENCIA.some((s) => s.valor === d.valor_base_m2))
    lista.push('El valor del suelo es una referencia general: confirma el de la zona homogénea en Catastros y Avalúos.');
  else if (!r.terreno.listo) lista.push('Falta el área o el valor base del terreno.');
  if (d.frente_m == null || d.fondo_m == null) lista.push('Mide frente y fondo para aplicar la relación frente/fondo.');
  if (d.bloques.length && d.bloques.some((b) => b.costo_nuevo_m2 != null && b.costo_nuevo_m2 < 400))
    lista.push('El costo nuevo por m² es bajo; compáralo con un constructor local.');
  if (r.valorMercado == null) lista.push('Agrega 3 a 6 casas en venta del sector para contrastar con el mercado.');
  else if (r.variacion != null && r.variacion > 0.15) lista.push(`Los comparables están dispersos (${pct(r.variacion)}): revisa los que se alejan.`);
  else if (r.comparables.filter((c) => c.listo).length < 3) lista.push('Con menos de 3 comparables el valor de mercado es poco confiable.');
  return lista.slice(0, 3);
}

/** Texto del resumen para compartir por WhatsApp o copiar. */
export function textoResumen(d: DatosAvaluo, r: ResultadoAvaluo): string {
  return [
    `*Avalúo ROOMI* · ${d.direccion.trim()}, ${d.canton}`,
    `Terreno: ${usd(r.terreno.valor)}`,
    `Construcciones: ${usd(r.valorConstrucciones)}`,
    `Adicionales: ${usd(r.valorAdicionales)}`,
    `Valor por costo: ${usd(r.valorCosto)}`,
    `Valor por mercado: ${r.valorMercado == null ? 'sin comparables' : usd(r.valorMercado)}`,
    `*VALOR COMERCIAL: ${usd(r.valorComercial)}*`,
    `Valor de realización (${pct(d.pct_realizacion)}): ${usd(r.valorRealizacion)}`,
    '',
    AVISO_PERITO,
  ].join('\n');
}

/** Tarjeta corta del resultado (formato para celular). */
export function TarjetaResultado({ d, r, compacta }: { d: DatosAvaluo; r: ResultadoAvaluo; compacta?: boolean }) {
  const filas: Array<[string, string, boolean?]> = [
    ['Terreno', usd(r.terreno.valor)],
    ['Construcciones', usd(r.valorConstrucciones)],
    ['Adicionales', usd(r.valorAdicionales)],
    ['Valor por costo', usd(r.valorCosto), true],
    ['Valor por mercado', r.valorMercado == null ? 'Sin comparables' : usd(r.valorMercado)],
  ];
  return (
    <div className={cn('overflow-hidden rounded-3xl border border-border bg-surface', !compacta && 'shadow-card')}>
      <dl className="space-y-2.5 p-5 text-sm">
        {filas.map(([k, v, fuerte]) => (
          <div key={k} className={cn('flex items-center justify-between gap-4', fuerte && 'border-t border-border pt-2.5')}>
            <dt className="text-muted">{k}</dt>
            <dd className={cn('text-right text-text', fuerte && 'font-semibold')}>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="bg-primary-grad px-5 py-4 text-white">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-white/80">Valor comercial</p>
        <p className="mt-1 text-[32px] font-semibold leading-none">{usd(r.valorComercial)}</p>
        <p className="mt-2 text-sm text-white/85">
          Realización ({pct(d.pct_realizacion)}): <span className="font-semibold text-white">{usd(r.valorRealizacion)}</span>
        </p>
      </div>
    </div>
  );
}

export function PasoResultado({ d, set, r }: PropsPaso) {
  const supu = supuestos(d, r);
  const verif = porVerificar(d, r);
  return (
    <>
      <TituloPaso numero={7} titulo="Resultado" texto={`${d.direccion.trim() || 'Vivienda'} · ${d.canton}`} />

      <TarjetaResultado d={d} r={r} />

      <div className="mt-5 space-y-3">
        <div className="rounded-3xl bg-surface-2/60 p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-text">
            <Info className="h-4 w-4 text-primary" /> Supuestos principales
          </p>
          <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-muted">
            {supu.map((s) => (
              <li key={s}>• {s}</li>
            ))}
          </ul>
        </div>
        {verif.length > 0 && (
          <div className="rounded-3xl bg-surface-2/60 p-4">
            <p className="flex items-center gap-2 text-sm font-medium text-text">
              <Search className="h-4 w-4 text-primary" /> Conviene verificar
            </p>
            <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-muted">
              {verif.map((s) => (
                <li key={s}>• {s}</li>
              ))}
            </ul>
          </div>
        )}
        <p className="flex items-start gap-2 rounded-3xl bg-danger/10 px-4 py-3 text-[13px] leading-relaxed text-danger">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {AVISO_PERITO}
        </p>
      </div>

      <Seccion titulo="Porcentaje para el valor de realización" ayuda="Venta rápida o garantía; cada banco usa su porcentaje.">
        <OpcionesToque
          etiqueta="Valor de realización"
          columnas={3}
          opciones={[{ valor: 0.8, texto: '80%' }, { valor: 0.85, texto: '85%', ayuda: 'Habitual' }, { valor: 0.9, texto: '90%' }]}
          valor={d.pct_realizacion}
          onCambio={(v) => set({ pct_realizacion: v })}
        />
      </Seccion>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <CampoNumero
          etiqueta="Avalúo catastral municipal (opcional)"
          prefijo="$"
          valor={d.avaluo_catastral}
          onCambio={(v) => set({ avaluo_catastral: v })}
          ayuda={r.relacionCatastral != null ? `El valor comercial es ${r.relacionCatastral.toFixed(1).replace('.', ',')} veces el catastral.` : 'Está en la carta del impuesto predial.'}
        />
        <label className="block">
          <span className="etiqueta">Notas (opcional)</span>
          <textarea className="campo" rows={3} value={d.notas} onChange={(e) => set({ notas: e.target.value })} placeholder="Observaciones de la visita…" />
        </label>
      </div>
    </>
  );
}
