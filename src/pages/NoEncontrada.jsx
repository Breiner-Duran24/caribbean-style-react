import { Link } from "react-router-dom";
export default function NoEncontrada() {
  return (<><h1 className="text-2xl font-bold">Página no encontrada</h1><Link to="/" className="text-oro">Volver al inicio</Link></>);
}
