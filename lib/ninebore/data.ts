export const LINKS = [
  { href: "#parts", label: "Parts" },
  { href: "#size", label: "How small" },
  { href: "#quote", label: "Get a price" },
];

/** Six parts from the picture sheet, three across and two down. */
export const PARTS = [
  { cell: 0, name: "Impeller", metal: "Aluminium 7075", hold: "±8 µm", time: "41 min", tone: "#c9cdca" },
  { cell: 1, name: "Helical gear", metal: "Case-hardened steel", hold: "±5 µm", time: "1 h 12", tone: "#ff5a1f" },
  { cell: 2, name: "Pocket bracket", metal: "Anodised aluminium", hold: "±10 µm", time: "26 min", tone: "#20262b" },
  { cell: 3, name: "Manifold", metal: "Brass", hold: "±12 µm", time: "38 min", tone: "#20262b" },
  { cell: 4, name: "Bone plate", metal: "Titanium, grade 5", hold: "±4 µm", time: "55 min", tone: "#c9cdca" },
  { cell: 5, name: "Heat sink", metal: "Black anodised", hold: "±15 µm", time: "19 min", tone: "#ff5a1f" },
] as const;

export const METALS = [
  { id: "al", name: "Aluminium", base: 46, days: 6 },
  { id: "br", name: "Brass", base: 58, days: 6 },
  { id: "st", name: "Stainless steel", base: 84, days: 8 },
  { id: "ti", name: "Titanium", base: 162, days: 11 },
] as const;
export const HOLDS = [
  { id: "50", name: "±50 µm, a loose fit", k: 1 },
  { id: "10", name: "±10 µm, a good fit", k: 1.35 },
  { id: "4", name: "±4 µm, our best", k: 2.1 },
] as const;

/** What the probe reads in each of the nine bores, in millimetres. */
export const READINGS = ["12.001", "12.002", "11.999", "12.000", "12.003", "11.998", "12.001", "12.002", "12.000"] as const;

/** Film time: three heavy passes, one fine pass, measuring, lifting out, and the full tray. */
export const JOB = { rough: [0.09, 0.42], fine: [0.45, 0.6], probe: [0.645, 0.765], lift: [0.79, 0.88], tray: [0.88, 0.97] } as const;
