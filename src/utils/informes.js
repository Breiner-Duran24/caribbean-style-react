// Informes descargables (PDF con diseño y Excel con formato).
// Las librerías se cargan solo al pulsar el botón, para no hacer pesado el sitio.
import { pesos } from "./formato";
import { pct, resumenDe, porBarbero, porDia, porServicio } from "./estadisticas";
import { hm, NDIA, diaSemana } from "./fechas";

export function armarInforme({ tipo, desde, hasta, citas, nombres }) {
  const R = resumenDe(citas);
  return {
    titulo: { dia: "Informe diario", semana: "Informe semanal", mes: "Informe mensual" }[tipo],
    rango: desde === hasta ? desde : desde + " al " + hasta,
    archivo: "informe-" + (desde === hasta ? desde : desde + "-al-" + hasta),
    R, citas,
    barberos: porBarbero(citas, nombres),
    dias: porDia(citas, desde, hasta),
    servicios: porServicio(citas),
  };
}

function bajar(blob, nombre) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

async function logoBase64() {
  try {
    const b = await (await fetch("/logo.jpg")).blob();
    return await new Promise((res) => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); });
  } catch { return null; }
}

export async function descargarPDF(I) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth(), M = 40, ORO = [201, 162, 74], NEG = [14, 14, 14];
  const logo = await logoBase64();

  doc.setFillColor(...NEG); doc.rect(0, 0, W, 96, "F");
  doc.setFillColor(...ORO); doc.rect(0, 96, W, 4, "F");
  const tx = M + (logo ? 80 : 0);
  if (logo) doc.addImage(logo, "JPEG", M, 16, 64, 64);
  doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(20); doc.text("Caribbean Style Barber Shop", tx, 43);
  doc.setFont("helvetica", "normal"); doc.setFontSize(12); doc.setTextColor(...ORO); doc.text(I.titulo, tx, 63);
  doc.setFontSize(10); doc.setTextColor(210, 210, 210); doc.text("Periodo: " + I.rango, tx, 80);

  const R = I.R;
  const K = [["Reservas", R.total], ["Completadas", R.comp], ["Canceladas", R.canc], ["Inasistencias", R.ina], ["Cumplimiento", pct(R.cumpl)], ["Ingresos", pesos(R.ing)], ["Ticket promedio", pesos(R.comp ? Math.round(R.ing / R.comp) : 0)], ["Pendientes", R.pend + R.curso]];
  const bw = (W - 2 * M - 30) / 4;
  K.forEach((k, i) => {
    const x = M + (i % 4) * (bw + 10), y = 120 + Math.floor(i / 4) * 62;
    doc.setFillColor(246, 241, 227); doc.roundedRect(x, y, bw, 52, 6, 6, "F");
    doc.setFillColor(...ORO); doc.rect(x, y + 8, 3, 36, "F");
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(90, 90, 90); doc.text(k[0].toUpperCase(), x + 12, y + 20);
    doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.setTextColor(...NEG); doc.text(String(k[1]), x + 12, y + 40);
  });

  const estilo = { theme: "grid", styles: { font: "helvetica", fontSize: 8.5, cellPadding: 5, lineColor: [230, 223, 204], lineWidth: 0.5, textColor: NEG }, headStyles: { fillColor: NEG, textColor: ORO, fontStyle: "bold" }, alternateRowStyles: { fillColor: [250, 247, 238] }, margin: { left: M, right: M, bottom: 50 } };
  const titulo = (t) => {
    let y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : 250) + 28;
    if (y > doc.internal.pageSize.getHeight() - 150) { doc.addPage(); y = 50; }
    doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(...NEG); doc.text(t, M, y);
    doc.setDrawColor(...ORO); doc.setLineWidth(2); doc.line(M, y + 6, M + 40, y + 6);
    return y + 16;
  };
  autoTable(doc, { ...estilo, startY: titulo("Por barbero"), head: [["Barbero", "Reservas", "Completadas", "Pendientes", "Canceladas", "Inasist.", "Cumplim.", "Ingresos"]], body: I.barberos.map((b) => [b.nombre, b.r.total, b.r.comp, b.r.pend + b.r.curso, b.r.canc, b.r.ina, pct(b.r.cumpl), pesos(b.r.ing)]) });
  if (I.dias.length > 1) autoTable(doc, { ...estilo, startY: titulo("Por día"), head: [["Día", "Reservas", "Completadas", "Canceladas", "Inasist.", "Ingresos"]], body: I.dias.map((d) => [NDIA[diaSemana(d.fecha)].slice(0, 3) + " " + d.fecha.slice(5), d.r.total, d.r.comp, d.r.canc, d.r.ina, pesos(d.r.ing)]) });
  autoTable(doc, { ...estilo, startY: titulo("Servicios más pedidos"), head: [["Servicio", "Reservas"]], body: I.servicios.length ? I.servicios.map(([s, n]) => [s, n]) : [["Sin datos", ""]] });
  autoTable(doc, { ...estilo, startY: titulo("Detalle de reservas"), head: [["Fecha", "Hora", "Cliente", "Servicio", "Barbero", "Estado", "Precio"]], body: I.citas.map((c) => [c.fecha, hm(c.inicio), c.cliente, c.servicio, c.barbero, c.estado === "no asistio" ? "no asistió" : c.estado, pesos(c.precio)]) });

  const n = doc.internal.getNumberOfPages();
  for (let p = 1; p <= n; p++) {
    doc.setPage(p); doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(120, 120, 120);
    doc.text("Caribbean Style Barber Shop · " + I.titulo + " · " + I.rango, M, doc.internal.pageSize.getHeight() - 24);
    doc.text("Página " + p + " de " + n, W - M, doc.internal.pageSize.getHeight() - 24, { align: "right" });
  }
  bajar(doc.output("blob"), I.archivo + ".pdf");
}

export async function descargarExcel(I) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = "Caribbean Style Barber Shop";
  const estiloEnc = (ws, fila) => {
    ws.getRow(fila).eachCell((c) => {
      c.font = { bold: true, color: { argb: "FFC9A24A" } };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0E0E0E" } };
      c.alignment = { vertical: "middle", horizontal: "center" };
    });
  };
  const hoja = (nombre, cols, filas) => {
    const ws = wb.addWorksheet(nombre);
    ws.columns = cols.map(([h, w]) => ({ header: h, width: w }));
    filas.forEach((f) => ws.addRow(f));
    estiloEnc(ws, 1);
    ws.views = [{ state: "frozen", ySplit: 1 }];
    return ws;
  };
  const R = I.R;
  const resumen = hoja("Resumen", [["Indicador", 28], ["Valor", 18]], [
    ["Periodo", I.rango], ["Reservas", R.total], ["Completadas", R.comp], ["Canceladas", R.canc], ["Inasistencias", R.ina],
    ["Pendientes y en curso", R.pend + R.curso], ["Cumplimiento", pct(R.cumpl)], ["Ingresos (completadas)", R.ing], ["Ticket promedio", R.comp ? Math.round(R.ing / R.comp) : 0],
  ]);
  resumen.getColumn(2).alignment = { horizontal: "right" };
  [8, 9].forEach((f) => { resumen.getRow(f + 1).getCell(2).numFmt = '"$"#,##0'; });
  const b = hoja("Por barbero", [["Barbero", 22], ["Reservas", 12], ["Completadas", 14], ["Pendientes", 12], ["Canceladas", 12], ["Inasistencias", 14], ["Cumplimiento", 14], ["Ingresos", 16]],
    I.barberos.map((x) => [x.nombre, x.r.total, x.r.comp, x.r.pend + x.r.curso, x.r.canc, x.r.ina, pct(x.r.cumpl), x.r.ing]));
  b.getColumn(8).numFmt = '"$"#,##0';
  const d = hoja("Por día", [["Día", 16], ["Reservas", 12], ["Completadas", 14], ["Canceladas", 12], ["Inasistencias", 14], ["Ingresos", 16]],
    I.dias.map((x) => [NDIA[diaSemana(x.fecha)].slice(0, 3) + " " + x.fecha, x.r.total, x.r.comp, x.r.canc, x.r.ina, x.r.ing]));
  d.getColumn(6).numFmt = '"$"#,##0';
  hoja("Servicios", [["Servicio", 30], ["Reservas", 12]], I.servicios.map(([s, n]) => [s, n]));
  const det = hoja("Detalle", [["Fecha", 12], ["Hora", 8], ["Cliente", 26], ["Celular", 14], ["Servicio", 22], ["Barbero", 16], ["Estado", 14], ["Precio", 14], ["Origen", 12]],
    I.citas.map((c) => [c.fecha, hm(c.inicio), c.cliente, c.telefono || "", c.servicio, c.barbero, c.estado === "no asistio" ? "no asistió" : c.estado, c.precio, c.origen]));
  det.getColumn(8).numFmt = '"$"#,##0';
  det.autoFilter = { from: "A1", to: "I1" };
  const buf = await wb.xlsx.writeBuffer();
  bajar(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), I.archivo + ".xlsx");
}
