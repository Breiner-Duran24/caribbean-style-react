export default function Aviso({ aviso }) {
  if (!aviso || !aviso.texto) return null;
  const c = aviso.tipo === "ok" ? "bg-green-500/15 text-green-300" : "bg-red-500/15 text-red-300";
  return <p role="status" className={"mb-4 rounded-lg px-3 py-2 text-sm font-semibold " + c}>{aviso.texto}</p>;
}
