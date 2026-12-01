import { useState } from 'react';
import { Check, Inbox, MessageCircle } from 'lucide-react';
import { Avatar, Button, Card, IconButton, Pildora } from '../../components/ui/basicos';
import { useToast } from '../../components/ui/Toast';
import { exigir, mensajeError, useConsulta } from '../../lib/datos';
import { supabase } from '../../lib/supabase';
import { haceCuanto, telefonoInternacional } from '../../lib/utilidades';

/** Solicitudes del formulario "Te ayudamos a encontrar tu próximo hogar" de la página pública. */
export function SolicitudesContacto() {
  const toast = useToast();
  const [verTodas, setVerTodas] = useState(false);
  const [ocupada, setOcupada] = useState<number | null>(null);
  const solicitudes = useConsulta(
    async () => exigir(await supabase.from('solicitud_contacto').select('*').order('atendida').order('fecha_creacion', { ascending: false }).limit(50)),
    [],
  );

  const lista = solicitudes.datos ?? [];
  const pendientes = lista.filter((s) => !s.atendida);
  if (solicitudes.error || !solicitudes.datos || (pendientes.length === 0 && !verTodas)) {
    // Sin pendientes no ocupa espacio; un enlace discreto permite ver el historial.
    return lista.length > 0 ? (
      <button type="button" onClick={() => setVerTodas(true)} className="mb-5 inline-flex items-center gap-2 text-[13px] text-muted transition hover:text-text">
        <Inbox className="h-4 w-4" /> Ver solicitudes de contacto atendidas ({lista.length})
      </button>
    ) : null;
  }

  const marcar = async (cod: number, atendida: boolean) => {
    setOcupada(cod);
    const { error } = await supabase.from('solicitud_contacto').update({ atendida }).eq('cod_solicitud', cod);
    setOcupada(null);
    if (error) toast.error('No se pudo actualizar la solicitud', mensajeError(error));
    else solicitudes.recargar();
  };

  const visibles = verTodas ? lista : pendientes;

  return (
    <Card
      className="mb-5"
      titulo={
        <span className="flex items-center gap-2">
          Solicitudes de contacto
          {pendientes.length > 0 && <Pildora tono="naranja">{pendientes.length} nuevas</Pildora>}
        </span>
      }
      subtitulo="Personas que escribieron desde el formulario de la página pública"
      acciones={
        <Button variante="fantasma" tamano="sm" onClick={() => setVerTodas((v) => !v)}>
          {verTodas ? 'Solo pendientes' : 'Ver todas'}
        </Button>
      }
    >
      <div className="space-y-2">
        {visibles.map((s) => {
          const saludo = `Hola ${s.nombre.split(' ')[0]}, te saluda ROOMI. Recibimos tu mensaje${s.interes !== 'Cualquiera' ? ` sobre ${s.interes.toLowerCase()}s` : ''} y queremos ayudarte a encontrar tu próximo hogar.`;
          return (
            <div key={s.cod_solicitud} className={`flex flex-wrap items-start gap-3 rounded-2xl bg-surface-2/70 p-3.5 ${s.atendida ? 'opacity-60' : ''}`}>
              <Avatar nombre={s.nombre} tamano="sm" />
              <div className="min-w-[200px] flex-1">
                <p className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-text">
                  {s.nombre}
                  <span className="text-xs font-normal text-muted">
                    {s.telefono}
                    {s.correo ? ` · ${s.correo}` : ''} · {haceCuanto(s.fecha_creacion)}
                  </span>
                </p>
                <p className="mt-1 text-xs text-primary">Busca: {s.interes === 'Cualquiera' ? 'cualquier tipo' : s.interes}</p>
                {s.mensaje && <p className="mt-1.5 whitespace-pre-wrap break-words text-[13px] text-text/85">{s.mensaje}</p>}
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`https://wa.me/${telefonoInternacional(s.telefono)}?text=${encodeURIComponent(saludo)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary-grad px-4 text-[13px] font-medium text-white shadow-primary transition hover:brightness-110"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </a>
                <IconButton
                  icono={Check}
                  tamano="sm"
                  etiqueta={s.atendida ? 'Marcar como pendiente' : 'Marcar como atendida'}
                  activo={s.atendida}
                  disabled={ocupada === s.cod_solicitud}
                  onClick={() => marcar(s.cod_solicitud, !s.atendida)}
                />
              </div>
            </div>
          );
        })}
        {visibles.length === 0 && <p className="py-4 text-center text-[13px] text-muted">No hay solicitudes pendientes.</p>}
      </div>
    </Card>
  );
}
