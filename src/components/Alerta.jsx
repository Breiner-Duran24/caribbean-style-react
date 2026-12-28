export default function Alerta({ tipo = "error", children }) {
  if (!children) return null;
  const c = tipo === "ok" ? "bg-green-100 text-green-900" : "bg-amber-100 text-amber-900";
  return <p role="alert" className={"mt-3 rounded-lg px-3 py-2 text-sm font-semibold " + c}>{children}</p>;
}
