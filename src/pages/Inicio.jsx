import { Link } from "react-router-dom";
import { listarServicios } from "../services/serviciosService";
import { listarResenas } from "../services/resenasService";
import { useCargar } from "../hooks/useCargar";
import { pesos } from "../utils/formato";

const MOTIVOS = [
  ["01", "Barberos profesionales", "Cortes clásicos y de tendencia hechos con precisión."],
  ["02", "Higiene impecable", "Herramientas limpias en cada servicio, como destacan nuestros clientes."],
  ["03", "Productos de calidad", "Usamos productos que cuidan tu cabello y tu piel."],
  ["04", "Reserva en línea", "Elige servicio, barbero y hora desde tu celular, las 24 horas."],
];

const titulo = "mb-4 mt-10 text-2xl font-bold";
const botonClaro = "inline-block rounded-full border border-oro px-6 py-3 font-bold text-oro no-underline hover:bg-oro hover:text-black";

export default function Inicio() {
  const servicios = useCargar(listarServicios);
  const resenas = useCargar(listarResenas);
  return (
    <>
      <section className="flex flex-wrap items-center gap-8 rounded-3xl bg-gradient-to-br from-[#f0cf8a] to-[#c9a24a] p-10 text-neutral-900">
        <img src="/logo.jpg" alt="Logo de Caribbean Style Barber Shop" className="h-44 w-44 rounded-full shadow-[0_0_0_5px_#111]" />
        <div className="max-w-xl">
          <p className="text-sm font-semibold uppercase tracking-widest">Barber Shop · Santa Marta</p>
          <h1 className="mt-1 text-4xl font-extrabold leading-tight">Donde la tradición y las tendencias se encuentran</h1>
          <p className="mt-2">Mz 3 local 09, Ciudad Equidad</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/reservar" className="rounded-full bg-black px-6 py-3 font-bold text-oro no-underline">Reservar cita</Link>
            <Link to="/servicios" className="rounded-full border-2 border-black px-6 py-3 font-bold text-black no-underline">Ver servicios</Link>
            <Link to="/mi-cita" className="rounded-full border-2 border-black px-6 py-3 font-bold text-black no-underline">Mi cita</Link>
          </div>
        </div>
      </section>

      <h2 className={titulo}>¿Por qué Caribbean Style?</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {MOTIVOS.map(([n, t, d]) => (
          <div key={n} className="rounded-2xl bg-white p-5 text-neutral-900">
            <p className="text-3xl font-bold text-oro-oscuro">{n}</p>
            <h3 className="mt-1 font-bold">{t}</h3>
            <p className="text-sm text-neutral-600">{d}</p>
          </div>
        ))}
      </div>

      <h2 className={titulo}>Servicios destacados</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(servicios.datos || []).slice(0, 6).map((s) => (
          <Link key={s.id} to={"/reservar?servicio=" + s.id} className="rounded-2xl bg-white p-5 text-neutral-900 no-underline hover:ring-2 hover:ring-oro">
            <h3 className="font-bold">{s.nombre}</h3>
            <p className="text-sm text-neutral-600">{s.duracion_min} min</p>
            <p className="text-xl font-bold text-oro-oscuro">{pesos(s.precio)}</p>
          </Link>
        ))}
      </div>
      {servicios.cargando && <p className="text-stone-400">Cargando servicios…</p>}
      <p className="mt-4"><Link to="/servicios" className={botonClaro}>Ver todos los servicios</Link></p>

      <h2 className={titulo}>Lo que dicen nuestros clientes</h2>
      <div className="rounded-2xl bg-white p-5 text-neutral-900">
        {resenas.datos && resenas.datos.length === 0 && <p className="text-neutral-600">Aún no hay reseñas. ¡Sé el primero!</p>}
        <div className="grid gap-4 sm:grid-cols-3">
          {(resenas.datos || []).slice(0, 3).map((r) => (
            <p key={r.id}>
              <span className="text-oro-oscuro">{"★".repeat(r.estrellas)}</span> “{r.texto}”
              <br /><span className="text-sm text-neutral-500">{r.nombre}</span>
            </p>
          ))}
        </div>
      </div>
      <p className="mt-3"><Link to="/resenas" className="text-oro">Ver todas las reseñas y dejar la tuya</Link></p>

      <section className="mt-10 rounded-2xl bg-white p-6 text-center text-neutral-900">
        <h2 className="mb-2 text-2xl font-bold">Visítanos</h2>
        <p>Mz 3 local 09, Ciudad Equidad, Santa Marta</p>
        <p>Lunes a sábado 9:15 a. m. – 8:00 p. m. · Domingo 9:15 a. m. – 3:00 p. m.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <a href="tel:+573042955886" className="rounded-full bg-black px-6 py-3 font-bold text-oro no-underline">Llamar</a>
          <a href="https://wa.me/573042955886?text=Hola%2C%20quisiera%20informaci%C3%B3n%20sobre%20una%20cita%20en%20Caribbean%20Style." target="_blank" rel="noopener noreferrer" className="rounded-full bg-oro px-6 py-3 font-bold text-black no-underline">WhatsApp</a>
          <a href="https://www.instagram.com/caribbeanstyle24/" target="_blank" rel="noopener noreferrer" className="rounded-full border-2 border-black px-6 py-3 font-bold text-black no-underline">Instagram</a>
        </div>
      </section>
    </>
  );
}
