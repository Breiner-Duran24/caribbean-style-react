export default function Tarjeta({ titulo, children, className = "" }) {
  return (
    <section className={"mb-5 rounded-2xl bg-white p-5 text-neutral-900 " + className}>
      {titulo && <h2 className="mb-3 text-xl font-bold">{titulo}</h2>}
      {children}
    </section>
  );
}
