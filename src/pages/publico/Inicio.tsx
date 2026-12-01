import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUpRight, Building2, CalendarCheck, Clock, Home, LayoutGrid, MapPin, MessageCircle, SearchX, Search, ShieldCheck, Tag, Users, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { MarcaOO } from '../../components/RoomiLogo';
import { Button, Skeleton } from '../../components/ui/basicos';
import { useConsulta } from '../../lib/datos';
import { dentroDeRegion, REGION } from '../../lib/region';
import { cn, numero, usd } from '../../lib/utilidades';
import { RANGOS_PRECIO, cargarOfertasPublicas, cargarPropiedadesPublicas } from './datos';
import type { OfertaPublica } from './datos';
import { FormContacto } from './FormContacto';
import { NavPublica, PiePublico, SECCIONES_PUBLICAS, useIrAlHash, useTemaClaro } from './Marco';
import { TarjetaOferta } from './PanelOfertas';
import { TarjetaPropiedad } from './TarjetaPropiedad';

const ICONOS_SECCION: Record<string, LucideIcon> = { inicio: Home, propiedades: LayoutGrid, ofertas: Tag, contacto: MessageCircle };

const CATEGORIAS = [
  { tipo: 'Casa', titulo: 'Casas', texto: 'Espacio para la familia, con patio, jardín y barrios tranquilos.', imagen: '/img/casas.jpg' },
  { tipo: 'Departamento|Suite', titulo: 'Departamentos y suites', texto: 'Cerca de todo: universidades, trabajo y el centro de la ciudad.', imagen: '/img/departamentos.jpg' },
  { tipo: 'Terreno', titulo: 'Terrenos', texto: 'Construye a tu medida, en la ciudad o en el campo.', imagen: '/img/terrenos.jpg' },
];

const FILTROS_TIPO = [
  { valor: '', texto: 'Todas' },
  { valor: 'Casa', texto: 'Casas' },
  { valor: 'Departamento', texto: 'Departamentos' },
  { valor: 'Suite', texto: 'Suites' },
  { valor: 'Terreno', texto: 'Terrenos' },
];

const PILARES: Array<{ icono: LucideIcon; titulo: string; texto: string }> = [
  { icono: Users, titulo: 'Cercanía', texto: 'Hablamos tu idioma y entendemos tu estilo de vida.' },
  { icono: ShieldCheck, titulo: 'Confianza', texto: 'Información clara, verificada y transparente.' },
  { icono: Zap, titulo: 'Simplicidad', texto: 'Agenda tu visita en minutos, sin complicaciones.' },
  { icono: CalendarCheck, titulo: 'Acompañamiento', texto: 'Te confirmamos y recordamos tu cita por WhatsApp.' },
];

/** Botón circular con texto girando ("VER PROPIEDADES"). */
function InsigniaGiratoria({ href }: { href: string }) {
  return (
    <a href={href} aria-label="Ver propiedades" className="group relative inline-flex h-28 w-28 items-center justify-center rounded-full bg-white/85 shadow-lg backdrop-blur-md transition hover:bg-white">
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full animate-[spin_22s_linear_infinite] motion-reduce:animate-none" aria-hidden="true">
        <defs>
          <path id="circulo-insignia" d="M50 50m-37 0a37 37 0 1 1 74 0a37 37 0 1 1 -74 0" />
        </defs>
        <text fill="#24110B" fontSize="8.4" fontWeight="600">
          {/* textLength reparte las letras justo en la circunferencia (2π·37 ≈ 232) para que no se encimen */}
          <textPath href="#circulo-insignia" textLength="228" lengthAdjust="spacing">
            VER PROPIEDADES · VER PROPIEDADES ·
          </textPath>
        </text>
      </svg>
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary-grad text-white shadow-primary transition group-hover:scale-110">
        <ArrowDown className="h-4 w-4" />
      </span>
    </a>
  );
}

function Encabezado({ eyebrow, titulo, texto, centrado }: { eyebrow: string; titulo: ReactNode; texto?: string; centrado?: boolean }) {
  return (
    <div className={cn('mb-8 flex flex-col gap-3', centrado ? 'items-center text-center' : 'lg:flex-row lg:items-end lg:justify-between')}>
      <div className={cn(centrado && 'flex flex-col items-center')}>
        <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
          {centrado && <span className="h-px w-6 bg-primary/60" />}
          {eyebrow}
          {centrado && <span className="h-px w-6 bg-primary/60" />}
        </p>
        <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-text lg:text-[42px]">{titulo}</h2>
      </div>
      {texto && <p className={cn('max-w-lg text-sm leading-relaxed text-muted', !centrado && 'lg:text-right')}>{texto}</p>}
    </div>
  );
}

export default function Inicio() {
  useTemaClaro();
  const navegar = useNavigate();
  const propiedades = useConsulta(cargarPropiedadesPublicas, []);
  const ofertasConsulta = useConsulta(cargarOfertasPublicas, []);
  const [tipo, setTipo] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [rango, setRango] = useState('');
  const [activa, setActiva] = useState('inicio');

  // Por ahora el catálogo muestra solo la región configurada (Tungurahua).
  const todas = useMemo(() => (propiedades.datos ?? []).filter((p) => dentroDeRegion(p.latitud, p.longitud)), [propiedades.datos]);

  const ofertas = useMemo(() => {
    const visibles = new Set(todas.map((p) => p.cod_propiedad));
    return (ofertasConsulta.datos ?? []).filter((o) => o.cod_propiedad == null || visibles.has(o.cod_propiedad));
  }, [ofertasConsulta.datos, todas]);
  const ofertaPorPropiedad = useMemo(() => {
    const m = new Map<number, OfertaPublica>();
    for (const o of ofertas) if (o.cod_propiedad != null && !m.has(o.cod_propiedad)) m.set(o.cod_propiedad, o);
    return m;
  }, [ofertas]);
  const porCodigo = useMemo(() => new Map(todas.map((p) => [p.cod_propiedad, p])), [todas]);

  const catalogo = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    const r = RANGOS_PRECIO.find((x) => x.clave === rango) ?? RANGOS_PRECIO[0];
    return todas.filter((p) => {
      const precio = ofertaPorPropiedad.get(p.cod_propiedad)?.precio_oferta_usd ?? p.precio_usd;
      return (
        (!texto || `${p.nombre_comercial} ${p.sector.nombre} ${p.sector.ciudad} ${p.direccion}`.toLowerCase().includes(texto)) &&
        (!tipo || tipo.split('|').includes(p.tipo_propiedad.nombre)) &&
        precio >= r.min &&
        precio <= r.max
      );
    });
  }, [todas, busqueda, tipo, rango, ofertaPorPropiedad]);

  const ciudades = new Set(todas.map((p) => p.sector.ciudad)).size;
  const tipos = new Set(todas.map((p) => p.tipo_propiedad.nombre)).size;
  const desde = todas.length ? Math.min(...todas.map((p) => ofertaPorPropiedad.get(p.cod_propiedad)?.precio_oferta_usd ?? p.precio_usd)) : null;
  const cargando = !propiedades.datos;
  const cifra = (v: ReactNode) => (cargando ? <Skeleton className="h-9 w-16 rounded-xl" /> : v);
  const hayFiltros = Boolean(tipo || busqueda || rango);

  useIrAlHash(!cargando);

  // Marca en la navegación la sección que está a la vista.
  useEffect(() => {
    const observador = new IntersectionObserver(
      (entradas) => {
        const visible = entradas.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActiva(visible.target.id === 'nosotros' ? 'inicio' : visible.target.id);
      },
      { rootMargin: '-40% 0px -45% 0px', threshold: [0, 0.25, 0.5] },
    );
    for (const id of ['inicio', 'nosotros', 'propiedades', 'ofertas', 'contacto']) {
      const el = document.getElementById(id);
      if (el) observador.observe(el);
    }
    return () => observador.disconnect();
  }, [ofertas.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const elegirCategoria = (t: string) => {
    setTipo(t);
    document.getElementById('propiedades')?.scrollIntoView({ behavior: 'smooth' });
  };

  const secciones = SECCIONES_PUBLICAS.filter((s) => s.id !== 'ofertas' || ofertas.length > 0);

  return (
    <div className="min-h-screen overflow-x-clip bg-bg">
      <div className="mx-auto w-full max-w-[1320px] px-4 pb-28 sm:px-6 lg:px-8 lg:pb-10">
        <NavPublica enLanding activa={activa} secciones={secciones} />

        {/* Hero */}
        <section id="inicio" className="mt-6 grid scroll-mt-28 grid-cols-1 items-center gap-8 lg:mt-10 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">Bienvenido a ROOMI · {REGION.nombre}</p>
            <h1 className="mt-4 font-semibold leading-[0.95] tracking-[-0.04em] text-text">
              <span className="block text-[clamp(46px,6.6vw,96px)]">Encuentra tu</span>
              <span className="block pb-[0.08em] text-[clamp(46px,6.6vw,96px)] text-primary">próximo hogar</span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-muted lg:text-lg">
              Casas, departamentos, suites y terrenos con información clara y verificada. Elige la que te guste y agenda tu visita en minutos.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#propiedades" className="inline-flex h-12 items-center gap-2 rounded-full bg-primary-grad px-7 text-[15px] font-medium text-white shadow-primary transition hover:brightness-110">
                Ver propiedades <ArrowRight className="h-4 w-4" />
              </a>
              {ofertas.length > 0 && (
                <a href="#ofertas" className="inline-flex h-12 items-center gap-2 rounded-full bg-surface px-7 text-[15px] font-medium text-text ring-1 ring-border transition hover:bg-surface-2">
                  <Tag className="h-4 w-4 text-primary" /> Ofertas especiales
                </a>
              )}
            </div>

            <div className="mt-9 grid max-w-xl grid-cols-3 divide-x divide-border rounded-3xl bg-surface p-5 shadow-card ring-1 ring-border">
              <div className="pr-4">
                <div className="text-3xl font-semibold leading-none text-text">{cifra(numero(todas.length))}</div>
                <p className="mt-2 text-xs leading-snug text-muted">propiedades disponibles</p>
              </div>
              <div className="px-4">
                <div className="text-3xl font-semibold leading-none text-text">{cifra(numero(ciudades))}</div>
                <p className="mt-2 text-xs leading-snug text-muted">ciudades de {REGION.nombre}</p>
              </div>
              <div className="pl-4">
                <div className="text-2xl font-semibold leading-[1.25] text-primary">{cifra(desde == null ? '—' : usd(desde))}</div>
                <p className="mt-2 text-xs leading-snug text-muted">precio desde</p>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="relative h-[420px] overflow-hidden rounded-[36px] rounded-tl-[120px] shadow-card sm:h-[520px] lg:h-[620px]">
              <img src="/img/hero.jpg" alt="Casa moderna de dos plantas" className="h-full w-full object-cover object-[center_40%]" />
            </div>
            <div className="absolute -left-4 top-8 hidden sm:block lg:-left-10">
              <InsigniaGiratoria href="#propiedades" />
            </div>
            <div className="absolute bottom-5 left-5 right-5 flex items-center gap-3 rounded-3xl bg-white/90 p-4 shadow-lg backdrop-blur-md sm:left-auto sm:w-80">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-grad text-white">
                <MarcaOO className="w-7" grosor={8} />
              </span>
              <p className="text-[13px] leading-snug text-[#24110B]">
                <span className="font-semibold">Espacios para conectar y vivir mejor.</span> Te acompañamos desde la primera visita.
              </p>
            </div>
          </div>
        </section>

        {/* Sobre ROOMI + categorías */}
        <section id="nosotros" className="mt-20 scroll-mt-28 lg:mt-28">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">Sobre ROOMI</p>
              <h2 className="mt-3 text-3xl font-semibold leading-[1.15] tracking-tight text-text lg:text-[42px]">
                Conectamos personas con espacios y hogares, con <span className="text-primary">cercanía, confianza</span> y <span className="text-primary">simplicidad</span>.
              </h2>
            </div>
            <div className="flex flex-col justify-end gap-4 text-[15px] leading-relaxed text-muted">
              <p>
                ROOMI nace de una forma muy nuestra de decir las cosas: en Ecuador, el “roomi” es la persona con la que compartes casa. Por eso queremos que encontrar dónde vivir sea fácil, cercano y
                confiable.
              </p>
              <p>Cada propiedad tiene fotos, precio, áreas y servicios básicos a la vista. Si te gusta, agendas tu visita y te confirmamos por WhatsApp.</p>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {CATEGORIAS.map((c) => {
              const cantidad = todas.filter((p) => c.tipo.split('|').includes(p.tipo_propiedad.nombre)).length;
              return (
                <button key={c.tipo} type="button" onClick={() => elegirCategoria(c.tipo)} className="group relative h-[320px] overflow-hidden rounded-[28px] rounded-tl-[72px] text-left shadow-card">
                  <img src={c.imagen} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/10 to-black/75" />
                  <div className="relative flex h-full flex-col justify-end p-6 text-white">
                    <h3 className="text-2xl font-semibold">{c.titulo}</h3>
                    <p className="mt-1.5 max-w-[18rem] text-[13px] leading-relaxed text-white/85">{c.texto}</p>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="rounded-full bg-white/20 px-3 py-1.5 text-xs backdrop-blur">{cargando ? '…' : cantidad === 1 ? '1 disponible' : `${cantidad} disponibles`}</span>
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#24110B] transition group-hover:bg-primary group-hover:text-white">
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Pilares de marca */}
        <section className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.1fr]">
          <div className="relative min-h-[300px] overflow-hidden rounded-[28px] shadow-card">
            <img src="/img/pilares.jpg" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <p className="absolute bottom-6 left-6 right-6 text-2xl font-semibold leading-snug text-white lg:text-[28px]">Una decisión importante merece información clara y alguien que te acompañe.</p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {PILARES.map(({ icono: Icono, titulo, texto }) => (
              <div key={titulo} className="rounded-[28px] bg-surface p-6 shadow-card ring-1 ring-border">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Icono className="h-5 w-5" />
                </span>
                <p className="mt-5 text-lg font-semibold text-text">{titulo}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">{texto}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Catálogo */}
        <section id="propiedades" className="mt-20 scroll-mt-28 lg:mt-28">
          <Encabezado centrado eyebrow="Catálogo" titulo="Nuestras propiedades" texto="Elige una propiedad para ver todas sus fotos, características, servicios y ubicación, y agenda tu visita." />

          <div className="mb-8 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0">
              {FILTROS_TIPO.map((f) => {
                const activo = f.valor === '' ? tipo === '' : tipo.split('|').includes(f.valor);
                return (
                  <button
                    key={f.valor || 'todas'}
                    type="button"
                    onClick={() => setTipo(f.valor)}
                    className={cn('h-10 shrink-0 rounded-full px-5 text-sm font-medium transition', activo ? 'bg-primary-grad text-white shadow-primary' : 'bg-surface text-muted ring-1 ring-border hover:text-text')}
                  >
                    {f.texto}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <label className="relative min-w-0 flex-1 lg:w-72 lg:flex-none">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input className="campo border-border bg-surface pl-11" placeholder="Buscar sector o ciudad" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
              </label>
              <select aria-label="Rango de precio" className="campo w-auto border-border bg-surface pr-9" value={rango} onChange={(e) => setRango(e.target.value)}>
                {RANGOS_PRECIO.map((r) => (
                  <option key={r.clave} value={r.clave}>
                    {r.texto}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {propiedades.error ? (
            <p className="rounded-3xl bg-danger/10 px-5 py-4 text-sm text-danger">{propiedades.error}</p>
          ) : cargando ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-[380px] rounded-[28px] bg-surface" />
              ))}
            </div>
          ) : catalogo.length === 0 ? (
            <div className="flex flex-col items-center rounded-[28px] bg-surface px-6 py-14 text-center ring-1 ring-border">
              <SearchX className="h-9 w-9 text-muted" />
              <p className="mt-4 text-lg font-semibold text-text">{hayFiltros ? 'Ninguna propiedad coincide con tu búsqueda' : 'Pronto tendremos propiedades disponibles'}</p>
              {hayFiltros && (
                <Button
                  variante="secundario"
                  className="mt-5"
                  onClick={() => {
                    setTipo('');
                    setBusqueda('');
                    setRango('');
                  }}
                >
                  Quitar filtros
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {catalogo.map((p) => (
                <TarjetaPropiedad key={p.cod_propiedad} propiedad={p} oferta={ofertaPorPropiedad.get(p.cod_propiedad)} />
              ))}
            </div>
          )}
        </section>

        {/* Ofertas especiales */}
        {ofertas.length > 0 && (
          <section id="ofertas" className="mt-20 scroll-mt-28 lg:mt-28">
            <Encabezado
              eyebrow="Ofertas especiales"
              titulo={
                <>
                  Aprovecha antes de que <span className="text-primary">se vayan</span>
                </>
              }
              texto="Precios especiales por tiempo limitado en propiedades seleccionadas."
            />
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {ofertas.map((o) => (
                <TarjetaOferta key={o.cod_oferta} oferta={o} propiedad={o.cod_propiedad == null ? undefined : porCodigo.get(o.cod_propiedad)} onVer={(p) => navegar(`/propiedad/${p.cod_propiedad}`)} />
              ))}
            </div>
          </section>
        )}

        {/* Barra de cifras */}
        <section className="mt-20 rounded-[28px] bg-[#24110B] p-5 text-white shadow-card sm:p-6 lg:mt-28 lg:px-8">
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-[repeat(3,auto)_1fr] lg:items-center lg:gap-12">
            {[
              { icono: Building2, valor: cifra(numero(todas.length)), texto: 'propiedades disponibles' },
              { icono: MapPin, valor: cifra(numero(ciudades)), texto: `ciudades de ${REGION.nombre}` },
              { icono: Clock, valor: '9:00 – 18:00', texto: 'horario de visitas' },
            ].map(({ icono: Icono, valor, texto }) => (
              <div key={texto} className="flex items-center gap-4">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/20 text-[#FF8B3D]">
                  <Icono className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-2xl font-semibold leading-none lg:text-[28px]">{valor}</div>
                  <p className="mt-1.5 text-xs text-white/60">{texto}</p>
                </div>
              </div>
            ))}
            <a href="#contacto" className="col-span-2 flex items-center justify-between gap-4 rounded-2xl bg-white/[0.06] p-4 transition hover:bg-white/10 lg:col-span-1 lg:bg-transparent lg:p-0 lg:hover:bg-transparent">
              <span className="text-sm font-medium uppercase leading-snug tracking-[0.12em] lg:ml-auto lg:text-right">
                {tipos > 0 ? `${tipos} tipos de propiedad,` : ''} un solo lugar
                <br />
                <span className="text-white/60">para encontrar tu hogar</span>
              </span>
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-grad text-white">
                <ArrowRight className="h-4 w-4" />
              </span>
            </a>
          </div>
        </section>

        {/* Contacto */}
        <section id="contacto" className="mt-5 scroll-mt-28">
          <div className="grid grid-cols-1 gap-8 rounded-[28px] bg-surface p-6 shadow-card ring-1 ring-border sm:p-8 lg:grid-cols-[1fr_1.35fr] lg:gap-12 lg:p-10">
            <div className="flex flex-col justify-between gap-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">Escríbenos</p>
                <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-text lg:text-[36px]">
                  Te ayudamos a encontrar tu <span className="text-primary">próximo hogar</span>
                </h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">¿No encuentras lo que buscas en el catálogo? Cuéntanos qué necesitas y un asesor te escribirá con opciones.</p>
              </div>
              <ul className="space-y-3 text-sm text-text">
                <li className="flex items-center gap-3">
                  <MessageCircle className="h-4 w-4 text-primary" /> Te respondemos por WhatsApp
                </li>
                <li className="flex items-center gap-3">
                  <Clock className="h-4 w-4 text-primary" /> Visitas de 9:00 a 18:00
                </li>
                <li className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-primary" /> {REGION.nombre}, Ecuador
                </li>
              </ul>
            </div>
            <FormContacto />
          </div>
        </section>

        <PiePublico enLanding secciones={secciones} />
      </div>

      {/* Navegación inferior flotante (móvil) */}
      <nav aria-label="Secciones" className="glass fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1.5 rounded-full p-1.5 md:hidden" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
        {secciones.map(({ id, texto }) => {
          const Icono = ICONOS_SECCION[id];
          return (
            <a
              key={id}
              href={`#${id}`}
              aria-label={texto}
              aria-current={activa === id ? 'true' : undefined}
              className={cn('inline-flex h-12 w-12 items-center justify-center rounded-full transition', activa === id ? 'bg-primary-grad text-white shadow-primary' : 'bg-text/[0.05] text-muted')}
            >
              <Icono className="h-5 w-5" />
            </a>
          );
        })}
      </nav>
    </div>
  );
}
