import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CalendarCheck } from 'lucide-react';
import { RoomiLogo } from '../../components/RoomiLogo';
import { useTemaPublico } from '../../lib/tema';
import { cn } from '../../lib/utilidades';

/** Activa el tema claro (blanco, blanco hueso y naranja) mientras se muestra el sitio público. */
export const useTemaClaro = useTemaPublico;

/** Desplaza a la sección del hash (#propiedades, #contacto…) al llegar desde otra página. */
export function useIrAlHash(listo: boolean) {
  const { hash } = useLocation();
  useEffect(() => {
    if (!listo || !hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) requestAnimationFrame(() => el.scrollIntoView({ behavior: 'smooth' }));
  }, [listo, hash]);
}

export const SECCIONES_PUBLICAS = [
  { id: 'inicio', texto: 'Inicio' },
  { id: 'propiedades', texto: 'Propiedades' },
  { id: 'ofertas', texto: 'Ofertas' },
  { id: 'contacto', texto: 'Contacto' },
];

/**
 * Barra superior del sitio público. En la landing los enlaces son anclas (#seccion);
 * en otras páginas llevan a la landing con el hash.
 */
export function NavPublica({ activa, enLanding = false, secciones = SECCIONES_PUBLICAS, accion }: { activa?: string; enLanding?: boolean; secciones?: typeof SECCIONES_PUBLICAS; accion?: ReactNode }) {
  const destino = (id: string) => (enLanding ? `#${id}` : `/#${id}`);
  const Enlace = ({ id, className, children }: { id: string; className: string; children: ReactNode }) =>
    enLanding ? (
      <a href={destino(id)} className={className}>
        {children}
      </a>
    ) : (
      <Link to={destino(id)} className={className}>
        {children}
      </Link>
    );

  return (
    <header className="sticky top-3 z-50 pt-3">
      <nav className="glass flex items-center gap-4 rounded-full py-2 pl-5 pr-2" aria-label="Principal">
        <Enlace id="inicio" className="shrink-0">
          <RoomiLogo className="text-[22px]" />
        </Enlace>
        <div className="ml-auto hidden items-center gap-1 md:flex">
          {secciones.map((s) => (
            <Enlace key={s.id} id={s.id} className={cn('rounded-full px-4 py-2 text-[13px] transition', activa === s.id ? 'bg-text/[0.06] font-medium text-text' : 'text-muted hover:text-text')}>
              {s.texto}
            </Enlace>
          ))}
        </div>
        <div className="ml-auto md:ml-2">
          {accion ?? (
            <Enlace id="propiedades" className="inline-flex h-10 items-center gap-2 rounded-full bg-primary-grad px-5 text-[13px] font-medium text-white shadow-primary transition hover:brightness-110">
              <CalendarCheck className="h-4 w-4" />
              <span className="hidden sm:inline">Agendar visita</span>
              <span className="sm:hidden">Agendar</span>
            </Enlace>
          )}
        </div>
      </nav>
    </header>
  );
}

export function PiePublico({ secciones = SECCIONES_PUBLICAS, enLanding = false }: { secciones?: typeof SECCIONES_PUBLICAS; enLanding?: boolean }) {
  return (
    <footer className="mt-16 flex flex-col items-center gap-6 border-t border-border pb-4 pt-8 lg:flex-row lg:justify-between">
      <div className="flex flex-col items-center gap-1 lg:items-start">
        <RoomiLogo className="text-[24px]" />
        <p className="text-xs text-muted">Espacios para conectar y vivir mejor</p>
      </div>
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-[13px] text-muted">
        {secciones.map((s) =>
          enLanding ? (
            <a key={s.id} href={`#${s.id}`} className="transition hover:text-text">
              {s.texto}
            </a>
          ) : (
            <Link key={s.id} to={`/#${s.id}`} className="transition hover:text-text">
              {s.texto}
            </Link>
          ),
        )}
        <Link to="/admin" className="transition hover:text-text">
          Asesores
        </Link>
      </div>
      <p className="text-xs text-muted">© {new Date().getFullYear()} ROOMI</p>
    </footer>
  );
}
