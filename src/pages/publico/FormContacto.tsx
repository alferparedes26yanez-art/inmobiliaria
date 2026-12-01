import { useState } from 'react';
import type { FormEvent } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { Button } from '../../components/ui/basicos';
import { mensajeError } from '../../lib/datos';
import { supabase } from '../../lib/supabase';
import { cn } from '../../lib/utilidades';
import { INTERESES, esquemaContacto } from './datos';
import type { DatosContacto } from './datos';

const VACIO: DatosContacto = { nombre: '', telefono: '', correo: '', interes: 'Cualquiera', mensaje: '', acepta: false as unknown as true };

/** Formulario "Te ayudamos a encontrar tu próximo hogar": guarda la solicitud con registrar_solicitud(). */
export function FormContacto() {
  const [form, setForm] = useState<DatosContacto>(VACIO);
  const [errores, setErrores] = useState<Partial<Record<keyof DatosContacto, string>>>({});
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const cambiar = (campo: keyof DatosContacto) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [campo]: e.target.value }));

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setErrorEnvio(null);
    const r = esquemaContacto.safeParse(form);
    if (!r.success) {
      const nuevos: Partial<Record<keyof DatosContacto, string>> = {};
      for (const issue of r.error.issues) nuevos[issue.path[0] as keyof DatosContacto] ??= issue.message;
      setErrores(nuevos);
      return;
    }
    setErrores({});
    setEnviando(true);
    const { error } = await supabase.rpc('registrar_solicitud', {
      p_nombre: r.data.nombre,
      p_telefono: r.data.telefono,
      p_correo: r.data.correo,
      p_interes: r.data.interes,
      p_mensaje: r.data.mensaje,
    });
    setEnviando(false);
    if (error) {
      setErrorEnvio(mensajeError(error));
      return;
    }
    setEnviado(true);
  };

  if (enviado) {
    return (
      <div className="flex h-full flex-col items-center justify-center py-10 text-center">
        <span className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-success/15 text-success shadow-success">
          <CheckCircle2 className="h-8 w-8" />
        </span>
        <p className="text-2xl font-light text-text">¡Gracias, {form.nombre.trim().split(/\s+/)[0]}!</p>
        <p className="mt-2 max-w-sm text-sm text-muted">Recibimos tu solicitud. Un asesor de ROOMI te escribirá por WhatsApp al {form.telefono} en horario laboral.</p>
        <Button
          variante="secundario"
          className="mt-6"
          onClick={() => {
            setForm(VACIO);
            setEnviado(false);
          }}
        >
          Enviar otra solicitud
        </Button>
      </div>
    );
  }

  const error = (campo: keyof DatosContacto) => errores[campo] && <span className="mt-1 block text-xs text-danger">{errores[campo]}</span>;

  return (
    <form onSubmit={enviar} noValidate className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <label className="block">
        <span className="sr-only">Nombre</span>
        <input className="campo" autoComplete="name" placeholder="Nombre y apellido" value={form.nombre} onChange={cambiar('nombre')} />
        {error('nombre')}
      </label>
      <label className="block">
        <span className="sr-only">Teléfono (WhatsApp)</span>
        <input className="campo" inputMode="tel" autoComplete="tel" maxLength={10} placeholder="Teléfono (09XXXXXXXX)" value={form.telefono} onChange={cambiar('telefono')} />
        {error('telefono')}
      </label>
      <label className="block">
        <span className="sr-only">Correo (opcional)</span>
        <input className="campo" type="email" autoComplete="email" placeholder="Correo (opcional)" value={form.correo} onChange={cambiar('correo')} />
        {error('correo')}
      </label>
      <label className="block">
        <span className="sr-only">¿Qué buscas?</span>
        <select className="campo" value={form.interes} onChange={cambiar('interes')}>
          {INTERESES.map((i) => (
            <option key={i} value={i}>
              {i === 'Cualquiera' ? '¿Qué buscas? (cualquier tipo)' : i}
            </option>
          ))}
        </select>
      </label>
      <label className="block sm:col-span-2">
        <span className="sr-only">Mensaje (opcional)</span>
        <textarea className="campo" rows={3} maxLength={600} placeholder="Cuéntanos qué necesitas: zona, presupuesto, número de habitaciones…" value={form.mensaje} onChange={cambiar('mensaje')} />
        {error('mensaje')}
      </label>

      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-muted sm:max-w-sm">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 shrink-0 accent-[#FF6A1A]"
            checked={form.acepta === true}
            onChange={(e) => setForm((f) => ({ ...f, acepta: e.target.checked as true }))}
          />
          <span className={cn(errores.acepta && 'text-danger')}>Acepto que ROOMI me contacte por WhatsApp o llamada para responder esta solicitud.</span>
        </label>
        <Button type="submit" icono={Send} cargando={enviando} className="sm:w-auto">
          Enviar solicitud
        </Button>
      </div>

      {errorEnvio && (
        <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-[13px] text-danger sm:col-span-2">
          {errorEnvio}
        </p>
      )}
    </form>
  );
}
