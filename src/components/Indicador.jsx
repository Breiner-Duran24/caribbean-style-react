export default function Indicador({ titulo, valor }) {
  return (
    <div className="rounded-2xl bg-white p-5 text-neutral-900">
      <p>{titulo}</p>
      <p className="text-3xl font-bold text-oro-oscuro">{valor}</p>
    </div>
  );
}
