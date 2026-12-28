import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { supabase } from "../lib/supabase";
import { haySesion, miPerfil, iniciarSesion, cerrarSesion } from "../services/authService";

const AuthContext = createContext({ rol: null, cargando: false });
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [rol, setRol] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [recuperando, setRecuperando] = useState(false);

  const refrescar = useCallback(async () => {
    const p = (await haySesion()) ? await miPerfil() : null;
    const r = p ? p.rol : null;
    setPerfil(p);
    setRol(r);
    setCargando(false);
    return r;
  }, []);

  useEffect(() => {
    refrescar();
    const { data } = supabase.auth.onAuthStateChange((evento) => {
      // El enlace del correo de recuperación abre la app con este evento.
      if (evento === "PASSWORD_RECOVERY") setRecuperando(true);
      setTimeout(refrescar, 0);
    });
    return () => data.subscription.unsubscribe();
  }, [refrescar]);

  const login = async (email, password) => { await iniciarSesion(email, password); return refrescar(); };
  const logout = async () => { await cerrarSesion(); setRol(null); setPerfil(null); };

  return <AuthContext.Provider value={{ rol, perfil, cargando, recuperando, terminarRecuperacion: () => setRecuperando(false), login, logout }}>{children}</AuthContext.Provider>;
}
