# Film moves and the words for them

Two uses. When a user says one of these words, build that thing. When an idea feels flat, find a stronger one here. One or two big moves per site usually feel stronger than many.

## Story shapes

The shapes behind the best scroll films, seven more next to the techniques in `ideas.md`. Use the shape with a new subject. Don't rebuild the site it came from.

| Shape | What happens | Needs |
|---|---|---|
| **Exploded view** | The product floats apart into named layers, then closes again | Separate parts, one label each |
| **One object, whole page** | The thing you picked in the hero travels down the page, shows its inside, and lands on its own card in the shop | One 3D object that never disappears between sections |
| **It was inside all along** | The camera pulls back, and the landscape turns out to be the pattern on a jumper, or the painting hangs in a room | Two scales of one picture, matched exactly |
| **Follow the material** | Leaves are ground, the powder falls, water pours, the drop leads down to the cup | One substance that carries the camera from step to step |
| **Dive into the texture** | Straight into the coffee, through the crema, and out on the other side at the product | A surface that can fill the whole screen |
| **The ride** | An elevator, a cable car, a conveyor: the floors go past and a counter climbs | Several places and one honest number |
| **Dollhouse** | The building stands open from above, light switches work, one click walks you in | A top view and an eye level view of the same place |

Other ideas worth borrowing: strands of light that change shape and end as a real dashboard, a job done from start to finish (crane, truck, road), and a giant word standing **behind** the subject so the two overlap.

These come from three open source collections under the MIT licence: Motionsites-AI [claude-skill](https://github.com/Motionsites-AI/claude-skill), [cinematic-scroll](https://github.com/Motionsites-AI/cinematic-scroll) and [walk-in-skill](https://github.com/Motionsites-AI/walk-in-skill). Look there for full build descriptions, and for sites made from real video.

## Camera

| Word | Means | How |
|---|---|---|
| Dolly in, push in | The camera itself moves closer, so near things slide past | Move `camera.position`, don't zoom |
| Orbit | Circles the subject | Angle from `p`, look at the middle. Best with a stop on the good side |
| Crane, boom | Rises or drops | Height from `keys` |
| Fly-through | Passes between or through things | Things on both sides of the path, close to the lens |
| Dolly zoom | Moves in while the lens widens, so the background stretches | Change distance and `fov` together, keep the subject's size |
| Rack focus | Sharpness moves from one thing to another | Blur pass by depth, or two layers |
| Infinite zoom | Every picture holds the next one | Nested planes, each scaled by the same factor |
| One take | No cuts at all | Hide joins behind a door, black, fire, liquid or a passing object |
| Match cut | One shape becomes another: a plate, a wheel, the sun | Same place, same size, same angle at the change |
| Bullet time | The world stops and the camera moves | Freeze time, keep scrolling the angle |

## Light and material

| Word | How |
|---|---|
| God rays, light shafts | A few soft additive planes, or a radial blur from the lamp. Dust in them sells it |
| Rim light | A strong light behind and to the side. Separates dark things from a dark ground |
| Caustics | Moving bright web under water or glass, as an animated texture |
| Glass, refraction | `MeshPhysicalMaterial` with `transmission`, `thickness` and `ior`. Costs a full extra render |
| Iridescence, soap film | `iridescence` on the same material |
| Subsurface scattering | Light that goes into skin, wax, teeth or petals: warm the shadow side, brighten thin parts |
| Fresnel | Edges reflect more than the middle. Physical materials do it. Add it in your own shaders |
| Anisotropic shine | Stretched highlights on hair and brushed metal |
| Volumetric fog | Colour by distance first, `FogExp2`. Ray marching only if it is the main idea |

## Movement and surface

| Word | How |
|---|---|
| Particles, GPGPU | Points or instances, with positions kept in textures above about 50,000 |
| Morph | Blend between two sets of positions with the same number of points |
| Dissolve, burn | Noise against a rising threshold, with a glowing edge |
| Displacement | Vertex shader pushes the surface by noise or a picture |
| Fluid, liquid | One shared height for simple fills. Metaballs or a real simulation only as the main idea |
| Kinetic type | Letters that stretch, bounce or stand in the scene as objects |
| Scramble, split lines | Letters settle into place, lines rise from behind an edge |
| Pin, scrub | The screen stays while scrolling drives time. `Film` does this |
| 2.5D, parallax | Layers at different depths. The depth walk is the strong version |
| Spotlight reveal | The pointer uncovers a second picture that matches the first exactly: x-ray, night, before and after |

## Timing

- Fast start, soft landing. Heavy things take longer and settle, light things flutter.
- Neighbours react a moment later and half as much. That is what makes a crowd of things feel alive.
- Not sure how something moves? Watch a real one on video and copy its height and speed over time.
- Before the big moment, go nearly still.
