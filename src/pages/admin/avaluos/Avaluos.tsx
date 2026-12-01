import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Calculator, Plus, Search, Trash2 } from 'lucide-react';
import { EncabezadoPagina } from '../../../components/layout/AdminLayout';
import { Button, Card, EstadoVacio, IconButton, Pildora, Skeleton } from '../../../components/ui/basicos';
import { ModalConfirmar } from '../../../components/ui/Modal';
import { useToast } from '../../../components/ui/Toast';
import { exigir, mensajeError, useConsulta } from '../../../lib/datos';
import { supabase } from '../../../lib/supabase';
import { fechaCorta, haceCuanto, numero, usd } from '../../../lib/utilidades';

const PROPOSITO: Record<string, string> = { compraventa: 'Compraventa', credito: 'Crédito', referencia: 'Referencia', particion: 'Partición', otro: 'Otro' };

async function cargar() {
  return exigir(
    await supabase
      .from('avaluo_vivienda')
      .select('cod_avaluo_vivienda, direccion, canton, proposito, fecha, estado, valor_comercial, valor_realizacion, valor_costo, valor_mercado, fecha_actualizacion, usuario_admin(nombre)')
      .order('fecha_actualizacion', { ascending: false }),
  );
}
type Fila = Awaited<ReturnType<typeof cargar>>[number];

export default function Avaluos() {
  const navegar = useNavigate();
  const toast = useToast();
  const lista = useConsulta(cargar, []);
  const [busqueda, setBusqueda] = useState('');
  const [aEliminar, setAEliminar] = useState<Fila | null>(null);
  const [eliminando, setEliminando] = useState(false);

  const texto = busqueda.trim().toLowerCase();
  const filas = (lista.datos ?? []).filter((a) => !texto || `${a.direccion} ${a.canton}`.toLowerCase().includes(texto));

  const eliminar = async () => {
    if (!aEliminar) return;
    setEliminando(true);
    const { error } = await supabase.from('avaluo_vivienda').delete().eq('cod_avaluo_vivienda', aEliminar.cod_avaluo_vivienda);
    setEliminando(false);
    if (error) {
      toast.error('No se pudo eliminar', mensajeError(error));
      return;
    }
    toast.exito('Avalúo eliminado');
    setAEliminar(null);
    lista.recargar();
  };

  return (
    <>
      <EncabezadoPagina
        titulo="Avalúos"
        descripcion={lista.datos ? `${numero(lista.datos.length)} avalúos de vivienda` : 'Estimación del valor de casas y terrenos'}
        acciones={
          <Link to="/admin/avaluos/nuevo">
            <Button icono={Plus}>Nuevo avalúo</Button>
          </Link>
        }
      />

      {(lista.datos?.length ?? 0) > 3 && (
        <label className="relative mb-5 block max-w-md">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input className="campo pl-11" placeholder="Buscar por dirección o cantón" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </label>
      )}

      {lista.error ? (
        <Card>
          <EstadoVacio icono={AlertCircle} titulo="No se pudieron cargar los avalúos" descripcion={lista.error} accion={<Button variante="secundario" onClick={lista.recargar}>Reintentar</Button>} />
        </Card>
      ) : !lista.datos ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-44 rounded-3xl" />
          <Skeleton className="h-44 rounded-3xl" />
        </div>
      ) : lista.datos.length === 0 ? (
        <Card>
          <EstadoVacio
            icono={Calculator}
            titulo="Aún no hay avalúos"
            descripcion="El asistente te guía paso a paso: terreno, construcción, adicionales y mercado. El valor se calcula mientras llenas."
            accion={
              <Link to="/admin/avaluos/nuevo">
                <Button icono={Plus}>Hacer el primero</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filas.map((a) => (
            <article
              key={a.cod_avaluo_vivienda}
              role="button"
              tabIndex={0}
              onClick={() => navegar(`/admin/avaluos/${a.cod_avaluo_vivienda}`)}
              onKeyDown={(e) => e.key === 'Enter' && navegar(`/admin/avaluos/${a.cod_avaluo_vivienda}`)}
              className="card cursor-pointer p-5 transition hover:border-primary/40"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-base font-medium text-text">{a.direccion}</h3>
                  <p className="mt-0.5 text-xs text-muted">
                    {a.canton} · {PROPOSITO[a.proposito] ?? a.proposito} · {fechaCorta(a.fecha)}
                  </p>
                </div>
                <Pildora tono={a.estado === 'terminado' ? 'verde' : 'naranja'}>{a.estado === 'terminado' ? 'Terminado' : 'Borrador'}</Pildora>
              </div>
              <p className="mt-4 text-xs text-muted">Valor comercial</p>
              <p className="text-kpi font-light leading-none text-text">{usd(a.valor_comercial)}</p>
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="text-xs text-muted">
                  Realización {usd(a.valor_realizacion)} · {a.valor_mercado == null ? 'solo costo' : 'costo + mercado'}
                </p>
                <IconButton
                  icono={Trash2}
                  tamano="sm"
                  etiqueta="Eliminar"
                  className="hover:!bg-danger/20 hover:!text-danger"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAEliminar(a);
                  }}
                />
              </div>
              <p className="mt-2 text-[11px] text-muted">
                Actualizado {haceCuanto(a.fecha_actualizacion).toLowerCase()} por {a.usuario_admin?.nombre ?? '—'}
              </p>
            </article>
          ))}
        </div>
      )}

      <ModalConfirmar
        abierto={aEliminar !== null}
        onCerrar={() => !eliminando && setAEliminar(null)}
        onConfirmar={eliminar}
        cargando={eliminando}
        titulo="¿Eliminar este avalúo?"
        mensaje={
          <>
            Se borrará el avalúo de <span className="text-text">{aEliminar?.direccion}</span> con sus construcciones, adicionales y comparables. No se puede deshacer.
          </>
        }
      />
    </>
  );
}
