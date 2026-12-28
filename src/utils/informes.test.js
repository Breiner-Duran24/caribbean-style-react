import { describe, it, expect } from "vitest";
import { armarInforme } from "./informes";

describe("armarInforme", () => {
  it("arma el informe con datos reales del periodo", () => {
    const citas = [
      { fecha: "2026-12-27", estado: "completada", precio: 16000, servicio: "Corte", barbero_id: "b1", barbero: "Juan" },
      { fecha: "2026-12-27", estado: "cancelada", precio: 16000, servicio: "Corte", barbero_id: "b1", barbero: "Juan" },
    ];
    const I = armarInforme({ tipo: "dia", desde: "2026-12-27", hasta: "2026-12-27", citas, nombres: { b1: "Juan" } });
    expect(I.titulo).toBe("Informe diario");
    expect(I.rango).toBe("2026-12-27");
    expect(I.archivo).toBe("informe-2026-12-27");
    expect(I.R.ing).toBe(16000);
    expect(I.barberos[0].nombre).toBe("Juan");
    expect(I.dias).toHaveLength(1);
  });
  it("un periodo largo nombra el archivo con el rango", () => {
    const I = armarInforme({ tipo: "semana", desde: "2026-12-21", hasta: "2026-12-27", citas: [], nombres: {} });
    expect(I.archivo).toBe("informe-2026-12-21-al-2026-12-27");
    expect(I.dias).toHaveLength(7);
  });
});
