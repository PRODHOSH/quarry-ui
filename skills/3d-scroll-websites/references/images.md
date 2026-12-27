# Making the pictures

Most coding agents can't generate photos themselves, so use whatever the user has. If you don't know yet, ask, with these choices:

| What they have | How to use it | Watch out for |
|---|---|---|
| **ChatGPT** (tested most) | Claude in Chrome, the loop below | Makes clear backgrounds, keeps one style within a chat, up to about 1672 px wide |
| **Gemini** | Claude in Chrome at `https://gemini.google.com/`, the same loop | Often no clear background, so ask for a flat one and cut it out (below). Good at keeping an object the same when you attach the earlier picture |
| **Another tool**: Midjourney, Adobe Firefly, Ideogram, Leonardo, Krea, Flux | In Chrome if it has a website and they are signed in. Otherwise write them the prompts, one per picture, and they send back the files | Check that their plan allows commercial use |
| **An image API or connector** they already pay for | Call it from a script. The key stays in an environment variable: never in chat, code or a commit | It costs money per picture. Say how many you need and get a yes first |
| **Their own photos** | Best for a real business. Straight on, camera level, everything sharp | A phone photo is fine for the depth walk if it is 16:9 and steady |
| **Free photo sites**: Unsplash, Pexels | Good for one place or texture | Read the licence, note the source, and expect the style to differ between pictures |
| **Nothing** | Pick a film made in code: strands, a product with liquid, light, type, particles | Often the sharpest result of all. Offer it as a real option, not as a loss |

Suggest a second way before you give up on pictures, and never sign up for a service or pay for one on the user's behalf. Tools change quickly, so trust what you see on the page over this table. If a tool puts a visible mark on its pictures, use another tool or plan. Don't erase it.

## Before the first picture

- The browser tools are named `mcp__claude-in-chrome__*`. Load them in one `ToolSearch` call: `tabs_context_mcp`, `tabs_create_mcp`, `navigate`, `computer`, `javascript_tool`, `tabs_close_mcp`. If they aren't there, the user needs the Claude in Chrome extension.
- Open the tool in a new tab. If it asks to sign in, stop and let the user do it. Never type their password, and don't touch their other chats or settings.
- Files land in the user's Downloads folder. If they haven't already said that is fine, ask once for the whole job.
- Prompts go to an outside service, so leave out names, emails, client details and anything private.

## The loop

1. **Focus the box.** Click it, or run `document.querySelector('[aria-label="Ask ChatGPT"], #prompt-textarea').focus()`. That is ChatGPT's box. In other tools, or if it isn't found, take a screenshot and click it.
2. **Type the prompt as one paragraph,** then press Enter. A line break in the text can send it half finished.
3. **Don't wait and watch.** Open three or four tabs, one per site, send a prompt in each, and work on code meanwhile. A picture usually takes a minute or two.
4. **Download the full size file** with `javascript_tool`. This takes the newest large picture in the chat:

```js
const pick = [...document.images].filter((i) => i.naturalWidth > 900).pop();
if (pick) {
  const blob = await (await fetch(pick.src)).blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'site-room.png';
  a.click();
  `${blob.type} ${blob.size} ${pick.naturalWidth}x${pick.naturalHeight}`;
} else 'not ready';
```

   Check that the size differs from the last download. If it is the same, the new picture wasn't ready and you saved the old one. Chrome may ask to allow several downloads; the user has to allow that.
5. **Move the files** from Downloads into your work folder and keep the originals. Take only the files you made.
6. **Look at them together:** `node view.mjs sheet.jpg 3 700 a.png b.png c.png`, then open the sheet. Check for text, odd objects, wrong perspective and cut edges.
7. **Close your ChatGPT tabs** when the pictures are done.

Sizes that come back: about 1672×941 for 16:9, 1536×1024 for 3:2, 1254×1254 for square. For a close-up, ask for fewer things per picture so each one is larger.

If the script can't read the picture (some tools block it), use the site's own download button.

If the tool refuses, change the wording once. If it hits a limit, offer to wait or to continue in another tool from the table. Don't work around it.

## Writing the prompt

Say these in order: kind of photo and shape, the subject, exact camera position, materials and objects by name, light, what stays empty for the words, what must not be there.

**A room for the depth walk**
> Create a photorealistic cinematic 16:9 landscape image, highest resolution. Interior of [PLACE], perfectly symmetrical one-point perspective, camera at eye height in the centre aisle looking straight ahead. At the exact centre of the image, at the far end, there is [A CLOSED DOOR WITH A GLOWING GLASS PANE]. [FIVE TO EIGHT REAL MATERIALS AND OBJECTS]. [LIGHT]. Nobody in the scene. No text, no signs, no logos, no watermark. Sharp from front to back, film-still quality.

**Windows you want to fill later:** add
> Every window pane is completely flat, uniform pure chroma green #00FF00, no reflections, no scenery, because I will composite moving scenery there. No green spill on the interior.

**The next room, in the same chat**
> Same [PLACE], same style, same light, same lens. Now we have stepped through the door and stand inside [NEXT ROOM]. [THEN THE FULL DESCRIPTION AGAIN]

**A sheet of cut-outs**
> Create an image with a fully transparent background (PNG with alpha), landscape 3:2, highest resolution. A sheet of six separate, isolated, photorealistic [THINGS] in a clean 3 by 2 grid with generous empty space between them, nothing touching. [WHAT IS IN EACH ROW]. Light from the upper left, crisp clean edges. No shadows on the ground, no background, no text, no watermark.

**Dishes or products from above:** add
> photographed exactly from directly above, a flat lay, every plate a perfect circle and the same size.

**A macro surface**
> Create a photorealistic extreme macro photograph of [SURFACE], square 1:1, highest resolution, facing the camera exactly straight on and filling the frame to all four edges. Real three dimensional relief with crisp raking light from the upper left. No reflections, no text, no watermark.

**People, safely**
> [A GROWN PERSON] from directly behind, only the back of the head, hair and shoulders, no face visible.

**No clear background? Ask for a flat one**
> …on a completely flat, pure magenta #FF00FF background, even light, no shadows, no reflections of the background colour.

Use green instead when the object is pink, red or purple. Then cut it out by adding the colour to `cells.mjs`.

**The hero picture.** Before you spend an hour on the film, ask for three different ideas of the main picture, look at them side by side, and pick. It should make somebody stop even with no words on it.

**Style line.** Write one sentence for light, lens, materials and palette, and repeat it word for word in every prompt of the site. When the tool accepts pictures, attach the best one so far as the reference.

What made the difference: naming real materials ("travertine", "pleated cream shades") instead of moods, saying "sharp from front to back" (blur ruins depth maps), using the same chat for one site, and saying exactly where the empty space goes.

## Getting them ready for the web

Copy `scripts/` to a work folder outside the project and run `npm install` there once.

| Need | Command |
|---|---|
| Room with depth | `node plate.mjs public/films/site 0.47 0 room.png room`. Second number is the height of the horizon, third is 1 to cut out green windows. Prints the `scale` for the code. |
| Cut-out sheet | `node cells.mjs flowers.png flowers.webp 3 2 512`: columns, rows, size of each cell. With a flat background: `node cells.mjs in.png out.webp 3 2 512 24 ff00ff` |
| Plain picture | Save as WebP at quality 80 to 88, about 1600 px wide |
| First frame as poster | `node poster.mjs http://localhost:3000/site poster.webp` |

Aim for less than 4 MB of pictures per site, and tell the user which pictures were generated.

Check every picture before you use it: extra fingers, melted or doubled objects, garbled letters, wrong perspective. One bad picture ruins the film around it.
