import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { cn } from '../../../lib/utilidades';

/** Opciones para tocar (en lugar de listas desplegables): grandes y cómodas en el celular. */
export function OpcionesToque<T extends string | number>({
  opciones,
  valor,
  onCambio,
  columnas = 'auto',
  etiqueta,
}: {
  opciones: ReadonlyArray<{ valor: T; texto: string; ayuda?: string; extra?: string }>;
  valor: T | null;
  onCambio: (v: T) => void;
  columnas?: 'auto' | 2 | 3;
  etiqueta?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={etiqueta}
      className={cn('grid gap-2', columnas === 2 ? 'grid-cols-2' : columnas === 3 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-[repeat(auto-fill,minmax(130px,1fr))]')}
    >
      {opciones.map((o) => {
        const activo = o.valor === valor;
        return (
          <button
            key={String(o.valor)}
            type="button"
            role="radio"
            aria-checked={activo}
            onClick={() => onCambio(o.valor)}
            className={cn(
              'flex min-h-[52px] flex-col items-start justify-center rounded-2xl border px-3.5 py-2.5 text-left transition active:scale-[0.98]',
              activo ? 'border-primary bg-primary/10 text-text ring-1 ring-primary' : 'border-border bg-surface-2 text-text hover:bg-surface-3',
            )}
          >
            <span className="text-sm font-medium leading-tight">{o.texto}</span>
            {(o.ayuda || o.extra) && (
              <span className="mt-0.5 text-xs leading-tight text-muted">
                {o.ayuda}
                {o.ayuda && o.extra && ' · '}
                {o.extra && <span className={cn(activo && 'font-medium text-primary')}>{o.extra}</span>}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Pastillas pequeñas para sugerencias rápidas ("¿no lo sabes?"). */
export function Sugerencias({ items, onElegir }: { items: Array<{ texto: string; valor: number; nota?: string }>; onElegir: (v: number) => void }) {
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {items.map((s) => (
        <button
          key={s.texto}
          type="button"
          title={s.nota}
          onClick={() => onElegir(s.valor)}
          className="rounded-full border border-border bg-surface-2 px-3 py-1.5 text-xs text-muted transition hover:border-primary/50 hover:text-text active:scale-95"
        >
          {s.texto}
        </button>
      ))}
    </div>
  );
}

const aTexto = (v: number | null) => (v == null ? '' : String(v).replace('.', ','));

/** "1.250,50" → 1250.5 · "1250.5" → 1250.5 · "12,5" → 12.5 · "" → null · inválido → NaN. */
export function parsearNumero(t: string): number | null {
  const limpio = t.trim().replace(/\s/g, '');
  if (limpio === '') return null;
  // El último separador es el decimal si le siguen 1 o 2 cifras; si no, son miles.
  const normal = /[.,]\d{1,2}$/.test(limpio)
    ? limpio.slice(0, -limpio.match(/[.,]\d{1,2}$/)![0].length).replace(/[.,]/g, '') + '.' + limpio.match(/\d{1,2}$/)![0]
    : limpio.replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.');
  const num = Number(normal);
  return Number.isFinite(num) && num >= 0 ? num : NaN;
}

/**
 * Campo numérico que acepta coma o punto decimal ("200", "12,5") y respuestas cortas.
 * Guarda el texto mientras se escribe y entrega el número (o null si está vacío).
 */
export function CampoNumero({
  etiqueta,
  valor,
  onCambio,
  sufijo,
  prefijo,
  placeholder,
  ayuda,
  error,
  autoFocus,
}: {
  etiqueta: string;
  valor: number | null;
  onCambio: (v: number | null) => void;
  sufijo?: string;
  prefijo?: string;
  placeholder?: string;
  ayuda?: ReactNode;
  error?: string;
  autoFocus?: boolean;
}) {
  const [texto, setTexto] = useState(aTexto(valor));

  // Si el valor cambia desde fuera (una sugerencia, cargar un avalúo), se refleja en el campo.
  useEffect(() => {
    const actual = parsearNumero(texto);
    if (actual !== valor && !(Number.isNaN(actual) && valor == null)) setTexto(aTexto(valor));
  }, [valor]); // eslint-disable-line react-hooks/exhaustive-deps

  const cambiar = (t: string) => {
    setTexto(t);
    const num = parsearNumero(t);
    if (num === null) onCambio(null);
    else if (!Number.isNaN(num)) onCambio(num);
    // Un texto a medio escribir ("12,") no cambia el valor hasta que sea un número.
  };

  return (
    <label className="block">
      <span className="etiqueta">{etiqueta}</span>
      <span className="relative block">
        {prefijo && <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted">{prefijo}</span>}
        <input
          className={cn('campo h-12 text-base', prefijo && 'pl-8', sufijo && 'pr-14', error && 'border-danger/60')}
          inputMode="decimal"
          autoFocus={autoFocus}
          placeholder={placeholder}
          value={texto}
          onChange={(e) => cambiar(e.target.value)}
        />
        {sufijo && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted">{sufijo}</span>}
      </span>
      {error ? <span className="mt-1 block text-xs text-danger">{error}</span> : ayuda && <span className="mt-1 block text-xs text-muted">{ayuda}</span>}
    </label>
  );
}

/** Mini resumen de una línea al cierre de cada bloque, con el subtotal. */
export function MiniResumen({ children, valor }: { children: ReactNode; valor?: string }) {
  return (
    <div className="mt-6 flex items-center gap-3 rounded-2xl bg-primary/10 px-4 py-3 text-sm text-text">
      <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">{children}</span>
      {valor && <span className="shrink-0 font-semibold text-primary">{valor}</span>}
    </div>
  );
}

export function TituloPaso({ numero, titulo, texto }: { numero: number; titulo: string; texto?: string }) {
  return (
    <div className="mb-5">
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">Paso {numero} de 7</p>
      <h2 className="mt-1 text-2xl font-medium text-text">{titulo}</h2>
      {texto && <p className="mt-1 text-sm text-muted">{texto}</p>}
    </div>
  );
}

export function Seccion({ titulo, ayuda, children }: { titulo: string; ayuda?: string; children: ReactNode }) {
  return (
    <div className="mt-6 first:mt-0">
      <p className="text-[15px] font-medium text-text">{titulo}</p>
      {ayuda && <p className="mb-2.5 mt-0.5 text-xs text-muted">{ayuda}</p>}
      {!ayuda && <div className="mb-2.5" />}
      {children}
    </div>
  );
}
