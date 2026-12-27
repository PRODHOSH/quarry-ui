# Design

## Type
- Pick the display font with the method in `fonts.md`, one with a strong character, plus one quiet font for reading.
- Main line: about `clamp(2.7rem, 7vw, 7.5rem)`, line height 0.9 to 1. Reading text 17 to 19 px, lines of 45 to 75 characters.

## Colour
- Take it from the material: oven tiles, copper hair, a wet lime. One ground, one ink, one loud colour, and maybe one quiet extra.
- Light and loud is allowed. Dark with gold is the easy choice, so make sure you have a reason for it.
- The page below the film feels best when it continues in the same world.
- Calculate contrast, don't guess it: 4.5 to 1 for reading text, 3 to 1 for large text and for the edges of controls.
- The page starts in the colour the film ends in, so there is no seam between them.

## Things that often make a page look generated
None of these is forbidden. They are worth a second look, because people have seen them many times.

| Often seen | Worth trying instead |
|---|---|
| Small capital label over every heading | Delete it. Let the heading say something only this business could say |
| Three words in pills, "Fast · Reliable · Premium" | One concrete sentence |
| Three equal cards with icons | Group by what people choose between. Vary the sizes, use real pictures |
| 01, 02, 03 on sections | Only number real steps |
| Purple to blue gradient, glowing blobs, gradient text | One flat colour taken from the material |
| Coloured bar on the left of cards and quotes | Give the quote real type |
| A line between everything | Space and size. Lines only in tables, forms and lists of prices |
| Everything fades up while scrolling | Move only what changes. Below the film: under 400 ms, under 16 px |
| Emoji and sparkles as icons | One drawn icon family, or no icon |
| "Trusted by", "Happy Customer" | Real names with a real detail, or nothing |

If the user or the brand wants one of these, do it well.

**One highlight idea.** If a phrase needs emphasis, tie it to the business (a stamp, a chalk circle, a thread under the word) and use it once.

## Icons
Use what the project already has. If a site needs more:
- **Brand logos** (social links, payment methods, sign-in buttons): [Simple Icons](https://simpleicons.org) has thousands as clean SVG. Check the brand's own rules, since some, like Google for sign-in, ask for their coloured version. A few brands aren't in it, so get those from the brand itself.
- **Interface icons** (menu, close, arrow): one family throughout, such as Lucide, Phosphor or Tabler. For a site with a strong character, a few drawn by hand can be better.
- Give icon-only buttons a text label for screen readers.

## Words over the film
- One idea per moment: one big line and at most one short sentence.
- Put them where the picture is empty, so their place changes from moment to moment.
- Check reading contrast against the real frame, in the middle of each hold. Add a soft shade on the text's side, never a box over the picture.
- Write like the owner talks. "Board at nine. Wake by the sea." beats "Experience luxury travel redefined." Words like "elevate", "seamless" and "unleash" say little.

## The page below
Include what a visitor needs: a menu bar with a clear action, what is offered, prices, how it works or opening hours, a booking or order form, and a footer.

- One interactive piece that only this business would have.
- Vary the layouts. Three equal cards in a row, again and again, is the template look.
- Labels stay visible in forms, errors say what to fix, and success tells the truth: if nothing is sent, the message says it is a demo.
- No made-up reviews, partner logos or impressive numbers.
- Prices, lists and opening hours live in `lib/<name>/data.ts`, so the owner can change them without touching the design.

## Phones
- Design them separately. A tall screen crops a 16:9 scene, so frame the subject again: other camera distance, words above or below it.
- Buttons at least 44 px tall. Use `svh` for the film height, so the browser bar doesn't make it jump.
- Look at every moment at 390 px wide.

## Finishing
- Every button has hover, pressed and visible focus. Forms keep what was typed and show errors next to the field.
- Width and height, or an aspect ratio, on every picture, so nothing jumps.
- Tab icon, share picture, selection colour and a 404 page in the same style.
- Squint at a screenshot: the eye should land on the most important thing first.

## Everyone can use it
- Real headings in order, one `h1`, and real links and buttons.
- The canvas is hidden from screen readers and its message is also in text. If the headline is drawn in 3D, add it as hidden text and show it when WebGL is missing.
- Reduced motion: nothing moves unless the visitor scrolls.
- Visible focus rings, and a phone menu that closes with Escape.
- The poster loads first (`fetchPriority="high"`, never lazy). Pictures below the film load lazily.
