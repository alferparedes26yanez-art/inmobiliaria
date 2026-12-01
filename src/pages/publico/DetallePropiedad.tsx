import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, ZoomControl } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { ArrowLeft, Building2, ChevronLeft, ChevronRight, Droplets, Home, ImageOff, MapPin, Ruler, Sparkles, Tag, Waves, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { ATRIBUCION } from '../../components/MapaSelector';
import { Button, EstadoVacio, PildoraEstado, Skeleton } from '../../components/ui/basicos';
import { useConsulta } from '../../lib/datos';
import { dentroDeRegion } from '../../lib/region';
import { cn, fechaCorta, numero, usd } from '../../lib/utilidades';
import { cargarOfertasPublicas, cargarPropiedadPublica, cargarPropiedadesPublicas, fotosOrdenadas, nivelAcabados } from './datos';
import { FormReserva } from './FormReserva';
import { NavPublica, PiePublico, useTemaClaro } from './Marco';
import { TarjetaPropiedad } from './TarjetaPropiedad';

const ICONO_SERVICIO: Record<string, LucideIcon> = { Luz: Zap, 'Agua potable': Droplets, Alcantarillado: Waves };
const TILES_CLAROS = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

function pinConFoto(foto: string | undefined) {
  const imagen = foto
    ? `<span class="pin-foto__img" style="background-image:url('${encodeURI(foto).replace(/'/g, '%27')}')"></span>`
    : `<span class="pin-foto__img pin-foto__img--vacio"></span>`;
  return L.divIcon({ className: '', iconSize: [56, 68], iconAnchor: [28, 66], html: `<span class="pin-wrap"><span class="pin-foto">${imagen}</span></span>` });
}

/** Galería: foto grande con flechas y miniaturas debajo. */
function Galeria({ fotos, nombre }: { fotos: string[]; nombre: string }) {
  const [i, setI] = useState(0);
  if (fotos.length === 0) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center rounded-[32px] bg-surface-2 text-muted">
        <ImageOff className="h-10 w-10" />
      </div>
    );
  }
  const ir = (d: number) => setI((x) => (x + d + fotos.length) % fotos.length);
  return (
    <div>
      <div className="relative aspect-[16/10] overflow-hidden rounded-[32px] rounded-tl-[96px] bg-surface-2 shadow-card">
        <img key={fotos[i]} src={fotos[i]} alt={`${nombre}, foto ${i + 1} de ${fotos.length}`} className="h-full w-full animate-fade-up object-cover" />
        {fotos.length > 1 && (
          <>
            <button type="button" aria-label="Foto anterior" onClick={() => ir(-1)} className="absolute left-4 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#24110B] shadow-md transition hover:bg-white">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" aria-label="Foto siguiente" onClick={() => ir(1)} className="absolute right-4 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#24110B] shadow-md transition hover:bg-white">
              <ChevronRight className="h-5 w-5" />
            </button>
            <span className="absolute bottom-4 right-4 rounded-full bg-black/55 px-3 py-1 text-xs text-white backdrop-blur">
              {i + 1} / {fotos.length}
            </span>
          </>
        )}
      </div>
      {fotos.length > 1 && (
        <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
          {fotos.map((f, n) => (
            <button
              key={f}
              type="button"
              aria-label={`Ver foto ${n + 1}`}
              onClick={() => setI(n)}
              className={cn('h-20 w-28 shrink-0 overflow-hidden rounded-2xl ring-2 transition', n === i ? 'ring-primary' : 'opacity-70 ring-transparent hover:opacity-100')}
            >
              <img src={f} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Dato({ icono: Icono, etiqueta, valor }: { icono: LucideIcon; etiqueta: string; valor: string }) {
  return (
    <div className="rounded-3xl bg-surface p-4 ring-1 ring-border">
      <Icono className="h-5 w-5 text-primary" />
      <p className="mt-3 text-xs text-muted">{etiqueta}</p>
      <p className="mt-0.5 text-lg font-medium text-text first-letter:uppercase">{valor}</p>
    </div>
  );
}

export default function DetallePropiedad() {
  useTemaClaro();
  const { id } = useParams();
  const cod = Number(id);

  const propiedad = useConsulta(async () => (Number.isInteger(cod) ? cargarPropiedadPublica(cod) : null), [cod]);
  const ofertas = useConsulta(cargarOfertasPublicas, []);
  const otras = useConsulta(cargarPropiedadesPublicas, []);

  // Llaves a propósito: en algunos navegadores scrollTo devuelve una promesa y React exige que el efecto no devuelva nada.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [cod]);

  const p = propiedad.datos;
  const oferta = useMemo(() => (ofertas.datos ?? []).find((o) => o.cod_propiedad === cod), [ofertas.datos, cod]);
  const relacionadas = useMemo(() => {
    if (!p) return [];
    const resto = (otras.datos ?? []).filter((x) => x.cod_propiedad !== p.cod_propiedad && dentroDeRegion(x.latitud, x.longitud));
    // Primero las del mismo tipo, luego las de la misma ciudad.
    return resto
      .sort((a, b) => Number(b.tipo_propiedad.nombre === p.tipo_propiedad.nombre) - Number(a.tipo_propiedad.nombre === p.tipo_propiedad.nombre) || Number(b.sector.ciudad === p.sector.ciudad) - Number(a.sector.ciudad === p.sector.ciudad))
      .slice(0, 3);
  }, [otras.datos, p]);

  useEffect(() => {
    if (p) document.title = `${p.nombre_comercial} · ROOMI`;
    return () => {
      document.title = 'ROOMI · Encuentra tu próximo hogar';
    };
  }, [p]);

  const volver = (
    <Link to="/#propiedades" className="inline-flex items-center gap-1.5 text-[13px] text-muted transition hover:text-text">
      <ArrowLeft className="h-4 w-4" /> Volver a propiedades
    </Link>
  );

  const precio = p ? (oferta?.precio_oferta_usd ?? p.precio_usd) : 0;
  const acabados = p ? nivelAcabados(p) : null;
  const fotos = p ? fotosOrdenadas(p) : [];

  return (
    <div className="min-h-screen bg-bg">
      <div className="mx-auto w-full max-w-[1280px] px-4 pb-28 sm:px-6 lg:px-8 lg:pb-10">
        <NavPublica activa="propiedades" />

        <div className="mt-6">{volver}</div>

        {propiedad.error ? (
          <div className="card mt-6">
            <EstadoVacio icono={Building2} titulo="No se pudo cargar la propiedad" descripcion={propiedad.error} accion={<Button variante="secundario" onClick={propiedad.recargar}>Reintentar</Button>} />
          </div>
        ) : propiedad.cargando && !p ? (
          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_400px]">
            <div className="space-y-4">
              <Skeleton className="h-10 w-2/3 rounded-full" />
              <Skeleton className="aspect-[16/10] rounded-[32px]" />
            </div>
            <Skeleton className="h-[560px] rounded-[28px]" />
          </div>
        ) : !p ? (
          <div className="card mt-6">
            <EstadoVacio
              icono={Building2}
              titulo="Esta propiedad ya no está disponible"
              descripcion="Puede que se haya reservado o vendido. Mira otras opciones en el catálogo."
              accion={
                <Link to="/#propiedades">
                  <Button>Ver propiedades</Button>
                </Link>
              }
            />
          </div>
        ) : (
          <>
            {/* Título */}
            <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-surface px-3 py-1 text-xs font-medium text-text ring-1 ring-border">{p.tipo_propiedad.nombre}</span>
                  {oferta && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary-grad px-3 py-1 text-xs font-medium text-white shadow-primary">
                      <Tag className="h-3 w-3" /> {oferta.etiqueta}
                    </span>
                  )}
                </div>
                <h1 className="mt-3 text-[32px] font-semibold leading-tight tracking-tight text-text lg:text-[44px]">{p.nombre_comercial}</h1>
                <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
                  <MapPin className="h-4 w-4 shrink-0 text-primary" /> {p.direccion} · {p.sector.nombre}, {p.sector.ciudad}
                </p>
              </div>
              <div className="lg:text-right">
                <p className="text-[34px] font-semibold leading-none text-primary lg:text-[40px]">{usd(precio)}</p>
                {oferta?.precio_oferta_usd != null && (
                  <p className="mt-1.5 text-sm text-muted">
                    Antes <span className="line-through">{usd(p.precio_usd)}</span>
                    {oferta.fecha_fin && ` · hasta el ${fechaCorta(oferta.fecha_fin)}`}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_400px] lg:gap-10">
              {/* Columna principal */}
              <div className="min-w-0 space-y-10">
                <Galeria fotos={fotos} nombre={p.nombre_comercial} />

                <section>
                  <h2 className="text-xl font-semibold text-text">Características</h2>
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <Dato icono={Ruler} etiqueta="Terreno" valor={p.area_terreno_m2 == null ? 'No aplica' : `${numero(p.area_terreno_m2)} m²`} />
                    <Dato icono={Home} etiqueta="Construcción" valor={p.area_construccion_m2 == null ? 'No aplica' : `${numero(p.area_construccion_m2)} m²`} />
                    <Dato icono={Building2} etiqueta="Tipo" valor={p.tipo_propiedad.nombre} />
                    <Dato icono={Sparkles} etiqueta="Acabados" valor={acabados ?? 'No aplica'} />
                  </div>
                  {p.descripcion && <p className="mt-5 max-w-3xl text-[15px] leading-relaxed text-muted">{p.descripcion}</p>}
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-text">Servicios básicos</h2>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {p.propiedad_servicio.map((s) => {
                      const Icono = ICONO_SERVICIO[s.servicio_basico.nombre] ?? Zap;
                      return (
                        <div key={s.servicio_basico.nombre} className="flex items-center justify-between gap-3 rounded-3xl bg-surface p-4 ring-1 ring-border">
                          <span className="flex items-center gap-3 text-sm font-medium text-text">
                            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                              <Icono className="h-[18px] w-[18px]" />
                            </span>
                            {s.servicio_basico.nombre}
                          </span>
                          <PildoraEstado estado={s.estado_servicio} />
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section>
                  <h2 className="text-xl font-semibold text-text">Ubicación</h2>
                  <p className="mt-1 text-sm text-muted">
                    {p.direccion}, {p.sector.nombre}, {p.sector.ciudad}
                  </p>
                  <div className="relative isolate mt-4 h-72 overflow-hidden rounded-[28px] ring-1 ring-border lg:h-80">
                    <MapContainer center={[p.latitud, p.longitud]} zoom={15} scrollWheelZoom={false} zoomControl={false} className="h-full w-full">
                      <TileLayer url={TILES_CLAROS} attribution={ATRIBUCION} maxZoom={19} />
                      <ZoomControl position="bottomright" zoomInTitle="Acercar" zoomOutTitle="Alejar" />
                      <Marker position={[p.latitud, p.longitud]} icon={pinConFoto(fotos[0])} alt={p.nombre_comercial} />
                    </MapContainer>
                  </div>
                </section>
              </div>

              {/* Reserva */}
              <aside id="reservar" className="scroll-mt-24">
                <div className="rounded-[28px] bg-surface p-6 shadow-card ring-1 ring-border lg:sticky lg:top-28">
                  <h2 className="text-xl font-semibold text-text">Agenda tu visita</h2>
                  <p className="mb-5 mt-1 text-sm text-muted">Elige el día y la hora; te confirmamos por WhatsApp.</p>
                  <FormReserva key={p.cod_propiedad} propiedad={p} />
                </div>
              </aside>
            </div>

            {relacionadas.length > 0 && (
              <section className="mt-16">
                <h2 className="text-2xl font-semibold text-text">También te puede interesar</h2>
                <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {relacionadas.map((x) => (
                    <TarjetaPropiedad key={x.cod_propiedad} propiedad={x} oferta={(ofertas.datos ?? []).find((o) => o.cod_propiedad === x.cod_propiedad)} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        <PiePublico />
      </div>

      {/* Barra inferior (móvil): precio y botón para ir al formulario */}
      {p && (
        <div className="glass fixed inset-x-3 bottom-3 z-50 flex items-center justify-between gap-3 rounded-full py-2 pl-5 pr-2 lg:hidden" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
          <div className="min-w-0">
            <p className="truncate text-xs text-muted">{p.nombre_comercial}</p>
            <p className="text-lg font-semibold leading-tight text-primary">{usd(precio)}</p>
          </div>
          <a href="#reservar" className="inline-flex h-11 shrink-0 items-center rounded-full bg-primary-grad px-5 text-sm font-medium text-white shadow-primary">
            Agendar visita
          </a>
        </div>
      )}
    </div>
  );
}
