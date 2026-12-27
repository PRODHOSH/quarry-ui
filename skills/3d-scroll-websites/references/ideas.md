# Choosing the idea

Ask what the business has that nobody else has, then ask what the camera could do with it. A dentist has teeth, a florist has a field, an eye clinic has an iris. Going through, into or inside something almost always beats circling around it. More story shapes are in `moves.md`.

All seven techniques below were built and shipped in the open source library quarry-ui (`https://github.com/PRODHOSH/quarry-ui`, folders `components/<name>` and `lib/<name>`). The code there is useful when you use a technique. Take the method rather than the look, so the new site has its own scene, palette and words. These seven are examples. An idea of your own that fits the business better is a good reason to leave the table.

| Technique | What the visitor sees | Good for | Pictures needed | Example |
|---|---|---|---|---|
| **Depth walk** | They walk through real looking rooms, doors open ahead | Hotels, trains, restaurants, shops, clinics, property | One 16:9 still per room | `corvelle`, `tizzone` |
| **Object that opens** | A 3D object turns, splits and shows its inside | Dental, watches, tech, food, shoes, anything with parts | One for the inside, or none | `mintwell` |
| **Strands** | Thousands of threads that bend, curl and change colour | Hair, fabric, rope, grass, fibre, energy | None for the strands | `ondee` |
| **Macro fly-through** | The camera skims over a tiny surface and dives into it | Eye care, skin, coffee, gems, science | One flat, straight-on macro photo | `aperta` |
| **Field of cut-outs** | They fly at ground level through thousands of plants or things | Florists, farms, food, perfume, travel | A sheet of cut-outs with a clear background | `field-day` |
| **Hero product and liquid** | A product spins, changes version, and the screen fills with drink | Drinks, beauty, packaged goods | Cut-outs of ingredients | `tickle` |
| **Table from above** | Dishes or products glide past on changing cloth | Restaurants, bakeries, jewellery, stationery | Top-down cut-outs | `tizzone` |

You can join two: walk into the oven, let the fire fill the screen, and come out on the table. Use one full-screen moment (fire, black, liquid, a colour burst) to hide the join.

## How each one works

**Depth walk.** `createDepthWalk` in the engine pushes every pixel of a still back to its real distance, so near things slide past far things. Each room hangs behind the doorway of the room before. Ask for one-point perspective with the door exactly in the middle. Move forward, not sideways: a sideways step of more than about 10 cm shows stretched edges. Paint windows pure green in the picture, cut them out with `plate.mjs`, and put moving scenery behind.

**Object that opens.** Build the shape in code: `LatheGeometry` for round things, extruded curves for flat ones, signed distance shapes meshed in Python for organic ones. Store finished meshes as small binary files. Use `clippingPlanes` or two halves with a picture on the cut face. Labels name the parts while it is open.

**Strands.** One `InstancedBufferGeometry`: a thin ribbon, 8,000 on phones and 20,000 on desktop, bent in the vertex shader. A look is four values (wave, curl, root colour, tip colour), and scrolling blends one look into the next. The shine is a highlight along the strand (Kajiya-Kay), and moving the light makes it feel alive.

**Macro fly-through.** Unroll the photo into a strip (angle by distance from the centre), then use it as colour and height on a ring. The hole in the middle can now open and close. Come in low over the relief, then go through.

**Field of cut-outs.** One atlas picture, instanced planes that face the camera and sway from the ground up. Sort them back to front once and always fly the same way, so soft edges stay clean. Place them with a seeded random so every visit is the same. Giant 3D words standing in the field give it scale.

**Hero product and liquid.** `LatheGeometry` for the can, a label drawn on a canvas, drops as a normal map, and an environment made of long soft boxes: metal looks like metal only when it has something to reflect. Liquid is one height value read by the surface, the bubbles and the fruit.

**Table from above.** A perspective camera pointing straight down, a cloth with a weave normal map, and plates that turn a little as they pass. Soft shadows come from a blurred dark disc.

## Test the idea before you build it

- Can you say it in one sentence without the word "animation"?
- Would it make no sense for a different business?
- Is there one moment people would show a friend?
- Does the last moment lead to the button?

If one answer is no, find a better idea. It is the cheapest time to change it.
