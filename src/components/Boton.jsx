export default function Boton({ secundario, className = "", ...props }) {
  const base = "mt-4 rounded-full px-6 py-3 font-bold disabled:opacity-60 ";
  const estilo = secundario
    ? "border border-oro-oscuro bg-transparent text-oro-oscuro"
    : "bg-oro text-black hover:brightness-105";
  return <button className={base + estilo + " " + className} {...props} />;
}
