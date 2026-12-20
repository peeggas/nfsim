// Código QR como SVG (un solo path), para la demo en vivo y las mesas.
import qrcode from "qrcode-generator";

export function qrSvg(texto: string, { margen = 2, color = "currentColor" } = {}): string {
  const qr = qrcode(0, "M");
  qr.addData(texto);
  qr.make();
  const n = qr.getModuleCount();
  let d = "";
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + margen} ${y + margen}h1v1h-1z`;
  const lado = n + margen * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}" shape-rendering="crispEdges" role="img" aria-label="Código QR"><path fill="${color}" d="${d}"/></svg>`;
}
