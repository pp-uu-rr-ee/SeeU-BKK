// Route line colours per base map style. The brand teal disappears on the dark and
// satellite maps, so each style gets its own line colour plus a contrasting casing
// (a wider line drawn underneath) that keeps the route readable over busy roads/imagery.

export type MapStyleName = "dark" | "light" | "satellite";

export const ROUTE_COLORS: Record<MapStyleName, { line: string; casing: string }> = {
  light: { line: "#0E5A5F", casing: "#FFFFFF" }, // brand teal on a white halo
  dark: { line: "#5EEAD4", casing: "#042F2E" }, // light teal, reads as the same brand colour
  satellite: { line: "#22D3EE", casing: "#0B1220" }, // cyan: stands out from greenery and from the traffic palette
};

/** Approximate base colours of the Mapbox styles, used to check contrast in tests */
export const MAP_BACKGROUNDS: Record<MapStyleName, string> = {
  light: "#F2F2F0",
  dark: "#343332",
  satellite: "#4A5A3C",
};

export function routeLinePaint(style: MapStyleName, { dashed = false }: { dashed?: boolean } = {}) {
  return {
    "line-color": ROUTE_COLORS[style].line,
    "line-width": 4,
    "line-opacity": 0.95,
    ...(dashed ? { "line-dasharray": [2, 2] } : {}),
  };
}

export function routeCasingPaint(style: MapStyleName) {
  return {
    "line-color": ROUTE_COLORS[style].casing,
    "line-width": 7,
    "line-opacity": style === "light" ? 0.9 : 0.7,
  };
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two #RRGGBB colours */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
