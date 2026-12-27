# Contributing

Thank you for being here. This guide gets you from a fork to a merged pull request, and it is short on purpose.

You don't have to be an expert. If you get stuck, open a draft and ask. We would rather help you finish than never see it.

## Pick something

| You want to | Start here |
|---|---|
| Report something broken | [Tell us what you saw](https://github.com/PRODHOSH/quarry-ui/issues/new?template=bug_report.yml) |
| Suggest a piece | [Describe it like you would to a friend](https://github.com/PRODHOSH/quarry-ui/issues/new?template=component_request.yml) |
| Fix a typo, a bug or some clumsy wording | Just open a pull request |
| Build a new piece | Open an issue first, so nobody spends a weekend on the wrong thing |
| Ask a question | [Ask it](https://github.com/PRODHOSH/quarry-ui/issues/new?template=question.yml) |

## Set up

You need Node.js 22 or newer. Fork the repository, then:

```bash
git clone https://github.com/<you>/quarry-ui.git
cd quarry-ui
npm install
npm run dev
```

The site opens at [localhost:3000](http://localhost:3000). There are no keys to set up.

## Build a new piece

Say you are making a paper lantern.

1. **Write it** in `registry/quarry/paper-lantern.tsx`, with a named export: `PaperLantern`.
2. **Show it** in `registry/demos/paper-lantern.tsx`, with a default export. A headline or a scene around it belongs here, not in the piece itself. Then run `npm run demos`.
3. **List it** in `registry.json`. Copy the entry of a neighbour and change the words. `meta.stage` is `center` for small things and `fill` for full width ones.
4. **Place it** in `lib/kinds.ts`, which puts it in the sidebar and the search.
5. **Give it a picture** at `public/thumbs/paper-lantern.webp`, 900 by 563. If you can, add a short silent film of someone using it at `public/clips/paper-lantern.mp4`, 800 by 500. Then run `npm run media`. Can't record one? Say so and we will.
6. **Make the install file** with `npm run registry:build`, and commit `public/r`.
7. **Look at it** at `/components/paper-lantern`.

Want people to change its colours and sizes on the page? Add a line for it in `registry/playgrounds.ts`.

Forgot a step? `npm run check` names it and tells you how to fix it.

The build makes the title, description, share picture, sitemap entry and Markdown copy of your page by itself. If you add a new kind or a new page, describe it in `lib/pages.ts`, then run `npm run build` and `npm run check:seo`. Commit `lib/lastmod.json` when it changes.

## What makes it good

One question matters most: **would someone send this to a friend?** We once removed 91 components because the answer was no.

**The idea**
- It is about something: a lamp, a letter, a coat. A glow or a gradient on its own is not an idea.
- It has a job on a real website, like a menu, a price list or an empty page.
- It behaves like the real thing. It has weight, and you can grab it, let go and change your mind halfway.

**The code**
- One file. From the project it may import only `@/lib/utils`. Packages are fine when it truly needs them.
- It takes a `className` and merges it with `cn()`.
- Colours are theme tokens or props, so nobody has to edit the file to use it.
- It makes no network calls. Data comes in as props.

**The person using it**
- The words are real text, there before any canvas loads.
- Everything the pointer can do, the keyboard can do. Focus is easy to see.
- It holds still when `prefers-reduced-motion` is on, and stops drawing when it is off screen.
- It works at 320 pixels wide.

**What belongs to others**
- Use pictures and fonts you made, generated or may share. Credit goes in `THIRD_PARTY_NOTICES.md`. No real logos and no one else's photos.

## Before you send it

```bash
npm run check
npm run typecheck
npm run lint
```

Then try it at phone width, with only the keyboard, and with reduced motion on. No tool can do that part for you.

## What happens next

1. **A first look, in a minute or so.** A small bot reads your description and file list. If something is missing, it leaves one comment that says what, and updates it as you go.
2. **The checks.** GitHub runs the three commands above, builds the whole site and opens every page. If one fails, open it: the summary says what to fix.
3. **A person.** We usually reply within a few days. Comments are about the work, never about you.
4. **It goes live.** The site updates itself after every merge to `main`.

First time contributing on GitHub? The checks wait until we press a button. That is normal and not something you did.

## Small things that help a lot

- One change per pull request.
- A ten second recording says more than ten sentences.
- Plain commit messages: `add paper lantern`, `fix cord on touch screens`.
- Two spaces, double quotes, semicolons. Comments say why, not what.

By contributing you agree to share your work under the [MIT License](LICENSE), and to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
