import { Routes, Route } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import NuevaClave from "./pages/NuevaClave";
import EnlaceVencido from "./pages/EnlaceVencido";
import Layout from "./components/Layout";
import RutaAdmin from "./components/RutaAdmin";
import Inicio from "./pages/Inicio";
import Servicios from "./pages/Servicios";
import Reservar from "./pages/Reservar";
import MiCita from "./pages/MiCita";
import Resenas from "./pages/Resenas";
import Login from "./pages/Login";
import NoEncontrada from "./pages/NoEncontrada";
import RutaBarbero from "./components/RutaBarbero";
import MiAgenda from "./pages/barbero/MiAgenda";
import AdminLayout from "./components/admin/AdminLayout";
import AdminAgenda from "./pages/admin/AdminAgenda";
import AdminNuevaCita from "./pages/admin/AdminNuevaCita";
import AdminHorarios from "./pages/admin/AdminHorarios";
import AdminEstadisticas from "./pages/admin/AdminEstadisticas";
import AdminCancelaciones from "./pages/admin/AdminCancelaciones";
import AdminHistorial from "./pages/admin/AdminHistorial";
import AdminReservas from "./pages/admin/AdminReservas";
import AdminServicios from "./pages/admin/AdminServicios";
import AdminBarberos from "./pages/admin/AdminBarberos";
import AdminResenas from "./pages/admin/AdminResenas";

export default function App() {
  const { recuperando } = useAuth();
  // Si la persona llegó desde el enlace del correo, primero crea su nueva contraseña.
  if (recuperando) return <NuevaClave />;
  // Supabase devuelve errores del enlace en la dirección (#error=...).
  if (window.location.hash.startsWith("#error=")) return <EnlaceVencido />;
  return (
    <Routes>
      <Route path="/admin" element={<RutaAdmin><AdminLayout /></RutaAdmin>}>
        <Route index element={<AdminAgenda />} />
        <Route path="nueva" element={<AdminNuevaCita />} />
        <Route path="reservas" element={<AdminReservas />} />
        <Route path="barberos" element={<AdminBarberos />} />
        <Route path="horarios" element={<AdminHorarios />} />
        <Route path="servicios" element={<AdminServicios />} />
        <Route path="estadisticas" element={<AdminEstadisticas />} />
        <Route path="cancelaciones" element={<AdminCancelaciones />} />
        <Route path="resenas" element={<AdminResenas />} />
        <Route path="historial" element={<AdminHistorial />} />
      </Route>
      <Route element={<Layout />}>
        <Route path="/" element={<Inicio />} />
        <Route path="/servicios" element={<Servicios />} />
        <Route path="/reservar" element={<Reservar />} />
        <Route path="/mi-cita" element={<MiCita />} />
        <Route path="/resenas" element={<Resenas />} />
        <Route path="/acceso" element={<Login />} />
        <Route path="/barbero" element={<RutaBarbero><MiAgenda /></RutaBarbero>} />
        <Route path="/mi-panel" element={<RutaBarbero><MiAgenda /></RutaBarbero>} />
        <Route path="*" element={<NoEncontrada />} />
      </Route>
    </Routes>
  );
}
