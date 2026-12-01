import { useState } from 'react';
import type { FormEvent } from 'react';
import { CalendarCheck, CheckCircle2 } from 'lucide-react';
import { Button, Skeleton } from '../../components/ui/basicos';
import { exigir, mensajeError, useConsulta } from '../../lib/datos';
import { supabase } from '../../lib/supabase';
import { cn, fechaLarga, hoyEcuador, sumarDias } from '../../lib/utilidades';
import { HORARIOS, esquemaReserva, horaActualEcuador } from './datos';
import type { DatosReserva, PropiedadPublica } from './datos';

const VACIO: DatosReserva = { nombre: '', apellido: '', cedula: '', telefono: '', correo: '', fecha: '', hora: '' };

/**
 * Formulario para agendar la visita a una propiedad. Llama a agendar_visita() y luego a la
 * Edge Function de WhatsApp (sin bloquear la reserva si esta falla).
 */
export function FormReserva({ propiedad }: { propiedad: PropiedadPublica }) {
  const [form, setForm] = useState<DatosReserva>(VACIO);
  const [errores, setErrores] = useState<Partial<Record<keyof DatosReserva, string>>>({});
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [codCita, setCodCita] = useState<number | null>(null);
  const hoy = hoyEcuador();
  const cod = propiedad.cod_propiedad;

  const ocupados = useConsulta(async () => {
    if (!form.fecha) return [] as string[];
    const horas = exigir(await supabase.rpc('horarios_ocupados', { p_cod_propiedad: cod, p_fecha: form.fecha }));
    return horas.map((h) => String(h).slice(0, 5));
  }, [cod, form.fecha]);

  const cambiar = (campo: keyof DatosReserva) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [campo]: e.target.value }));
  const horaLibre = (h: string) => !(ocupados.datos ?? []).includes(h) && !(form.fecha === hoy && Number(h.slice(0, 2)) <= horaActualEcuador());

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setErrorEnvio(null);
    const resultado = esquemaReserva.safeParse(form);
    if (!resultado.success) {
      const nuevos: Partial<Record<keyof DatosReserva, string>> = {};
      for (const issue of resultado.error.issues) nuevos[issue.path[0] as keyof DatosReserva] ??= issue.message;
      setErrores(nuevos);
      return;
    }
    if (resultado.data.fecha < hoy) {
      setErrores({ fecha: 'La fecha debe ser de hoy en adelante.' });
      return;
    }
    setErrores({});
    setEnviando(true);
    const d = resultado.data;
    const { data, error } = await supabase.rpc('agendar_visita', {
      p_cedula: d.cedula,
      p_nombre: d.nombre,
      p_apellido: d.apellido,
      p_telefono: d.telefono,
      p_correo: d.correo,
      p_cod_propiedad: cod,
      p_fecha: d.fecha,
      p_hora: d.hora,
    });
    setEnviando(false);
    if (error) {
      setErrorEnvio(mensajeError(error));
      ocupados.recargar();
      return;
    }
    void supabase.functions.invoke('enviar-whatsapp', { body: { cod_cita: data } }).catch(() => undefined);
    setCodCita(data);
  };

  if (codCita != null) {
    return (
      <div className="flex flex-col items-center py-4 text-center">
        <span className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-success/15 text-success">
          <CheckCircle2 className="h-8 w-8" />
        </span>
        <h3 className="text-2xl font-light text-text">¡Tu visita está agendada!</h3>
        <p className="mt-1.5 max-w-sm text-sm text-muted">
          {form.nombre.trim()}, te esperamos. Recibirás la confirmación por WhatsApp al {form.telefono}.
        </p>
        <dl className="mt-5 w-full space-y-2.5 rounded-3xl bg-surface-2 p-5 text-left text-sm">
          {[
            ['Propiedad', propiedad.nombre_comercial],
            ['Dirección', propiedad.direccion],
            ['Fecha', fechaLarga(form.fecha)],
            ['Hora', form.hora],
            ['Código de cita', `#${codCita}`],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4">
              <dt className="shrink-0 text-muted">{k}</dt>
              <dd className="text-right text-text first-letter:uppercase">{v}</dd>
            </div>
          ))}
        </dl>
        <Button
          variante="secundario"
          className="mt-5"
          onClick={() => {
            setCodCita(null);
            setForm((f) => ({ ...f, fecha: '', hora: '' }));
          }}
        >
          Agendar otra visita
        </Button>
      </div>
    );
  }

  const error = (campo: keyof DatosReserva) => errores[campo] && <span className="mt-1 block text-xs text-danger">{errores[campo]}</span>;

  return (
    <form onSubmit={enviar} noValidate>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="etiqueta">Nombre</span>
          <input className="campo" autoComplete="given-name" value={form.nombre} onChange={cambiar('nombre')} />
          {error('nombre')}
        </label>
        <label className="block">
          <span className="etiqueta">Apellido</span>
          <input className="campo" autoComplete="family-name" value={form.apellido} onChange={cambiar('apellido')} />
          {error('apellido')}
        </label>
        <label className="block">
          <span className="etiqueta">Cédula</span>
          <input className="campo" inputMode="numeric" maxLength={10} placeholder="10 dígitos" value={form.cedula} onChange={cambiar('cedula')} />
          {error('cedula')}
        </label>
        <label className="block">
          <span className="etiqueta">WhatsApp</span>
          <input className="campo" inputMode="tel" autoComplete="tel" maxLength={10} placeholder="09XXXXXXXX" value={form.telefono} onChange={cambiar('telefono')} />
          {error('telefono')}
        </label>
        <label className="col-span-2 block">
          <span className="etiqueta">Correo</span>
          <input className="campo" type="email" autoComplete="email" placeholder="tu@correo.com" value={form.correo} onChange={cambiar('correo')} />
          {error('correo')}
        </label>
        <label className="col-span-2 block">
          <span className="etiqueta">Fecha de la visita</span>
          <input className="campo" type="date" min={hoy} max={sumarDias(hoy, 90)} value={form.fecha} onChange={(e) => setForm((f) => ({ ...f, fecha: e.target.value, hora: '' }))} />
          {error('fecha')}
        </label>
      </div>

      <p className="etiqueta mt-4">Horario (09:00 a 18:00)</p>
      {!form.fecha ? (
        <p className="rounded-2xl bg-surface-2 px-4 py-3.5 text-center text-[13px] text-muted">Elige una fecha para ver los horarios disponibles.</p>
      ) : ocupados.cargando ? (
        <Skeleton className="h-10 rounded-full" />
      ) : (
        <div className="flex flex-wrap gap-2">
          {HORARIOS.map((h) => {
            const libre = horaLibre(h);
            return (
              <button
                key={h}
                type="button"
                disabled={!libre}
                aria-pressed={form.hora === h}
                onClick={() => setForm((f) => ({ ...f, hora: h }))}
                className={cn(
                  'h-9 rounded-full border px-3.5 text-[13px] transition',
                  form.hora === h
                    ? 'border-transparent bg-primary-grad text-white shadow-primary'
                    : libre
                      ? 'border-border bg-surface-2 text-text hover:bg-surface-3'
                      : 'cursor-not-allowed border-border bg-surface-2/50 text-muted/50 line-through',
                )}
              >
                {h}
              </button>
            );
          })}
        </div>
      )}
      {error('hora')}
      {ocupados.error && <span className="mt-1 block text-xs text-danger">{ocupados.error}</span>}

      {errorEnvio && (
        <p role="alert" className="mt-4 rounded-2xl bg-danger/10 px-4 py-3 text-[13px] text-danger">
          {errorEnvio}
        </p>
      )}

      <Button type="submit" tamano="lg" icono={CalendarCheck} cargando={enviando} className="mt-5 w-full">
        Agendar visita
      </Button>
      <p className="mt-2.5 text-center text-xs text-muted">Te enviaremos la confirmación y un recordatorio por WhatsApp.</p>
    </form>
  );
}
