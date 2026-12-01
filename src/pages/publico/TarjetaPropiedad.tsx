import { Link } from 'react-router-dom';
import { Home, ImageOff, MapPin, Ruler, Tag } from 'lucide-react';
import { numero, usd } from '../../lib/utilidades';
import { fotosOrdenadas } from './datos';
import type { OfertaPublica, PropiedadPublica } from './datos';

/** Tarjeta del catálogo: foto con esquina recortada, dirección, áreas, nombre y precio. Lleva a la página de detalle. */
export function TarjetaPropiedad({ propiedad: p, oferta }: { propiedad: PropiedadPublica; oferta?: OfertaPublica }) {
  const foto = fotosOrdenadas(p)[0];
  const precio = oferta?.precio_oferta_usd ?? p.precio_usd;

  return (
    <Link
      to={`/propiedad/${p.cod_propiedad}`}
      className="group flex flex-col rounded-[28px] bg-surface p-3 shadow-card ring-1 ring-border transition duration-300 hover:-translate-y-1 hover:shadow-[0_28px_60px_-28px_rgba(58,29,18,0.45)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] rounded-tl-[72px] bg-surface-2">
        {foto ? (
          <img src={foto} alt={p.nombre_comercial} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-muted">
            <ImageOff className="h-7 w-7" />
          </span>
        )}
        <span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-[#24110B] shadow-sm backdrop-blur">{p.tipo_propiedad.nombre}</span>
        {oferta && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-primary-grad px-3 py-1 text-xs font-medium text-white shadow-primary">
            <Tag className="h-3 w-3" /> {oferta.etiqueta}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
        <div className="flex items-center justify-between gap-3 text-xs text-muted">
          <span className="flex min-w-0 items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {p.sector.nombre}, {p.sector.ciudad}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-3">
            {p.area_terreno_m2 != null && (
              <span className="flex items-center gap-1" title="Área de terreno">
                <Ruler className="h-3.5 w-3.5" /> {numero(p.area_terreno_m2)} m²
              </span>
            )}
            {p.area_construccion_m2 != null && (
              <span className="flex items-center gap-1" title="Área de construcción">
                <Home className="h-3.5 w-3.5" /> {numero(p.area_construccion_m2)} m²
              </span>
            )}
          </span>
        </div>
        <h3 className="mt-2 truncate text-[17px] font-semibold text-text">{p.nombre_comercial}</h3>
        <p className="mt-auto flex items-baseline gap-2 pt-2">
          <span className="text-xl font-semibold text-primary">{usd(precio)}</span>
          {oferta?.precio_oferta_usd != null && <span className="text-sm text-muted line-through">{usd(p.precio_usd)}</span>}
        </p>
      </div>
    </Link>
  );
}
