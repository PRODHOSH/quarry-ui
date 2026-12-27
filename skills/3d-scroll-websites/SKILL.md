---
name: 3d-scroll-websites
description: 'Design and build cinematic 3D scroll websites with real WebGL (three.js, GSAP, GLSL shaders) where scrolling plays a film: walk through rooms, fly through a scene, or watch a product spin, explode apart or transform. Asks a few quick questions, makes pictures with ChatGPT, Gemini or another image tool through Claude in Chrome, turns photos into 3D with depth maps, picks fitting fonts and ships a complete responsive site. Use whenever someone wants a 3D website or landing page, scroll animation, scrollytelling, scroll-driven hero, walk-in or fly-through site, exploded view, parallax, kinetic type, particles, React Three Fiber or ScrollTrigger work, or an immersive, interactive, cinematic, Awwwards-level, Apple-style, premium or "wow" website for any brand, shop, restaurant, clinic, salon, hotel, product or portfolio, even if they never say 3D or WebGL. Also use to add a 3D hero to an existing site, or to fix one that is slow, janky or looks AI-made.'
license: MIT
compatibility: The bundled engine is for React with Next.js and Tailwind. Scripts need Node.js and Google Chrome. Image steps can use a browser tool such as Claude in Chrome.
metadata:
  author: PRODHOSH
  source: https://github.com/PRODHOSH/quarry-ui
---

# 3D scroll websites

The visitor scrolls, and a film plays. It is drawn live in WebGL, so it stays sharp, reacts to the pointer and runs backwards when they scroll up. Below the film is a real website with prices, booking and contact.

## How to use this skill

These are starting points that worked on real projects, not limits. The order of priority is: what the user asked for, then the brand and code that already exist, then your own judgement about this project, then this skill. Techniques, fonts, tools, libraries and numbers here are examples. If something else fits better, use it.

Scale the work to the request. A small hero section doesn't need every step. "Make it amazing" does.

Work as four people at once:

- **Director.** One clear idea that fits this business. Camera moves have a reason.
- **Designer.** Type, colour and spacing with their own character.
- **Graphics engineer.** Believable depth, light and materials that still run smoothly on a phone.
- **Problem solver.** When something looks wrong, look at the frame, find the cause and fix that, instead of hiding it under effects.

A useful bar: would people who build these sites for a living be impressed, and would the business pay for it?

## What is in this folder

Read a file when you reach that part of the work.

| Path | Use it for |
|---|---|
| `references/ideas.md` | Seven 3D techniques that shipped, and how to choose or invent one |
| `references/moves.md` | Story shapes, camera moves and vocabulary: exploded view, dolly zoom, match cut, god rays |
| `references/images.md` | Making pictures with ChatGPT, Gemini or other tools: steps, prompts, downloads |
| `references/engine.md` | How the bundled film engine works, recipes and known bugs |
| `references/fonts.md` | How to choose fonts, with candidates by character |
| `references/design.md` | Colour, words, icons, layout, phones and the page below the film |
| `references/polish.md` | The second pass: comparing with real photos, frame checks, fresh critics |
| `assets/next/` | The film engine and a small working site, for Next.js with Tailwind |
| `scripts/` | Contact sheets, font sheets, depth maps, cut-outs, screenshots, posters and a site check |

## Steps

### 1. Ask what is missing
Look at the request, the project and earlier messages first. Then ask only what you still need, ideally in one short round, with choices the user can tap and your suggestion first. Usually that is:

1. **What is it for?** The business, its name, and what a visitor should do at the end. Is it real, or a demo with a made-up name?
2. **How do we get pictures?** ChatGPT, Gemini, another tool they have, their own photos, or none, with everything built in code. This shapes the whole look, so it is worth settling early.
3. **What should it feel like?** Two or three directions made for this business, each with its film idea in one sentence. They can also send a site, poster or photo they love.
4. **Where does it go?** Only if you can't tell.

If they are away or said to just build it, choose for them, say what you chose in one line and go on.

For a real business, leave placeholders in [square brackets] for facts you don't have, such as prices, addresses and reviews, and list them at the end. For a demo, a quick search avoids naming it after a real company in the same trade. Treat reference sites as inspiration for technique and mood, and make the layout, words and pictures your own.

### 2. Find the idea
Read `references/ideas.md` and `references/moves.md`. Look for something that comes from the product itself, then write the film as about 4 to 6 moments, one line each: what the camera sees, what changes, what the words say. Show that plan and carry on unless they object.

If you are making several sites, give each its own technique, palette and font, so they don't feel like one site with new pictures.

### 3. Study the real thing, then make pictures
Before writing code, look at photos of the real subject: its light, colours, sizes and how it moves. Note about eight details that make it look real. You will compare against them later.

Stills are cheap and movement is expensive, so get the look right in stills. `references/images.md` has the loop. Check the pictures side by side and redo the weak ones. Hair, cans, liquid, light and type are often better made in code.

### 4. Build the film
Read `references/engine.md`. For Next.js, copying `assets/next/` gives you a running start. Its example is a hair salon that shows how the parts fit together, so swap its film, words, fonts and colours for your own. In another stack (Vite, Astro, plain HTML, React Three Fiber), keep the ideas and port the parts you need, or use what the project already has.

An order that works well:

1. **Rough version, start to finish.** Plain shapes, the camera path, the timing and the words, all scrollable. If it is dull in grey, light won't save it.
2. **Light.** One main direction, and something for shiny things to reflect.
3. **Materials.** Build in the details you noted in step 3.
4. **Life.** Small things that move on their own: steam, dust in the light, a curtain, a lamp behind a window. Choose what fits the place.

Spend the most time on the one object everybody will remember.

### 5. Build the page
Read `references/fonts.md` and `references/design.md`. Then the words over the film, the menu bar, the sections a visitor needs, a form that is honest about what it does, and a footer. One interactive piece that belongs to the business, such as a mix-your-own case, helps people remember it.

### 6. Be hard on it
When it feels finished, treat it as draft one. Take screenshots at each moment on desktop and phone, look at them yourself, and follow `references/polish.md`. This is where most of the quality comes from, so leave time for it, and do it before the final high quality exports.

### 7. Check
Try to break it: scroll fast and backwards, resize, open the menu in the middle of the film, use only the keyboard, turn on reduced motion. `scripts/check.mjs` covers much of this on a built site. Then run the project's own type check, lint and build.

### 8. Hand over
Show it running. Say how to start it, what you made up, what needs their real details, what still looks weakest, and what you couldn't test. Leave committing and publishing to the user unless they asked for it.

## What tends to save time

- **One number drives everything.** Scroll becomes `p` from 0 to 1. Camera, light and words all read it, so scrolling up reverses the film for free.
- **Hold still while people read.** Flat parts in the camera path where a line is on screen, movement in between.
- **Let the first picture and headline load without 3D.** Put them in the HTML and load three.js afterwards, so the page is fast and still works without WebGL.
- **Image sequences or live 3D scrub better than a `<video>`** whose `currentTime` follows the scroll, which often stutters.
- **Close-up human faces are the hardest thing to get right.** Hands, hair, backs and distance are safer.
- **Draw names and labels in code.** Text inside generated pictures is often garbled and can't be edited.
- **Use the user's own headline word for word** when they give one.
- **Fast previews while working, one sharp final version at the end.** Check that one as well.
