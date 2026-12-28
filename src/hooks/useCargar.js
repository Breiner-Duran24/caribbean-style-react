import { useEffect, useState } from "react";

// Ejecuta una funcion async al montar y expone { datos, cargando, error }.
export function useCargar(fn, deps = []) {
  const [estado, setEstado] = useState({ datos: null, cargando: true, error: null });
  useEffect(() => {
    let vivo = true;
    setEstado((e) => ({ ...e, cargando: true, error: null }));
    fn()
      .then((datos) => vivo && setEstado({ datos, cargando: false, error: null }))
      .catch((error) => vivo && setEstado({ datos: null, cargando: false, error }));
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return estado;
}
