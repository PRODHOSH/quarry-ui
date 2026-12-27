/**
 * Site only. Live controls shown under a preview. Each control maps to a prop of the component, so
 * what you tune here is exactly what you would pass in your own code.
 */
export type Control =
  | { key: string; label: string; type: "color"; value: string }
  | { key: string; label: string; type: "range"; value: number; min: number; max: number; step: number }
  | { key: string; label: string; type: "choice"; value: string; options: { value: string; label: string }[] }
  | { key: string; label: string; type: "toggle"; value: boolean };

const color = (key: string, label: string, value: string): Control => ({ key, label, type: "color", value });
const range = (key: string, label: string, value: number, min: number, max: number, step = 1): Control => ({ key, label, type: "range", value, min, max, step });
const choice = (key: string, label: string, value: string, options: [string, string][]): Control => ({
  key,
  label,
  type: "choice",
  value,
  options: options.map(([v, l]) => ({ value: v, label: l })),
});
const toggle = (key: string, label: string, value: boolean): Control => ({ key, label, type: "toggle", value });

export const PLAYGROUNDS: Record<string, Control[]> = {
  "hero-card-flight": [
    range("cardWidth", "Card width", 250, 200, 300, 10),
  ],
  "contour-shader": [
    color("line", "Line colour", "#c9f26b"),
    color("glow", "Second colour", "#1fa5a0"),
    color("ground", "Ground", "#06120d"),
    range("density", "Levels", 10, 4, 22, 1),
    range("speed", "Speed", 1, 0.2, 3, 0.1),
    range("pull", "Pointer pull", 1, 0, 2, 0.1),
  ],
  "dot-print": [choice("shape", "Shape", "dot", [["dot", "Dot"], ["square", "Square"], ["line", "Line"], ["cross", "Cross"]]), range("cell", "Spacing", 8, 4, 22, 1), range("angle", "Angle", 45, 0, 90, 5)],
  "night-watch-hero": [choice("look", "Evening", "dusk", [["dusk", "Dusk"], ["frost", "Frost"], ["ember", "Ember"]])],
  "hour-fan-hero": [choice("look", "Sticks", "lacquer", [["lacquer", "Lacquer"], ["ink", "Ink"], ["bamboo", "Bamboo"]])],
  "heron-hero": [choice("look", "Look", "marigold", [["marigold", "Marigold"], ["mint", "Mint"], ["blush", "Blush"], ["ice", "Ice"]])],
  "lantern-footer": [choice("look", "Look", "plaster", [["plaster", "Plaster"], ["clay", "Clay"], ["sage", "Sage"], ["sky", "Sky"]])],
  "lighthouse-footer": [choice("look", "Look", "cobalt", [["cobalt", "Cobalt"], ["bottle", "Bottle"], ["oxblood", "Oxblood"], ["ink", "Ink"]])],
  "whale-footer": [choice("look", "Look", "dusk", [["dusk", "Dusk"], ["teal", "Teal"], ["ember", "Ember"], ["moon", "Moon"]])],
  "maple-footer": [choice("look", "Look", "autumn", [["autumn", "Autumn"], ["blossom", "Blossom"], ["verdant", "Verdant"], ["plum", "Plum"]])],
  "cloud-footer": [choice("look", "Look", "dusk", [["dusk", "Dusk"], ["noon", "Noon"], ["night", "Night"], ["rose", "Rose"]])],
  "harvest-footer": [choice("look", "Look", "summer", [["summer", "Summer"], ["dusk", "Dusk"], ["mint", "Mint"], ["rose", "Rose"]])],
  "alpine-footer": [choice("look", "Look", "pine", [["pine", "Pine"], ["lake", "Lake"], ["rust", "Rust"], ["night", "Night"]])],
  "physics-footer": [choice("pile", "Pile", "tags", [["tags", "Tags"], ["tiles", "Tiles"]])],
  "velocity-marquee": [range("speed", "Drift", 3, 0, 12, 0.5)],
  "brace-title": [range("speed", "Typing speed (ms)", 60, 20, 200, 5)],
  "grid-lines": [range("columns", "Columns", 4, 2, 8, 1)],
  "fan-hero": [range("spread", "Arc", 62, 20, 90, 1)],
  "ascii-lagoon": [
    range("speed", "Speed", 1, 0.2, 2.5, 0.1),
    toggle("glyphs", "Glyphs", true),
    toggle("frost", "Frosted centre", true),
    toggle("paused", "Pause", false),
  ],
  "ascii-aquarium": [
    choice("animal", "Animal", "shark", [["shark", "Shark"], ["hammerhead", "Hammerhead"], ["manta", "Manta"], ["whale", "Whale"], ["jellyfish", "Jellyfish"], ["school", "Sardines"]]),
    choice("colorway", "Colourway", "abyss", [["abyss", "Abyss"], ["mono", "Mono"], ["ember", "Ember"], ["kelp", "Kelp"], ["dusk", "Dusk"], ["paper", "Paper"], ["theme", "Your theme"]]),
    choice("pointer", "Cursor", "avoid", [["off", "Off"], ["avoid", "Avoid"], ["attract", "Attract"]]),
    range("speed", "Speed", 1, 0.2, 2.5, 0.1),
    range("scale", "Size", 1, 0.5, 1.6, 0.05),
    range("detail", "Detail", 9, 6, 16, 1),
    choice("look", "Look", "auto", [["auto", "Auto"], ["tiles", "Tiles"], ["glyphs", "Glyphs"]]),
    toggle("bubbles", "Bubbles", true),
    toggle("paused", "Pause", false),
  ],
  "molten-glass": [
    choice("look", "Look", "magenta", [["magenta", "Magenta"], ["lilac", "Lilac"], ["ocean", "Ocean"], ["ember", "Ember"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("bend", "Bend", 1, 0.2, 2, 0.1),
    range("prism", "Prism", 1, 0, 2.5, 0.1),
  ],
  "black-gloss": [
    choice("look", "Look", "onyx", [["onyx", "Onyx"], ["sapphire", "Sapphire"], ["bordeaux", "Bordeaux"], ["pearl", "Pearl"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("light", "Light", 1, 0.3, 2, 0.1),
    range("layers", "Layers", 4, 2, 6, 1),
  ],
  "chalk-coast": [
    choice("look", "Look", "noon", [["noon", "Noon"], ["golden", "Golden"], ["rose", "Rose"], ["moonlit", "Moonlit"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("wind", "Wind", 1, 0, 2.5, 0.1),
    range("seeds", "Seeds", 1, 0, 2, 0.1),
  ],
  "blossom-lake": [
    choice("look", "Look", "sunset", [["sunset", "Sunset"], ["dawn", "Dawn"], ["ember", "Ember"], ["midnight", "Midnight"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("wind", "Wind", 1, 0, 2.5, 0.1),
    range("petals", "Petals", 1, 0, 2, 0.1),
  ],
  "firefly-valley": [
    choice("look", "Look", "dusk", [["dusk", "Dusk"], ["violet", "Violet"], ["emerald", "Emerald"], ["deep", "Deep"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("wind", "Wind", 1, 0, 2.5, 0.1),
    range("fireflies", "Fireflies", 26, 0, 48, 1),
  ],
  "liquid-chrome": [
    choice("look", "Look", "ultraviolet", [["ultraviolet", "Ultraviolet"], ["ember", "Ember"], ["lagoon", "Lagoon"], ["mono", "Mono"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("flow", "Flow", 1, 0, 2.5, 0.1),
    range("glow", "Glow", 1, 0, 2, 0.1),
  ],
  "light-beams": [
    choice("look", "Look", "ember", [["ember", "Ember"], ["ice", "Ice"], ["pistachio", "Pistachio"], ["orchid", "Orchid"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("angle", "Angle", 0, -40, 40, 1),
    range("streaks", "Streaks", 1.3, 0, 2, 0.1),
  ],
  "marble-coast": [
    choice("look", "Look", "petrol", [["petrol", "Petrol"], ["sunset", "Sunset"], ["midnight", "Midnight"], ["olive", "Olive"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("wind", "Wind", 1, 0, 2.5, 0.1),
    range("petals", "Petals", 1, 0, 2, 0.1),
  ],
  "steel-ribbon": [
    choice("look", "Look", "steel", [["steel", "Steel"], ["rosegold", "Rosegold"], ["midnight", "Midnight"], ["champagne", "Champagne"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("sweep", "Light sweep", 1, 0, 2, 0.1),
    range("depth", "Depth", 1, 0, 2, 0.1),
  ],
  "alpine-chapel": [
    choice("look", "Look", "golden", [["golden", "Golden"], ["morning", "Morning"], ["rose", "Rose"], ["night", "Night"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("wind", "Wind", 1, 0, 2.5, 0.1),
    range("seeds", "Seeds", 1, 0, 2, 0.1),
  ],
  "petal-light": [
    choice("look", "Look", "coral", [["coral", "Coral"], ["orchid", "Orchid"], ["glacier", "Glacier"], ["lime", "Lime"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("breath", "Movement", 1, 0, 2.5, 0.1),
    range("glow", "Backlight", 1, 0, 2, 0.1),
  ],
  "soft-folds": [
    choice("look", "Look", "dawn", [["dawn", "Dawn"], ["lilac", "Lilac"], ["mint", "Mint"], ["dusk", "Dusk"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("drift", "Movement", 1, 0, 2.5, 0.1),
    range("rim", "Rim light", 1, 0, 2, 0.1),
  ],
  "dark-bouquet": [
    choice("look", "Look", "coral", [["coral", "Coral"], ["moonlit", "Moonlit"], ["amber", "Amber"], ["wine", "Wine"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("wind", "Wind", 1, 0, 2.5, 0.1),
    range("petals", "Petals", 1, 0, 2, 0.1),
  ],
  "light-column": [
    choice("look", "Look", "lime", [["lime", "Lime"], ["azure", "Azure"], ["rose", "Rose"], ["solar", "Solar"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("bend", "Bend", 1, 0, 2, 0.1),
    range("width", "Width", 1, 0.4, 2, 0.1),
  ],
  "velvet-glow": [
    choice("look", "Look", "plum", [["plum", "Plum"], ["indigo", "Indigo"], ["moss", "Moss"], ["peach", "Peach"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("size", "Size", 1, 0.5, 2, 0.1),
    range("grain", "Grain", 1, 0, 3, 0.1),
  ],
  "palm-shadow": [
    choice("look", "Look", "linen", [["linen", "Linen"], ["clay", "Clay"], ["sage", "Sage"], ["dusk", "Dusk"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("breeze", "Breeze", 1, 0, 2.5, 0.1),
    toggle("window", "Window", true),
    range("softness", "Softness", 1, 0.4, 2.5, 0.1),
  ],
  "glass-sash": [
    choice("look", "Look", "lagoon", [["lagoon", "Lagoon"], ["ink", "Ink"], ["amber", "Amber"], ["orchid", "Orchid"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("twist", "Twist", 1, 0.2, 2, 0.1),
    toggle("dust", "Sparks", true),
  ],
  "eruption": [
    choice("look", "Look", "night", [["night", "Night"], ["dusk", "Dusk"], ["crimson", "Crimson"], ["blue", "Blue"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("power", "Power", 1, 0.4, 1.8, 0.1),
    range("smoke", "Smoke", 1, 0, 1.5, 0.05),
  ],
  "cloud-falls": [
    choice("look", "Look", "sunrise", [["sunrise", "Sunrise"], ["noon", "Noon"], ["ember", "Ember"], ["moon", "Moon"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("flow", "Flow", 1, 0, 3, 0.1),
    range("depth", "Cloud", 1, 0.5, 1.6, 0.05),
  ],
  "chrome-silk": [
    choice("look", "Look", "mercury", [["mercury", "Mercury"], ["violet", "Violet"], ["copper", "Copper"], ["lagoon", "Lagoon"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("folds", "Folds", 1, 0.5, 2, 0.1),
    range("film", "Oil film", 0.6, 0, 1, 0.05),
  ],
  "tall-grass": [
    choice("look", "Look", "golden", [["golden", "Golden"], ["spring", "Spring"], ["moonlit", "Moonlit"], ["crimson", "Crimson"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("wind", "Wind", 1, 0, 2.5, 0.1),
  ],
  "fogged-window": [
    choice("look", "Look", "city", [["city", "City"], ["dusk", "Dusk"], ["forest", "Forest"], ["morning", "Morning"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("rain", "Rain", 1, 0, 2, 0.1),
    range("mist", "Mist", 1, 0, 1.4, 0.05),
  ],
  "ring-caustic": [
    choice("look", "Look", "night", [["night", "Night"], ["gold", "Gold"], ["silver", "Silver"], ["rose", "Rose"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("dispersion", "Rainbow", 1, 0, 3, 0.1),
  ],
  "engraved-postcard": [
    choice("look", "Look", "marigold", [["marigold", "Marigold"], ["rose", "Rose"], ["monsoon", "Monsoon"], ["indigo", "Indigo"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    choice("place", "Place", "ghats", [["ghats", "Ghats"], ["temple", "Temple"], ["palace", "Palace"], ["monastery", "Monastery"]]),
    range("dots", "Dot size", 1, 0.6, 2, 0.1),
  ],
  "murmuration": [
    choice("look", "Look", "dusk", [["dusk", "Dusk"], ["winter", "Winter"], ["ember", "Ember"], ["dawn", "Dawn"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("birds", "Birds", 20000, 2000, 30000, 1000),
  ],
  "velvet-curtain": [
    choice("look", "Look", "oxblood", [["oxblood", "Oxblood"], ["emerald", "Emerald"], ["midnight", "Midnight"], ["champagne", "Champagne"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("open", "Open", 0, 0, 1, 0.01),
    range("spot", "Spotlight", 1, 0, 2, 0.1),
  ],
  "sand-table": [
    choice("look", "Look", "dune", [["dune", "Dune"], ["bone", "Bone"], ["charcoal", "Charcoal"], ["blush", "Blush"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    choice("pattern", "Pattern", "rosette", [["rosette", "Rosette"], ["ripple", "Ripple"], ["weave", "Weave"]]),
    range("lamp", "Lamp height", 0.5, 0.2, 1, 0.05),
  ],
  "far-storm": [
    choice("look", "Look", "violet", [["violet", "Violet"], ["teal", "Teal"], ["amber", "Amber"], ["steel", "Steel"]]),
    range("speed", "Speed", 1, 0, 3, 0.1),
    range("strikes", "Lightning", 1, 0, 2, 0.1),
  ],
  "dot-ripple": [
    color("color", "Active colour", "#fafafa"),
    color("accent", "Resting colour", "#6b6b6b"),
    choice("interaction", "Cursor", "push", [["off", "Off"], ["push", "Push"], ["pull", "Pull"]]),
    range("spacing", "Spacing", 28, 16, 56, 1),
    range("radius", "Reach", 150, 60, 320, 5),
    toggle("ripples", "Click ripples", true),
  ],
  starfield: [
    color("color", "Star tint", "#ffffff"),
    color("sky", "Sky", "#04060e"),
    range("galaxy", "Milky Way", 1, 0, 2, 0.1),
    choice("interaction", "Cursor", "parallax", [["off", "Off"], ["parallax", "Parallax"]]),
    range("density", "Stars", 1, 0.3, 2.5, 0.1),
    range("speed", "Drift", 1, 0, 4, 0.1),
    range("twinkle", "Twinkle", 0.5, 0, 1, 0.05),
    toggle("shooting", "Shooting stars", true),
  ],
  "square-grid": [
    color("color", "Lines", "#ffffff"),
    color("accent", "Lit squares", "#7aa7ff"),
    choice("interaction", "Cursor", "trail", [["off", "Off"], ["trail", "Light trail"]]),
    range("cell", "Square size", 44, 24, 96, 2),
    toggle("flash", "Idle blinking", true),
    toggle("fade", "Fade edges", true),
  ],
  "glow-trail": [
    color("color", "Core", "#fafafa"),
    color("accent", "Outer", "#7a5cff"),
    choice("interaction", "Cursor", "trail", [["off", "Off"], ["trail", "Leave a trail"]]),
    range("size", "Size", 46, 20, 110, 2),
    range("fade", "Trail length", 1, 0.4, 3, 0.1),
  ],
};
