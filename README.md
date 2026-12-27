<p align="center">
  <a href="https://quarry-ui.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-light.png">
      <img alt="Quarry UI" src=".github/assets/logo-dark.png" width="320">
    </picture>
  </a>
</p>

<p align="center">
  <b>Moving parts for React websites.</b><br>
  A jacket that unzips into your hero. A menu that unfolds like a road map. A footer with real water in it.<br>
  Copy one into your project with one command, and the file is yours.
</p>

<p align="center">
  <a href="https://quarry-ui.vercel.app"><img alt="See it live" src="https://img.shields.io/badge/see_it_live-quarry--ui.vercel.app-111111?style=flat-square"></a>
  <a href="https://github.com/PRODHOSH/quarry-ui/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/PRODHOSH/quarry-ui?style=flat-square&color=111111"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-111111?style=flat-square"></a>
  <a href="https://quarry-ui.vercel.app/docs/installation"><img alt="Works with shadcn" src="https://img.shields.io/badge/works_with-shadcn-111111?style=flat-square"></a>
  <a href="CONTRIBUTING.md"><img alt="Pull requests welcome" src="https://img.shields.io/badge/pull_requests-welcome-111111?style=flat-square"></a>
</p>

<p align="center">
  <a href="https://quarry-ui.vercel.app/components"><img alt="Nine components from the library being used" src=".github/assets/reel.webp" width="100%"></a>
</p>

<p align="center">
  <a href="#try-one">Try one</a> ·
  <a href="#what-is-inside">What is inside</a> ·
  <a href="#templates">Templates</a> ·
  <a href="#use-it-with-an-ai-tool">AI tools</a> ·
  <a href="#run-the-site-yourself">Run it</a> ·
  <a href="#contributing">Contributing</a>
</p>

## Try one

You need a React project with Tailwind CSS 4 and [shadcn/ui](https://ui.shadcn.com). If shadcn is new to the project, run `npx shadcn@latest init` once first.

```bash
npx shadcn@latest add https://quarry-ui.vercel.app/r/pull-cord.json
```

That puts one file in your components folder. Wrap it around anything:

```tsx
import { PullCord } from "@/components/pull-cord";

export default function Page() {
  return (
    <PullCord>
      <main className="min-h-dvh">Tug the cord and the lights come on.</main>
    </PullCord>
  );
}
```

There is no package to keep up to date. If you want the lamp to be green, open the file and make it green.

## What is inside

| | | |
|---|---:|---|
| [**Components**](https://quarry-ui.vercel.app/components) | 43 | [Heroes](https://quarry-ui.vercel.app/components/heroes), [type](https://quarry-ui.vercel.app/components/type), [navigation](https://quarry-ui.vercel.app/components/navigation), [cards](https://quarry-ui.vercel.app/components/cards), [footers](https://quarry-ui.vercel.app/components/footers), [404 pages](https://quarry-ui.vercel.app/components/not-found) and more |
| [**Templates**](https://quarry-ui.vercel.app/templates) | 11 | Seven websites that play a 3D film as you scroll, and four working apps |
| [**Backgrounds**](https://quarry-ui.vercel.app/backgrounds) | 35 | Liquid chrome, a marble coast, a rainy window you can wipe, clouds pouring over a ridge |
| [**Loaders**](https://quarry-ui.vercel.app/loaders) | 18 | Small things to watch while something loads |
| [**Design systems**](https://quarry-ui.vercel.app/design) | 78 | How well known brands use colour, type and space, written so an AI tool can follow it |

<p align="center">
  <a href="https://quarry-ui.vercel.app"><img alt="The Quarry UI home page" src=".github/assets/home.jpg" width="49%"></a>
  <a href="https://quarry-ui.vercel.app/components"><img alt="The components page" src=".github/assets/components.jpg" width="49%"></a>
</p>

We used to have a lot more. In December 2026 we removed 91 components that you could find anywhere, and spent the time on ones you can't. Everything here has to earn its place now.

### Every component

- **Works without the show.** No WebGL, no problem: the text and links are real, and they are there before any canvas is.
- **Rests when nobody is looking.** Off screen it stops drawing. For people who ask for less motion, it holds still.
- **Can be used without a mouse.** Buttons are buttons, dialogs trap focus and the zip has arrow keys.
- **Is one file you can read.** No hidden helpers, no wrapper package.

## Templates

<p align="center">
  <a href="https://quarry-ui.vercel.app/templates"><img alt="Seven scroll website templates: Corvelle, Tizzone, Mintwell, Ondée, Aperta, Field Day and Tickle" src=".github/assets/scroll-sites.jpg" width="100%"></a>
</p>

A night train, a pizzeria, a dentist, a salon, an eye clinic, a florist and a soda brand. Each is a full landing page with a menu, prices and a form, and each opens with a 3D film you play by scrolling. The four apps are an AI chat, a file manager, a learning platform and Abyss, an underwater chat.

```bash
npx shadcn@latest add https://quarry-ui.vercel.app/r/tickle.json
```

## Use it with an AI tool

Open anything on the site, press **Copy prompt** and paste it into Claude Code, Cursor, v0 or whatever you use. The whole library is also listed for machines at [`/llms.txt`](https://quarry-ui.vercel.app/llms.txt).

If you want a scroll website that isn't one of ours, this skill teaches your agent how we make them. It asks a few questions, finds an idea that fits the business, makes the pictures and builds the film.

```bash
npx skills add PRODHOSH/quarry-ui --skill 3d-scroll-websites
```

## Run the site yourself

```bash
git clone https://github.com/PRODHOSH/quarry-ui.git
cd quarry-ui
npm install
npm run dev
```

Open [localhost:3000](http://localhost:3000). It runs without any setup. Sign in and saved items need a free [Supabase](https://supabase.com) project: copy `.env.example` to `.env.local`, fill in the two keys and run the files in `supabase/migrations` in order.

<details>
<summary><b>How the site stays fast</b></summary>

<br>

- **Every page is built ahead of time.** Nothing is rendered when you visit, so pages come straight from the edge.
- **Cards play films.** Running forty WebGL scenes in one grid would melt a laptop. Each card shows a still, then a short recording while it is on screen, and drops it again when you scroll past.
- **Files never go stale.** Stills and films have a fingerprint in their address (`npm run media`), so browsers keep them for a year and still get a new one the moment it changes.
- **Pages load when you reach for them.** Item pages carry their full source, so a card fetches its page when you point at it, not when it scrolls by.
- **One demo, one chunk.** A page only downloads the code of the thing it shows.

</details>

<details>
<summary><b>Where things are</b></summary>

<br>

| Folder | What it holds |
|---|---|
| `registry/quarry` | The components. This is what gets installed |
| `registry/demos` | The previews on the site, one file each |
| `registry.json` | The list of everything, with descriptions and usage |
| `lib/kinds.ts` | Which kind each item belongs to, and the order of the sidebar |
| `app` | The site, and the running templates under `app/preview` |
| `public/thumbs`, `public/clips` | The stills and films on the cards |

</details>

## Contributing

Found a bug, have an idea, or made something you are proud of? Come in.

1. **Say hello first** for anything bigger than a small fix. [Open an issue](https://github.com/PRODHOSH/quarry-ui/issues/new/choose) so nobody spends a weekend on the wrong thing.
2. **Fork and branch.** `npm install`, then `npm run dev`.
3. **Build it.** One file in `registry/quarry`, one preview in `registry/demos`, one entry in `registry.json`, one line in `lib/kinds.ts`.
4. **Check it.** `npm run typecheck`, `npm run lint` and `npm run build`. Then try it on a phone, with only the keyboard, and with reduced motion turned on.
5. **Open the pull request** with a short recording. It is the fastest way to a review.

The one question we ask of a new component: would someone send it to a friend? The full guide is in [CONTRIBUTING.md](CONTRIBUTING.md). Security problems go through [SECURITY.md](SECURITY.md), not a public issue.

### The people behind it

<table>
  <tr>
    <td align="center" width="160">
      <a href="https://github.com/PRODHOSH"><img src="https://github.com/PRODHOSH.png?size=120" width="72" alt="PRODHOSH"></a><br>
      <a href="https://github.com/PRODHOSH"><b>PRODHOSH</b></a><br>
      <sub>Creator and maintainer</sub>
    </td>
    <td align="center" width="160">
      <a href="https://claude.com/claude-code"><img src="https://avatars.githubusercontent.com/u/81847?s=120&v=4" width="72" alt="Claude"></a><br>
      <a href="https://claude.com/claude-code"><b>Claude</b></a><br>
      <sub>Pair programmer</sub>
    </td>
    <td align="center" width="160">
      <a href="https://github.com/apps/vercel"><img src="https://avatars.githubusercontent.com/in/8329?s=120&v=4" width="72" alt="Vercel"></a><br>
      <a href="https://github.com/apps/vercel"><b>vercel[bot]</b></a><br>
      <sub>Web analytics setup</sub>
    </td>
    <td align="center" width="160">
      <a href="https://github.com/sanjayontech"><img src="https://github.com/sanjayontech.png?size=120" width="72" alt="sanjayontech"></a><br>
      <a href="https://github.com/sanjayontech"><b>sanjayontech</b></a><br>
      <sub>Hero Card Flight</sub>
    </td>
  </tr>
</table>

## License

[MIT](LICENSE). Use it at work, use it for clients, change anything, no credit needed. Fonts, briefs and packages that belong to other people are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

<p align="center">
  <br>
  If something here made you smile, a star helps other people find it.
</p>
