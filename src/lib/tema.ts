import { useCallback, useEffect, useState } from 'react';

/**
 * Tema de colores. El sitio público siempre usa el tema claro; el panel admin usa el que
 * elija el asesor (oscuro por defecto) y se recuerda en este navegador.
 */
export type Tema = 'oscuro' | 'claro';

const CLAVE = 'roomi-tema-admin';
const COLOR_BARRA: Record<Tema, string> = { oscuro: '#120906', claro: '#F7F2EC' };

export function temaAdminGuardado(): Tema {
  try {
    return localStorage.getItem(CLAVE) === 'claro' ? 'claro' : 'oscuro';
  } catch {
    return 'oscuro';
  }
}

function guardarTemaAdmin(tema: Tema) {
  try {
    localStorage.setItem(CLAVE, tema);
  } catch {
    // Sin almacenamiento (modo privado, etc.): el tema dura solo esta visita.
  }
}

export function aplicarTema(tema: Tema) {
  document.documentElement.classList.toggle('tema-claro', tema === 'claro');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLOR_BARRA[tema]);
}

/** Tema del panel admin con su función para alternarlo. */
export function useTemaAdmin(): { tema: Tema; alternar: () => void } {
  const [tema, setTema] = useState<Tema>(temaAdminGuardado);

  useEffect(() => {
    aplicarTema(tema);
  }, [tema]);

  const alternar = useCallback(() => {
    setTema((t) => {
      const nuevo: Tema = t === 'oscuro' ? 'claro' : 'oscuro';
      guardarTemaAdmin(nuevo);
      return nuevo;
    });
  }, []);

  return { tema, alternar };
}

/** Fuerza el tema claro mientras se muestra una página pública y, al salir, vuelve al tema del admin. */
export function useTemaPublico() {
  useEffect(() => {
    aplicarTema('claro');
    return () => aplicarTema(temaAdminGuardado());
  }, []);
}
