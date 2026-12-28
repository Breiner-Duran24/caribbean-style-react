// Se muestra cuando Supabase devuelve a la app con un error en la dirección
// (por ejemplo: el enlace del correo ya se usó o venció).
export default function EnlaceVencido() {
  function volver() {
    window.location.hash = "#/acceso";
  }
  return (
    <div className="mx-auto mt-16 max-w-md px-5">
      <div className="rounded-3xl border border-oro/30 bg-white/5 p-8 text-center">
        <img src="/logo.jpg" alt="" className="mx-auto h-20 w-20 rounded-full border-2 border-oro" />
        <h1 className="mt-4 text-2xl font-bold">El enlace ya no sirve</h1>
        <p className="mt-2 text-stone-300">
          Este enlace del correo venció o ya fue usado. Pide uno nuevo desde «Olvidé mi contraseña» y ábrelo
          enseguida, una sola vez, en este mismo navegador.
        </p>
        <button onClick={volver} className="mt-6 rounded-full bg-oro px-6 py-3 font-bold text-black">Ir al acceso</button>
      </div>
    </div>
  );
}
