# Picking fonts

The display font does a lot of the design work. A template look often comes from picking the font by habit. This is a way to pick it by looking instead. Every font named here is an example, not a list to stay inside.

## The method

1. **Three words for the voice.** Not "modern, clean, premium", which fit everybody. For a night train: grand, warm, a little theatrical.
2. **Look at the trade's own lettering.** Shop signs, tickets, packaging, machine plates, menus, old posters. A florist's market sign and a dentist's appointment card are different worlds.
3. **Choose three candidates from three different families** (for example one fat serif, one wide sans, one brush). The first one you thought of is often the one everybody gets, so check it against the others.
4. **Set the real headline in all three and look:**
   `node fonts.mjs fonts.jpg "Board at nine" "Corvelle" "€68 or 21:04" 090e12 f3e9d7 "Rozha One" "Limelight" "Gloock"`
   Show the sheet to the user when they are around. It is a quick and useful decision to share.
5. **Test the winner:** numbers, accents, the currency sign (₹ and € are missing from many display fonts), the longest headline on a 390 px phone, and the brand name at 28 px in the menu bar.
6. **Add one quiet reading font** that differs clearly from it. Two families are usually enough.
7. **Say why in one line.** "Rozha One, because its thick and thin strokes look like a 1930s railway poster." If that line is hard to write, keep looking.

If the brand already has fonts, use those.

## Where to start looking

All are on Google Fonts. Use the table for direction, then go and find a less obvious neighbour.

| The brand feels | Display candidates | Reading font |
|---|---|---|
| Grand, theatrical, night | Rozha One, Limelight, Abril Fatface, Chonburi, Gravitas One | Jost, Mulish |
| Soft, warm, handmade | Caprasimo, Young Serif, Gloock, Chicle | Mulish, Karla |
| Italian, appetite, old sign | Shrikhand, Lobster, Yellowtail, Sansita One, Bevan | Figtree, Karla |
| Friendly and clear (health, family) | Gabarito, Baloo 2, Fredoka, Grandstander | Onest, Atkinson Hyperlegible Next |
| Precise, wide, technical | Unbounded, Michroma, Krona One, Syncopate, Zen Dots | Atkinson Hyperlegible Next, Albert Sans |
| Loud, playful, snack or soda | Bagel Fat One, Rammetto One, Titan One, Lilita One, Dela Gothic One, Climate Crisis | Onest, Albert Sans |
| Heavy work, sport, transport | Big Shoulders, Saira Extra Condensed, League Gothic, Staatliches, Alfa Slab One | Hanken Grotesk, Figtree |
| Quiet luxury, jewellery, scent | Italiana, Marcellus, Bodoni Moda, Cormorant, Poiret One | Jost, Spectral |
| Books, culture, museum | IM Fell English, Newsreader, Playfair, Literata | the same family, or Schibsted Grotesk |
| Japanese or calm craft | Shippori Mincho, Zen Antique, Kaisei Decol, Potta One | Albert Sans |
| Night life, retro, neon | Monoton, Righteous, Bungee, Fascinate | Figtree |

**Other alphabets.** Choose a font made for the script, not a fallback: Anek Tamil, Catamaran, Tiro Tamil or Hind Madurai for Tamil; Anek Devanagari, Mukta or Baloo 2 for Hindi. Indian scripts need more line height, about 1.15 to 1.3 for headlines.

**Other places to look:** Fontshare, Velvetyne, Open Foundry and the foundry of the brand's own font. Read the licence before putting a file on a website.

## Very common choices

Inter, Roboto, Poppins, Montserrat, Open Sans, Lato, DM Sans, Manrope, Space Grotesk, Geist and Plus Jakarta Sans as the display font, and the overused serifs Playfair Display, Instrument Serif and Fraunces. They are good fonts, but many generated pages use them, so they make it harder to stand out. They are fine when the brand or the user wants them, or when they really fit.

## Setting it

- Big type is tight: line height 0.9 to 1, letter spacing about -0.02em. Small type is not.
- The main line is 5 or 6 times the size of the reading text. One weight for display, two for reading.
- Break headlines on purpose with `max-width` in `em`, so no word is left alone on the last line. `&nbsp;` doesn't hold inside `data-lines`, because the lines are split by word. Look at the result at both sizes.
- In Tailwind, put `leading-…` **after** the text size. A size class resets the line height, and `cn()` then drops yours.
- Load fonts through the framework (`next/font`), only the weights you use. The film engine waits for them before it splits lines.
- In a canvas or a 3D texture, wait for `document.fonts.ready` before you draw letters.
