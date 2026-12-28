import { useState } from "react";
import { listarTodosBarberos, crearBarbero, renombrarBarbero, activarBarbero, guardarCorreoBarbero, crearCuentaBarbero, claveAleatoria, mensajeAdmin } from "../../services/adminService";
import { useCargar } from "../../hooks/useCargar";
import { limpiarNombre, correoValido } from "../../utils/validaciones";
import Aviso from "../../components/admin/Aviso";
import { panel, inp, btn, btnSec, btnPeligro } from "../../components/admin/estilos";

function Tarjeta({ b, onHecho, onAviso }) {
  const [nombre, setNombre] = useState(b.nombre);
  const [correo, setCorreo] = useState(b.email);
  async function ejecutar(fn, okTxt) {
    try { await fn(); onAviso({ tipo: "ok", texto: okTxt }); onHecho(); }
    catch (e) { onAviso({ tipo: "error", texto: mensajeAdmin(e) }); }
  }
  return (
    <div className={"rounded-xl border p-4 " + (b.activo ? "border-oro/30" : "border-white/10 opacity-70")}>
      <div className="flex flex-wrap items-center gap-2">
        <input aria-label={"Nombre de " + b.nombre} className={inp} maxLength={40} value={nombre} onChange={(e) => setNombre(limpiarNombre(e.target.value))} />
        <button className={btnSec} onClick={() => nombre.trim().length >= 2 ? ejecutar(() => renombrarBarbero(b.id, nombre.trim()), "Nombre actualizado.") : onAviso({ tipo: "error", texto: "El nombre debe tener solo letras (de 2 a 40)." })}>Cambiar nombre</button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input aria-label={"Correo de " + b.nombre} type="email" className={inp + " w-64"} placeholder="correo del barbero" value={correo} onChange={(e) => setCorreo(e.target.value)} />
        <button className={btnSec} onClick={() => correoValido(correo) ? ejecutar(() => guardarCorreoBarbero(b.id, correo.trim().toLowerCase()), "Correo guardado.") : onAviso({ tipo: "error", texto: "Escribe un correo válido." })}>
          {b.email ? "Actualizar correo" : "Guardar correo"}
        </button>
      </div>
      <div className="mt-3">
        {b.activo
          ? <button className={btnPeligro} onClick={() => ejecutar(() => activarBarbero(b.id, false), "Barbero desactivado.")}>Quitar</button>
          : <button className={btnSec} onClick={() => ejecutar(() => activarBarbero(b.id, true), "Barbero reactivado.")}>Reactivar</button>}
        {!b.activo && <span className="ml-3 text-sm text-stone-400">Inactivo</span>}
      </div>
    </div>
  );
}

function CrearCuenta({ barberos, onHecho, onAviso }) {
  const [id, setId] = useState("");
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [res, setRes] = useState(null);
  const [copiado, setCopiado] = useState(false);
  const activos = barberos.filter((b) => b.activo);
  const elegido = id || activos[0]?.id || "";

  function elegir(v) { setId(v); setCorreo((barberos.find((b) => b.id === v) || {}).email || ""); }
  async function crear() {
    const mail = correo.trim().toLowerCase();
    if (!elegido) return onAviso({ tipo: "error", texto: "Elige el barbero." });
    if (!correoValido(mail)) return onAviso({ tipo: "error", texto: "Escribe un correo válido para el barbero." });
    if (clave.length < 8 || !/[A-Za-z]/.test(clave) || !/\d/.test(clave)) return onAviso({ tipo: "error", texto: "La contraseña debe tener mínimo 8 caracteres, con letras y números." });
    try {
      const r = await crearCuentaBarbero(elegido, mail, clave);
      setRes({ creado: r.creado, mail, clave, nombre: (barberos.find((b) => b.id === elegido) || {}).nombre || "el barbero" });
      setClave(""); onAviso(null); onHecho();
    } catch (e) { onAviso({ tipo: "error", texto: e.message }); }
  }
  const datos = res ? "Correo: " + res.mail + "\nContraseña temporal: " + res.clave + "\nEntra a " + window.location.origin + " y toca «Ingresar»." : "";

  return (
    <section className={panel}>
      <h2 className="mb-1 text-lg font-bold text-oro">Crear cuenta de acceso</h2>
      <p className="mb-3 text-sm text-stone-400">Crea el usuario y la contraseña temporal con la que el barbero entra a su agenda.</p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm text-stone-300">Barbero
          <select className={inp + " block"} value={elegido} onChange={(e) => elegir(e.target.value)}>{activos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}</select>
        </label>
        <label className="text-sm text-stone-300">Correo<input type="email" className={inp + " block w-64"} value={correo} onChange={(e) => setCorreo(e.target.value)} /></label>
        <label className="text-sm text-stone-300">Contraseña temporal<input className={inp + " block w-56"} value={clave} onChange={(e) => setClave(e.target.value)} /></label>
        <button className={btnSec} onClick={() => setClave(claveAleatoria())}>Generar</button>
        <button className={btn} onClick={crear}>Crear cuenta</button>
      </div>
      {res && (
        <div className="mt-4 rounded-xl border border-oro/40 p-4">
          {res.creado ? (
            <>
              <p className="font-bold">Cuenta creada para {res.nombre}. Entrégale estos datos:</p>
              <p>Correo: {res.mail}</p><p>Contraseña temporal: {res.clave}</p>
              <button className={btnSec + " mt-2"} onClick={() => navigator.clipboard.writeText(datos).then(() => setCopiado(true), () => setCopiado(false))}>{copiado ? "Copiado" : "Copiar datos"}</button>
            </>
          ) : <p className="font-bold">Ese correo ya tenía cuenta y quedó vinculado a {res.nombre}. Su contraseña no cambió; si la olvidó, puede usar «Olvidé mi contraseña».</p>}
        </div>
      )}
    </section>
  );
}

export default function AdminBarberos() {
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState(null);
  const [nuevo, setNuevo] = useState("");
  const { datos, cargando, error } = useCargar(listarTodosBarberos, [version]);

  async function agregar(e) {
    e.preventDefault();
    if (nuevo.trim().length < 2) return setAviso({ tipo: "error", texto: "Escribe el nombre del barbero." });
    try { await crearBarbero(nuevo.trim()); setNuevo(""); setAviso({ tipo: "ok", texto: "Barbero agregado." }); setVersion((v) => v + 1); }
    catch (err) { setAviso({ tipo: "error", texto: mensajeAdmin(err) }); }
  }

  return (
    <>
      <section className={panel}>
        <h2 className="mb-3 text-xl font-bold text-oro">Barberos</h2>
        <Aviso aviso={aviso} />
        {cargando && <p className="text-stone-400">Cargando…</p>}
        {error && <Aviso aviso={{ tipo: "error", texto: "No se pudieron cargar los barberos." }} />}
        <div className="grid gap-4 md:grid-cols-2">
          {(datos || []).map((b) => <Tarjeta key={b.id + "-" + version} b={b} onAviso={setAviso} onHecho={() => setVersion((v) => v + 1)} />)}
        </div>
        <p className="mt-4 text-sm text-stone-400">Para que un barbero pueda ingresar, además del correo necesita una cuenta de acceso: créala en la tarjeta de abajo.</p>
      </section>
      <CrearCuenta barberos={datos || []} onAviso={setAviso} onHecho={() => setVersion((v) => v + 1)} />
      <section className={panel}>
        <h2 className="mb-3 text-lg font-bold text-oro">Agregar barbero</h2>
        <form onSubmit={agregar} className="flex flex-wrap gap-3">
          <input aria-label="Nombre del nuevo barbero" className={inp} maxLength={40} placeholder="Nombre" value={nuevo} onChange={(e) => setNuevo(limpiarNombre(e.target.value))} />
          <button type="submit" className={btn}>Agregar</button>
        </form>
      </section>
    </>
  );
}
