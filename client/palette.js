const palettes = {
  dark: {
    "color-scheme": "dark",
    ink: "#fff8ed",
    muted: "#d8cfc0",
    accent: "#f0c986",
    line: "#e0c6a367",
    divider: "#e0c6a338",
    surface: "#151515e8",
    inset: "#090909ed",
    raised: "#34312d",
    hover: "#eaca9324",
    chat: "#121212dd",
    blue: "#a3dcff",
    danger: "#ffa88f",
    scrollbar: "#9a8975",
    "map-icon-filter": "none",
  },
  light: {
    "color-scheme": "light",
    ink: "#241c18",
    muted: "#594940",
    accent: "#704417",
    line: "#63472580",
    divider: "#63472545",
    surface: "#fff4e3f2",
    inset: "#f3e2ccf2",
    raised: "#e6cfaf",
    hover: "#b1783b35",
    chat: "#fff4e3ed",
    blue: "#16577c",
    danger: "#962f24",
    scrollbar: "#846243",
    "map-icon-filter": "brightness(.45)",
  },
  ragnarok: {
    "color-scheme": "light",
    ink: "#1e2741",
    muted: "#475476",
    accent: "#254793",
    line: "#788bb78c",
    divider: "#788bb754",
    surface: "#f8f8f8f5",
    inset: "#e8edf8f5",
    raised: "#dbe4f8",
    hover: "#b8c8f880",
    chat: "#fcfcfef0",
    chrome: "linear-gradient(180deg, #e4edfd, #b8c8f8)",
    blue: "#175582",
    danger: "#a12935",
    scrollbar: "#687fae",
    hp: "#80e67a",
    sp: "#82b6fc",
    "map-icon-filter": "brightness(.45)",
  },
};

export function setPalette(sheet, value) {
  const appearance = typeof value === "string" && Object.hasOwn(palettes, value) ? value : "dark";
  const { "color-scheme": scheme, ...colors } = palettes[appearance];
  const properties = Object.entries(colors).map(([name, value]) => `--field-${name}: ${value};`);
  sheet.replaceSync(`:host { color-scheme: ${scheme}; ${properties.join(" ")} }`);
  return appearance;
}
