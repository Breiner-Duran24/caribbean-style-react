import { useId } from "react";

export default function Campo({ etiqueta, children }) {
  const id = useId();
  const hijo = children.props ? { ...children, props: { ...children.props, id } } : children;
  return (
    <div className="mt-3">
      <label htmlFor={id} className="mb-1 block text-sm text-neutral-600">{etiqueta}</label>
      {hijo}
    </div>
  );
}
export const estiloInput =
  "w-full rounded-xl border border-stone-300 bg-white px-3 py-3 text-neutral-900 focus:outline-2 focus:outline-oro";
