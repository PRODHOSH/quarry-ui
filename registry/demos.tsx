"use client";

/**
 * Site only. Maps each registry item to the live demo shown on its page and in the gallery.
 * Items that need a surrounding scene (a scroll area, a fake page) get a small wrapper here;
 * the component files in ./quarry stay clean and portable.
 */
import { useEffect, useRef, useState, type ComponentProps, type ComponentType } from "react";
import dynamic from "next/dynamic";
import { AuthModal } from "./quarry/auth-modal";
import { DotPrint } from "./quarry/dot-print";
import { FloatingSocials } from "./quarry/floating-socials";
import { GithubHeatmap } from "./quarry/github-heatmap";
import { DotRipple } from "./quarry/dot-ripple";
import { AsciiAquarium } from "./quarry/ascii-aquarium";
import { AsciiLagoon } from "./quarry/ascii-lagoon";
import { OverlayMenu } from "./quarry/overlay-menu";
import { LanternFooter } from "./quarry/lantern-footer";
import { LighthouseFooter } from "./quarry/lighthouse-footer";
import { WhaleFooter } from "./quarry/whale-footer";
import { MapleFooter } from "./quarry/maple-footer";
import { CloudFooter } from "./quarry/cloud-footer";
import { HarvestFooter } from "./quarry/harvest-footer";
import { AlpineFooter } from "./quarry/alpine-footer";
import { PhysicsFooter } from "./quarry/physics-footer";
import { ContourShader } from "./quarry/contour-shader";
import { FanHero } from "./quarry/fan-hero";
import { SceneHandover } from "./quarry/scene-handover";
import { CardPile } from "./quarry/card-pile";
import { ServiceShowcase } from "./quarry/service-showcase";
import { LineScrub } from "./quarry/line-scrub";
import { BraceTitle } from "./quarry/brace-title";
import { VelocityMarquee } from "./quarry/velocity-marquee";
import { DragCarousel } from "./quarry/drag-carousel";
import { QuoteEstimator } from "./quarry/quote-estimator";
import { GridLines } from "./quarry/grid-lines";
import { StairStats } from "./quarry/stair-stats";
import { MosaicHero } from "./quarry/mosaic-hero";
import { CloudRise } from "./quarry/cloud-rise";
import { ApiKeyCopy, CalendarBooking, CommandSpot, SettingsToggles, UsageMeter } from "./quarry/spot-illustrations";
import { GlowTrail } from "./quarry/glow-trail";
import { cn } from "@/lib/utils";
import { Starfield } from "./quarry/starfield";
import { MoltenGlass } from "./quarry/molten-glass";
import { BlackGloss } from "./quarry/black-gloss";
import { ChalkCoast } from "./quarry/chalk-coast";
import { BlossomLake } from "./quarry/blossom-lake";
import { FireflyValley } from "./quarry/firefly-valley";
import { LiquidChrome } from "./quarry/liquid-chrome";
import { LightBeams } from "./quarry/light-beams";
import { MarbleCoast } from "./quarry/marble-coast";
import { SteelRibbon } from "./quarry/steel-ribbon";
import { AlpineChapel } from "./quarry/alpine-chapel";
import { PetalLight } from "./quarry/petal-light";
import { SoftFolds } from "./quarry/soft-folds";
import { DarkBouquet } from "./quarry/dark-bouquet";
import { LightColumn } from "./quarry/light-column";
import { VelvetGlow } from "./quarry/velvet-glow";
import { PalmShadow } from "./quarry/palm-shadow";
import { GlassSash } from "./quarry/glass-sash";
import { Eruption } from "./quarry/eruption";
import { CloudFalls } from "./quarry/cloud-falls";
import { ChromeSilk } from "./quarry/chrome-silk";
import { TallGrass } from "./quarry/tall-grass";
import { FoggedWindow } from "./quarry/fogged-window";
import { RingCaustic } from "./quarry/ring-caustic";
import { EngravedPostcard } from "./quarry/engraved-postcard";
import { Murmuration } from "./quarry/murmuration";
import { VelvetCurtain } from "./quarry/velvet-curtain";
import { SandTable } from "./quarry/sand-table";
import { FarStorm } from "./quarry/far-storm";
import { SquareGrid } from "./quarry/square-grid";
import { ToastStack, useToastStack } from "./quarry/toast-stack";
import { ScrollTextReveal } from "./quarry/scroll-text-reveal";
import { ScrollRevealPill } from "./quarry/scroll-reveal-pill";
import { CommandMenu } from "./quarry/command-menu";
import { CookieBanner } from "./quarry/cookie-banner";
import { MorphingNavbar } from "./quarry/morphing-navbar";
import { RewardsList } from "./quarry/rewards-list";
import { ScrollStatement } from "./quarry/scroll-statement";
import { ServicePath } from "./quarry/service-path";
import { StickyStack } from "./quarry/sticky-stack";
import { ParallaxGallery } from "./quarry/parallax-gallery";
import { CartDrawer } from "./quarry/cart-drawer";
import { PagePreloader } from "./quarry/page-preloader";
import { FloatingChat } from "./quarry/floating-chat";

import { HeroCardFlight } from "./quarry/hero-card-flight";
import { CardBlurReveal } from "./quarry/card-blur-reveal";
import { OrbitCardStack } from "./quarry/orbit-card-stack";
import { HeroSplit } from "./quarry/hero-split";
import { HeroCentered } from "./quarry/hero-centered";
import { FeatureRows } from "./quarry/feature-rows";
import { CtaBanner } from "./quarry/cta-banner";


function FloatingSocialsDemo() {
  return (
    <div className="relative h-[34rem] w-full">
      <div className="grid h-full place-items-center px-6 text-center text-sm text-muted-foreground">
        The bar stays pinned to the edge of the screen while the page scrolls.
      </div>
      <FloatingSocials position="absolute" />
    </div>
  );
}

function GithubHeatmapDemo() {
  return (
    <div className="w-full px-6">
      <GithubHeatmap className="mx-auto max-w-3xl" username="torvalds" />
    </div>
  );
}

function ScrollRevealPillDemo() {
  const scroller = useRef<HTMLDivElement>(null);
  return (
    <div className="relative h-[34rem] w-full">
      <div ref={scroller} className="h-full overflow-y-auto scrollbar-none">
        <div className="flex h-[64rem] justify-center px-6 pt-24 text-sm text-muted-foreground">
          Scroll down to reveal the pill
        </div>
      </div>
      <ScrollRevealPill scrollContainer={scroller} position="absolute" />
    </div>
  );
}

function AuthModalDemo() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const show = (next: "login" | "signup") => {
    setMode(next);
    setOpen(true);
  };
  return (
    <div className="relative h-[34rem] w-full overflow-hidden">
      <nav className="flex items-center justify-between border-b px-6 py-4">
        <span className="font-semibold tracking-tight text-foreground">Acme</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => show("login")}
            className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Log in
          </button>
          <button
            onClick={() => show("signup")}
            className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Sign up
          </button>
        </div>
      </nav>
      <div className="mx-auto mt-24 max-w-md px-6 text-center">
        <h3 className="text-3xl font-semibold tracking-tight text-foreground">
          Build faster with less friction
        </h3>
        <p className="mt-3 text-muted-foreground">
          Choose Log in or Sign up above to open the dialog.
        </p>
      </div>
      <AuthModal
        open={open}
        onOpenChange={setOpen}
        defaultMode={mode}
        position="absolute"
      />
    </div>
  );
}


/** The heading column is sticky, so give it a scroll area to stick inside. */
function RewardsListDemo() {
  return (
    <div className="h-[34rem] w-full overflow-y-auto scrollbar-none">
      <RewardsList stickyTop={64} />
    </div>
  );
}

/** Site only: the illustrations are CC0 doodles from Open Doodles, shown through the `illustration` slot. */
const Doodle = ({ name }: { name: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={`/doodles/${name}.svg`} alt="" draggable={false} />
);
const HeroSplitDemo = () => <HeroSplit illustration={<Doodle name="float" />} />;
const HeroCenteredDemo = () => <HeroCentered illustration={<Doodle name="dancing" />} />;
const FeatureRowsDemo = () => (
  <FeatureRows
    rows={[
      { eyebrow: "Plan", title: "Everything starts as a plain sentence", text: "Write what you want to happen. The rest of the team can read it, question it and build on it.", points: ["Docs and tasks in one place", "Comments that stay attached", "Nothing lost in chat"], link: "See planning", illustration: <Doodle name="chilling" /> },
      { eyebrow: "Ship", title: "Release without the ceremony", text: "Small changes go out on their own. Bigger ones get a checklist, and the checklist runs itself.", points: ["One click previews", "Safe rollbacks", "Release notes written for you"], link: "See releases", illustration: <Doodle name="unboxing" /> },
      { eyebrow: "Learn", title: "Know what actually worked", text: "Simple numbers after every launch, so the next decision starts from evidence instead of opinion.", points: ["Weekly summary by email", "Compare any two releases", "Share a link, not a deck"], link: "See insights", illustration: <Doodle name="strolling" /> },
    ]}
  />
);
const CtaBannerDemo = () => <CtaBanner illustration={<Doodle name="coffee" />} />;

/** Site only: demos that need a surrounding scene. */
function CartDrawerDemo() {
  const [open, setOpen] = useState(true);
  return (
    <div className="relative h-[34rem] w-full overflow-hidden">
      <div className="grid h-full place-items-center"><button type="button" onClick={() => setOpen(true)} className="rounded-full border bg-card px-5 py-2.5 text-sm font-medium">Open cart</button></div>
      <CartDrawer open={open} onOpenChange={setOpen} contained />
    </div>
  );
}
function PagePreloaderDemo() {
  const [show, setShow] = useState(false);
  return (
    <div className="relative h-[34rem] w-full overflow-hidden">
      <div className="grid h-full place-items-center text-center"><div><p className="text-3xl font-semibold tracking-tight">Welcome back</p><button type="button" onClick={() => setShow(true)} className="mt-5 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground">Play the intro</button></div></div>
      <PagePreloader show={show} onDone={() => setShow(false)} contained />
    </div>
  );
}
function FloatingChatDemo() {
  return (
    <div className="relative h-[34rem] w-full overflow-hidden"><div className="grid h-full place-items-center px-6 text-center text-sm text-muted-foreground">The button stays in the corner of the page.</div><FloatingChat contained /></div>
  );
}
function ParallaxGalleryDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} className="h-[34rem] w-full overflow-y-auto scrollbar-none">
      <div className="grid h-48 place-items-center text-sm text-muted-foreground">Scroll down</div>
      <ParallaxGallery container={box} height="34rem" />
      <div className="h-48" />
    </div>
  );
}
function HeroCardFlightDemo(props: { cardWidth?: number }) {
  return (
    <div className="h-[34rem] w-full overflow-y-auto scrollbar-none">
      <HeroCardFlight {...props} />
    </div>
  );
}

function StickyStackDemo() {
  return <div className="h-[34rem] w-full overflow-y-auto scrollbar-none"><StickyStack /></div>;
}

/** Scroll driven demos need a scroll area of their own, set part way so the still shows the effect. */
function useScrolled(frac: number) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const id = setTimeout(() => { el.scrollTop = (el.scrollHeight - el.clientHeight) * frac; }, 250);
    return () => clearTimeout(id);
  }, [frac]);
  return box;
}
function ScrollStatementDemo() {
  const box = useScrolled(0.66);
  return <div ref={box} className="h-[34rem] w-full overflow-y-auto scrollbar-none"><ScrollStatement container={box} stage="34rem" track={3.5} /></div>;
}
function ServicePathDemo() {
  const box = useScrolled(0.4);
  return <div ref={box} className="h-[34rem] w-full overflow-y-auto scrollbar-none"><ServicePath container={box} /></div>;
}

function CommandMenuDemo() {
  const [open, setOpen] = useState(true);
  return (
    <div className="relative grid h-[34rem] w-full place-items-center">
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-3 rounded-lg border bg-card px-4 py-2.5 text-sm text-muted-foreground">
        Search or run a command
        <kbd className="rounded border bg-muted px-1.5 py-0.5 text-[10px]">Ctrl K</kbd>
      </button>
      <CommandMenu open={open} onOpenChange={setOpen} position="absolute" />
    </div>
  );
}

function CookieBannerDemo() {
  return (
    <div className="relative h-[34rem] w-full overflow-hidden">
      <div className="space-y-3 p-10">
        <div className="h-5 w-40 rounded bg-muted" />
        <div className="h-3 w-3/4 rounded bg-muted/70" />
        <div className="h-3 w-2/3 rounded bg-muted/70" />
        <div className="h-3 w-1/2 rounded bg-muted/70" />
      </div>
      <CookieBanner storageKey={null} position="absolute" />
    </div>
  );
}

function MorphingNavbarDemo() {
  const scroller = useRef<HTMLDivElement>(null);
  return (
    <div className="relative h-[34rem] w-full">
      <div ref={scroller} className="h-full overflow-y-auto scrollbar-none">
        <div className="h-[60rem] px-8 pt-28 text-center">
          <h3 className="text-4xl font-semibold tracking-tight">Scroll to see it settle</h3>
          <p className="mt-3 text-sm text-muted-foreground">It starts as a floating pill and becomes a full width bar.</p>
        </div>
      </div>
      <MorphingNavbar scrollContainer={scroller} position="absolute" />
    </div>
  );
}

function ToastStackDemo() {
  const { toasts, push, dismiss } = useToastStack();
  const samples = [
    { title: "Deployment finished", description: "quarry-ui.vercel.app is live", tone: "success" as const },
    { title: "New comment on Hero", description: "Priya left a note", tone: "info" as const },
    { title: "Build is slower than usual", description: "2m 14s, usually 40s", tone: "warning" as const },
  ];
  const n = useRef(0);
  return (
    <div className="relative grid h-[34rem] w-full place-items-center">
      <button type="button" onClick={() => push(samples[n.current++ % samples.length])} className="rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-transform active:scale-[0.97]">
        Show a toast
      </button>
      <ToastStack toasts={toasts} onDismiss={dismiss} position="absolute" />
    </div>
  );
}

function ScrollTextRevealDemo() {
  const scroller = useRef<HTMLDivElement>(null);
  return (
    <div ref={scroller} className="h-[34rem] w-full overflow-y-auto scrollbar-none">
      <div className="grid h-40 place-items-center text-xs uppercase tracking-[0.3em] text-muted-foreground">Scroll</div>
      <div className="py-24"><ScrollTextReveal scrollContainer={scroller} /></div>
      <div className="h-[28rem]" />
    </div>
  );
}

/** Wraps a background so the preview shows a headline over it and passes the live controls through. */
const over = (title: string, hint: string) => (
  <div className="text-center">
    <p className="font-label text-xs uppercase tracking-[0.3em] text-muted-foreground">{hint}</p>
    <h3 className="mt-3 text-balance px-6 text-4xl font-medium tracking-tight sm:text-6xl">{title}</h3>
  </div>
);
const bg = (C: ComponentType<Record<string, unknown>>, title: string, hint: string) =>
  function BackgroundDemo(props: Record<string, unknown>) {
    return <C {...props} className="h-[34rem]">{over(title, hint)}</C>;
  };

/** The picture backgrounds: a headline where the scene is calm, dark on the bright looks and light on the others. */
const PLACE = {
  left: "justify-center",
  right: "items-end justify-end pb-[8%] text-right",
  low: "justify-end pb-[7%]",
  mid: "justify-end pb-[18%]",
  top: "justify-start pt-[9%]",
  card: "justify-end pb-[6%]",
};
const scenic = (C: ComponentType<Record<string, unknown>>, title: string, line: string, dark: string[], place: keyof typeof PLACE, first: string) =>
  function ScenicDemo(props: Record<string, unknown>) {
    const ink = dark.includes((props.look as string) ?? first);
    return (
      <C {...props} className="h-[36rem]">
        <div className={cn("flex h-full min-h-[inherit] flex-col px-[7%]", PLACE[place], ink ? "text-[#17161c]" : "text-white", !ink && (place === "top" || place === "left") && "max-sm:justify-start max-sm:bg-gradient-to-b max-sm:from-black/65 max-sm:to-transparent max-sm:to-60% max-sm:pt-12")}>
          <div className={cn("w-fit", place === "card" && "rounded-3xl bg-white p-7 text-[#17161c] sm:p-9")}>
            <h3 className="max-w-[11ch] text-balance text-4xl font-medium leading-[1.02] tracking-tight sm:text-6xl">{title}</h3>
            <p className="mt-4 max-w-[32ch] text-base sm:text-lg">{line}</p>
          </div>
        </div>
      </C>
    );
  };
/** The site serves its own copy of the paintings and engravings. */
const local = (C: ComponentType<Record<string, unknown>>) =>
  function LocalPainting(props: Record<string, unknown>) {
    return <C {...props} from="/backgrounds/painted/" />;
  };
const living = (C: ComponentType<Record<string, unknown>>) =>
  function LivingPicture(props: Record<string, unknown>) {
    return <C {...props} from="/backgrounds/living/" />;
  };
/** The footers with a scene, using the copy of the pictures this site serves. */
const footer = (C: ComponentType<Record<string, unknown>>) =>
  function FooterDemo(props: Record<string, unknown>) {
    return <C {...props} from="/footers/" />;
  };
const hero = (C: ComponentType<Record<string, unknown>>) =>
  function HeroDemo(props: Record<string, unknown>) {
    return <C {...props} from="/heroes/" />;
  };
const PRINTS = [
  { name: "Octopus", paper: "#f6b6d2", ink: "#34105c" },
  { name: "Nautilus", paper: "#cfe85c", ink: "#0c3a2c" },
  { name: "Seahorse", paper: "#ff7d4f", ink: "#24103a" },
];
/** Three prints on coloured paper. A click pulls the next one. */
function DotPrintDemo(props: Partial<ComponentProps<typeof DotPrint>>) {
  const [at, setAt] = useState(0), { paper, ink } = PRINTS[at];
  return (
    <div className="flex h-[50rem] max-h-[130cqw] min-h-[30rem] w-full flex-col transition-colors duration-500" style={{ backgroundColor: paper, color: ink }}>
      <DotPrint src={PRINTS.map((p) => `/demo/print-${p.name.toLowerCase()}.webp`)} alt={PRINTS[at].name} index={at} fit="contain" cell={8} angle={45} ink={ink} {...props} className="mt-6 w-full flex-1" />
      <div role="group" aria-label="Pick a print" className="flex justify-center gap-2 py-6">
        {PRINTS.map((p, i) => (
          <button key={p.name} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className="cursor-pointer rounded-full border-[1.5px] border-current px-4 py-2 text-sm font-medium outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-current" style={i === at ? { backgroundColor: ink, borderColor: ink, color: paper } : undefined}>
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}
const LocalPostcard = (props: Record<string, unknown>) => <EngravedPostcard {...props} image={`/backgrounds/postcard/${props.place ?? "ghats"}.webp`} />;

/** The Reroot and Sunlights style demos. Scroll driven ones get their own scrolling box. */
function OverlayMenuDemo() {
  return (
    <div className="relative h-[34rem] w-full overflow-hidden bg-[linear-gradient(160deg,#0d3b2c,#06120d)]">
      <OverlayMenu position="absolute" brand="Northwind" actions={[{ label: "Our work", href: "#" }]} />
      <div className="grid h-full place-items-center px-8 text-center text-background">
        <h3 className="max-w-[14ch] text-balance text-5xl font-medium tracking-tight sm:text-6xl">Open the menu in the corner.</h3>
      </div>
    </div>
  );
}

function PhysicsFooterDemo(props: Record<string, unknown>) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [props.pile]);
  return (
    <div ref={box} className="h-[34rem] w-full overflow-y-auto scrollbar-none bg-background">
      <div className="grid h-40 place-items-center text-xs uppercase tracking-[0.3em] text-muted-foreground">Scroll up</div>
      <PhysicsFooter
        {...props}
        tagColors={[
          { bg: "#ffffff", fg: "#04232f" },
          { bg: "#005678", fg: "#ffffff" },
          { bg: "#f16436", fg: "#ffffff" },
          { bg: "transparent", fg: "#ffffff", outline: true },
          { bg: "#0097d9", fg: "#ffffff" },
          { bg: "#fdee0d", fg: "#04232f" },
        ]}
        hover="#fdee0d"
        tileColors={[
          { bg: "#005678", fg: "#ffffff" },
          { bg: "#f16436", fg: "#ffffff" },
          { bg: "#fdee0d", fg: "#04232f" },
          { bg: "#0097d9", fg: "#ffffff" },
        ]}
      />
    </div>
  );
}

function ContourShaderDemo(props: Record<string, unknown>) {
  return (
    <ContourShader line="#c9f26b" glow="#1fa5a0" ground="#06120d" {...props} className="h-[34rem]">
      <div className="text-center">
        <p className="font-label text-xs uppercase tracking-[0.3em] text-primary">Move your cursor</p>
        <h3 className="mt-3 max-w-[14ch] text-balance px-6 text-4xl font-medium tracking-tight sm:text-6xl">Where industry meets restoration.</h3>
      </div>
    </ContourShader>
  );
}

function FanHeroDemo(props: Record<string, unknown>) {
  return <FanHero {...props} className="h-[34rem]" />;
}

function ScrollBox({ children, start = 0 }: { children: (ref: React.RefObject<HTMLDivElement | null>) => React.ReactNode; start?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !start) return;
    const r = requestAnimationFrame(() => (el.scrollTop = (el.scrollHeight - el.clientHeight) * start));
    return () => cancelAnimationFrame(r);
  }, [start]);
  return (
    <div ref={ref} className="relative h-[34rem] w-full overflow-y-auto scrollbar-none bg-background">
      {children(ref)}
    </div>
  );
}

const SceneHandoverDemo = () => <ScrollBox start={0.3}>{(ref) => <SceneHandover scrollContainer={ref} stageHeight="34rem" />}</ScrollBox>;
const CardPileDemo = () => <ScrollBox start={0.9}>{(ref) => <CardPile scrollContainer={ref} stageHeight="34rem" />}</ScrollBox>;
const ServiceShowcaseDemo = () => <ScrollBox start={0.3}>{(ref) => <ServiceShowcase scrollContainer={ref} stageHeight="34rem" />}</ScrollBox>;
const LineScrubDemo = () => <ScrollBox start={0.85}>{(ref) => <LineScrub scrollContainer={ref} stageHeight="34rem" />}</ScrollBox>;

function VelocityMarqueeDemo(props: Record<string, unknown>) {
  return (
    <ScrollBox>
      {(ref) => (
        <>
          <div className="grid h-[13rem] place-items-end pb-8 text-xs uppercase tracking-[0.3em] text-muted-foreground">Scroll to speed it up</div>
          <VelocityMarquee {...props} scrollContainer={ref} />
          <div className="h-[60rem]" />
        </>
      )}
    </ScrollBox>
  );
}

function GridLinesDemo(props: Record<string, unknown>) {
  return (
    <div className="relative grid h-[34rem] w-full place-items-center overflow-hidden bg-background">
      <GridLines {...props} />
      <div className="relative z-10 text-center">
        <p className="font-label text-xs uppercase tracking-[0.3em] text-muted-foreground">Four columns</p>
        <h3 className="mt-3 text-4xl font-medium tracking-tight sm:text-6xl">Quiet structure.</h3>
      </div>
    </div>
  );
}

const QuoteEstimatorDemo = () => (
  <div className="h-[34rem] w-full overflow-y-auto scrollbar-none bg-background">
    <QuoteEstimator />
  </div>
);
const DragCarouselDemo = () => (
  <div className="grid h-[34rem] w-full content-center bg-background">
    <DragCarousel />
  </div>
);
const StairStatsDemo = () => <ScrollBox>{(ref) => <StairStats scrollContainer={ref} />}</ScrollBox>;
const MosaicHeroDemo = () => <MosaicHero className="h-[34rem]" />;
const CloudRiseDemo = () => <ScrollBox start={0.34}>{(ref) => <CloudRise scrollContainer={ref} stageHeight="34rem" />}</ScrollBox>;
const CardBlurRevealDemo = () => <ScrollBox>{(ref) => <CardBlurReveal scrollContainer={ref} stageHeight="34rem" />}</ScrollBox>;
const OrbitCardStackDemo = () => <ScrollBox>{(ref) => <OrbitCardStack scrollContainer={ref} stageHeight="34rem" />}</ScrollBox>;
const SpotDemo = () => (
  <div className="h-[34rem] w-full overflow-y-auto scrollbar-none bg-background">
    <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
      <CalendarBooking />
      <SettingsToggles />
      <ApiKeyCopy />
      <CommandSpot />
      <UsageMeter />
    </div>
  </div>
);
const BraceTitleDemo = (props: Record<string, unknown>) => <BraceTitle speed={28} {...props} />;

export const DEMOS: Record<string, ComponentType> = {
  "feature-bento": dynamic(() => import("./quarry/feature-bento").then((m) => m.FeatureBento)),
  "process-steps": dynamic(() => import("./quarry/process-steps").then((m) => m.ProcessSteps)),
  "scroll-timeline": dynamic(() => import("./quarry/scroll-timeline").then((m) => m.ScrollTimeline)),
  "rewards-list": RewardsListDemo,
  "impact-stats": dynamic(() => import("./quarry/impact-stats").then((m) => m.ImpactStats)),
  "tilted-feature-cards": dynamic(() => import("./quarry/tilted-feature-cards").then((m) => m.TiltedFeatureCards)),
  "workflow-grid": dynamic(() => import("./quarry/workflow-grid").then((m) => m.WorkflowGrid)),
  "horizontal-scroll-cards": dynamic(() => import("./quarry/horizontal-scroll-cards").then((m) => m.HorizontalScrollCards)),
  "testimonial-marquee": dynamic(() => import("./quarry/testimonial-marquee").then((m) => m.TestimonialMarquee)),
  "testimonial-carousel": dynamic(() => import("./quarry/testimonial-carousel").then((m) => m.TestimonialCarousel)),
  "faq-accordion": dynamic(() => import("./quarry/faq-accordion").then((m) => m.FaqAccordion)),
  "integration-snippet": dynamic(() => import("./quarry/integration-snippet").then((m) => m.IntegrationSnippet)),
  "call-to-action": dynamic(() => import("./quarry/call-to-action").then((m) => m.CallToAction)),
  "text-marquee": dynamic(() => import("./quarry/text-marquee").then((m) => m.TextMarquee)),
  "leapfrog-loader": dynamic(() => import("./quarry/leapfrog-loader").then((m) => m.LeapfrogLoader)),
  "momentum-loader": dynamic(() => import("./quarry/momentum-loader").then((m) => m.MomentumLoader)),
  "newtons-cradle": dynamic(() => import("./quarry/newtons-cradle").then((m) => m.NewtonsCradle)),
  "pulse-ring": dynamic(() => import("./quarry/pulse-ring").then((m) => m.PulseRing)),
  "grid-matrix": dynamic(() => import("./quarry/grid-matrix").then((m) => m.GridMatrix)),
  "morphing-shapes": dynamic(() => import("./quarry/morphing-shapes").then((m) => m.MorphingShapes)),
  "shimmer-text": dynamic(() => import("./quarry/shimmer-text").then((m) => m.ShimmerText)),
  "waveform-loader": dynamic(() => import("./quarry/waveform-loader").then((m) => m.WaveformLoader)),
  "cardio-loader": dynamic(() => import("./quarry/cardio-loader").then((m) => m.CardioLoader)),
  "helix-loader": dynamic(() => import("./quarry/helix-loader").then((m) => m.HelixLoader)),
  "metronome-loader": dynamic(() => import("./quarry/metronome-loader").then((m) => m.MetronomeLoader)),
  "typing-indicator": dynamic(() => import("./quarry/typing-indicator").then((m) => m.TypingIndicator)),
  "before-after-slider": dynamic(() => import("./quarry/before-after-slider").then((m) => m.BeforeAfterSlider)),
  "journey-timeline": dynamic(() => import("./quarry/journey-timeline").then((m) => m.JourneyTimeline)),
  "compare-table": dynamic(() => import("./quarry/compare-table").then((m) => m.CompareTable)),
  "command-menu": CommandMenuDemo,
  "cookie-banner": CookieBannerDemo,
  "countdown-timer": dynamic(() => import("./quarry/countdown-timer").then((m) => m.CountdownTimer)),
  "availability-badge": dynamic(() => import("./quarry/availability-badge").then((m) => m.AvailabilityBadge)),
  "drop-zone": dynamic(() => import("./quarry/drop-zone").then((m) => m.DropZone)),
  "morphing-navbar": MorphingNavbarDemo,
  "expand-gallery": dynamic(() => import("./quarry/expand-gallery").then((m) => m.ExpandGallery)),
  "perspective-carousel": dynamic(() => import("./quarry/perspective-carousel").then((m) => m.PerspectiveCarousel)),
  "image-trail": dynamic(() => import("./quarry/image-trail").then((m) => m.ImageTrail)),
  "card-stack": dynamic(() => import("./quarry/card-stack").then((m) => m.CardStack)),
  "dock": dynamic(() => import("./quarry/dock").then((m) => m.Dock)),
  "toast-stack": ToastStackDemo,
  "animated-tabs": dynamic(() => import("./quarry/animated-tabs").then((m) => m.AnimatedTabs)),
  "scroll-text-reveal": ScrollTextRevealDemo,
  "text-scramble": dynamic(() => import("./quarry/text-scramble").then((m) => m.TextScramble)),
  "dot-ripple": bg(DotRipple as ComponentType<Record<string, unknown>>, "Click anywhere", "Push, pull, ripple"),
  "overlay-menu": OverlayMenuDemo,
  "dot-print": DotPrintDemo,
  "night-watch-hero": hero(dynamic(() => import("./quarry/night-watch-hero").then((m) => m.NightWatchHero))),
  "hour-fan-hero": hero(dynamic(() => import("./quarry/hour-fan-hero").then((m) => m.HourFanHero))),
  "heron-hero": dynamic(() => import("./quarry/heron-hero").then((m) => m.HeronHero)),
  "lantern-footer": footer(LanternFooter as ComponentType<Record<string, unknown>>),
  "lighthouse-footer": footer(LighthouseFooter as ComponentType<Record<string, unknown>>),
  "whale-footer": footer(WhaleFooter as ComponentType<Record<string, unknown>>),
  "maple-footer": footer(MapleFooter as ComponentType<Record<string, unknown>>),
  "cloud-footer": footer(CloudFooter as ComponentType<Record<string, unknown>>),
  "harvest-footer": footer(HarvestFooter as ComponentType<Record<string, unknown>>),
  "alpine-footer": footer(AlpineFooter as ComponentType<Record<string, unknown>>),
  "physics-footer": PhysicsFooterDemo as ComponentType,
  "contour-shader": ContourShaderDemo as ComponentType,
  "fan-hero": FanHeroDemo as ComponentType,
  "scene-handover": SceneHandoverDemo,
  "card-pile": CardPileDemo,
  "service-showcase": ServiceShowcaseDemo,
  "line-scrub": LineScrubDemo,
  "brace-title": BraceTitleDemo as ComponentType,
  "velocity-marquee": VelocityMarqueeDemo as ComponentType,
  "drag-carousel": DragCarouselDemo,
  "quote-estimator": QuoteEstimatorDemo,
  "grid-lines": GridLinesDemo as ComponentType,
  "stair-stats": StairStatsDemo,
  "mosaic-hero": MosaicHeroDemo,
  "cloud-rise": CloudRiseDemo,
  "spot-illustrations": SpotDemo,
  "ascii-lagoon": bg(AsciiLagoon as ComponentType<Record<string, unknown>>, "What is on your mind?", "A calm lagoon"),
  "ascii-aquarium": bg(AsciiAquarium as ComponentType<Record<string, unknown>>, "Something is swimming", "Move your cursor"),
  "molten-glass": scenic(MoltenGlass as ComponentType<Record<string, unknown>>, "Shaped by light", "Loops of glass, folding colour into colour.", ["lilac"], "left", "magenta"),
  "black-gloss": scenic(BlackGloss as ComponentType<Record<string, unknown>>, "Quietly expensive", "Polished black, one moving light.", ["pearl"], "left", "onyx"),
  "chalk-coast": scenic(local(ChalkCoast as ComponentType<Record<string, unknown>>), "Take the coast path", "Wind, sea light and slow clouds.", [], "left", "noon"),
  "blossom-lake": scenic(local(BlossomLake as ComponentType<Record<string, unknown>>), "Stay a little longer", "Petals, mist and still water.", ["sunset", "dawn"], "left", "sunset"),
  "firefly-valley": scenic(local(FireflyValley as ComponentType<Record<string, unknown>>), "Home before dark", "A light in the window, and a few in the grass.", [], "left", "dusk"),
  "liquid-chrome": scenic(living(LiquidChrome as ComponentType<Record<string, unknown>>), "Made to move", "Reflections that never stop running.", [], "top", "ultraviolet"),
  "light-beams": scenic(LightBeams as ComponentType<Record<string, unknown>>, "Bright ideas, on time", "Wide shafts of light, all code.", ["pistachio"], "right", "ember"),
  "marble-coast": scenic(living(MarbleCoast as ComponentType<Record<string, unknown>>), "Everything old is new", "Four inks, one sea, falling petals.", [], "top", "petrol"),
  "steel-ribbon": scenic(living(SteelRibbon as ComponentType<Record<string, unknown>>), "Built to be touched", "Brushed steel and one travelling light.", ["steel", "rosegold", "champagne"], "top", "steel"),
  "alpine-chapel": scenic(living(AlpineChapel as ComponentType<Record<string, unknown>>), "The last hour of sun", "Wind in the grass, seeds in the light.", ["golden", "morning", "rose"], "top", "golden"),
  "petal-light": scenic(living(PetalLight as ComponentType<Record<string, unknown>>), "Skin deep", "One flower, lit from behind.", [], "top", "coral"),
  "soft-folds": scenic(living(SoftFolds as ComponentType<Record<string, unknown>>), "Quiet by design", "Frosted glass in morning light.", ["dawn", "lilac", "mint", "dusk"], "top", "dawn"),
  "dark-bouquet": scenic(living(DarkBouquet as ComponentType<Record<string, unknown>>), "Fresh every Friday", "Painted flowers that nod in the draught.", [], "left", "coral"),
  "light-column": scenic(LightColumn as ComponentType<Record<string, unknown>>, "One clear signal", "A single beam, bending like silk.", [], "left", "lime"),
  "velvet-glow": scenic(VelvetGlow as ComponentType<Record<string, unknown>>, "Say it softly", "Two glows and a little film grain.", ["peach"], "left", "plum"),
  "palm-shadow": scenic(PalmShadow as ComponentType<Record<string, unknown>>, "Slow mornings, warm walls", "Sun through a window, and the palms outside.", ["linen"], "left", "linen"),
  "glass-sash": scenic(GlassSash as ComponentType<Record<string, unknown>>, "Clear by design", "A ribbon of blown glass, turning in the light.", ["lagoon", "amber", "orchid"], "low", "lagoon"),
  "eruption": scenic(Eruption as ComponentType<Record<string, unknown>>, "The mountain is awake", "Real ground, real smoke, thousands of sparks.", [], "left", "night"),
  "cloud-falls": scenic(CloudFalls as ComponentType<Record<string, unknown>>, "Above the weather", "Cloud finds the low pass and pours over.", [], "left", "sunrise"),
  "chrome-silk": scenic(ChromeSilk as ComponentType<Record<string, unknown>>, "Poured, not printed", "Liquid metal that falls like cloth.", [], "left", "mercury"),
  "tall-grass": scenic(TallGrass as ComponentType<Record<string, unknown>>, "Let it grow", "Every blade moves on its own.", ["golden", "spring", "crimson"], "top", "golden"),
  "fogged-window": scenic(FoggedWindow as ComponentType<Record<string, unknown>>, "Stay in tonight", "Wipe the glass with your cursor.", ["morning"], "left", "city"),
  "ring-caustic": scenic(RingCaustic as ComponentType<Record<string, unknown>>, "Made to be kept", "The light inside is real, ray by ray.", ["gold", "silver", "rose"], "left", "night"),
  "engraved-postcard": scenic(LocalPostcard as ComponentType<Record<string, unknown>>, "Wish you were here", "Three inks, one river, a rising sun.", ["marigold", "rose", "monsoon"], "left", "marigold"),
  "murmuration": scenic(Murmuration as ComponentType<Record<string, unknown>>, "Twenty thousand, one mind", "Starlings over the marsh at dusk.", ["dusk", "winter", "dawn"], "mid", "dusk"),
  "velvet-curtain": scenic(VelvetCurtain as ComponentType<Record<string, unknown>>, "Tonight at eight", "The spotlight follows you.", [], "left", "oxblood"),
  "sand-table": scenic(SandTable as ComponentType<Record<string, unknown>>, "Take your time", "A steel ball, drawing all day.", ["dune", "bone", "blush"], "left", "dune"),
  "far-storm": scenic(FarStorm as ComponentType<Record<string, unknown>>, "Weather is coming", "Too far away to hear.", [], "left", "violet"),
  "starfield": bg(Starfield as ComponentType<Record<string, unknown>>, "Look up", "Move to shift the sky"),
  "square-grid": bg(SquareGrid as ComponentType<Record<string, unknown>>, "Built on a grid", "Move across the squares"),
  "glow-trail": bg(GlowTrail as ComponentType<Record<string, unknown>>, "Leave a light behind", "Draw with your cursor"),
  "mega-footer": dynamic(() => import("./quarry/mega-footer").then((m) => m.MegaFooter)),
  "wordmark-footer": dynamic(() => import("./quarry/wordmark-footer").then((m) => m.WordmarkFooter)),
  "mega-menu-navbar": dynamic(() => import("./quarry/mega-menu-navbar").then((m) => m.MegaMenuNavbar)),
  "announcement-bar": dynamic(() => import("./quarry/announcement-bar").then((m) => m.AnnouncementBar)),
  "testimonial-columns": dynamic(() => import("./quarry/testimonial-columns").then((m) => m.TestimonialColumns)),
  "testimonial-spotlight": dynamic(() => import("./quarry/testimonial-spotlight").then((m) => m.TestimonialSpotlight)),
  "faq-search": dynamic(() => import("./quarry/faq-search").then((m) => m.FaqSearch)),
  "spotlight-card": dynamic(() => import("./quarry/spotlight-card").then((m) => m.SpotlightCard)),
  "pricing-cards": dynamic(() => import("./quarry/pricing-cards").then((m) => m.PricingCards)),
  "team-cards": dynamic(() => import("./quarry/team-cards").then((m) => m.TeamCards)),
  "lightbox-gallery": dynamic(() => import("./quarry/lightbox-gallery").then((m) => m.LightboxGallery)),
  "logo-cloud": dynamic(() => import("./quarry/logo-cloud").then((m) => m.LogoCloud)),
  "image-reveal": dynamic(() => import("./quarry/image-reveal").then((m) => m.ImageReveal)),
  "text-rotator": dynamic(() => import("./quarry/text-rotator").then((m) => m.TextRotator)),
  "number-ticker": dynamic(() => import("./quarry/number-ticker").then((m) => m.NumberTicker)),
  "text-highlighter": dynamic(() => import("./quarry/text-highlighter").then((m) => m.TextHighlighter)),
  "video-player": dynamic(() => import("./quarry/video-player").then((m) => m.VideoPlayer)),
  "video-dialog": dynamic(() => import("./quarry/video-dialog").then((m) => m.VideoDialog)),
  "feature-tabs": dynamic(() => import("./quarry/feature-tabs").then((m) => m.FeatureTabs)),
  "theme-toggle": dynamic(() => import("./quarry/theme-toggle").then((m) => m.ThemeToggle)),
  "code-tabs": dynamic(() => import("./quarry/code-tabs").then((m) => m.CodeTabs)),
  "animated-list": dynamic(() => import("./quarry/animated-list").then((m) => m.AnimatedList)),
  "avatar-group": dynamic(() => import("./quarry/avatar-group").then((m) => m.AvatarGroup)),
  "multi-step-form": dynamic(() => import("./quarry/multi-step-form").then((m) => m.MultiStepForm)),
  "dot-ring": dynamic(() => import("./quarry/dot-ring").then((m) => m.DotRing)),
  "tick-ring": dynamic(() => import("./quarry/tick-ring").then((m) => m.TickRing)),
  "square-ring": dynamic(() => import("./quarry/square-ring").then((m) => m.SquareRing)),
  "arc-spinner": dynamic(() => import("./quarry/arc-spinner").then((m) => m.ArcSpinner)),
  "segment-ring": dynamic(() => import("./quarry/segment-ring").then((m) => m.SegmentRing)),
  "fade-squares": dynamic(() => import("./quarry/fade-squares").then((m) => m.FadeSquares)),
  "not-found-doodle": dynamic(() => import("./quarry/not-found-doodle").then((m) => m.NotFoundDoodle)),
  "not-found-poster": dynamic(() => import("./quarry/not-found-poster").then((m) => m.NotFoundPoster)),
  "not-found-dots": dynamic(() => import("./quarry/not-found-dots").then((m) => m.NotFoundDots)),
  "not-found-ascii": dynamic(() => import("./quarry/not-found-ascii").then((m) => m.NotFoundAscii)),
  "not-found-contour": dynamic(() => import("./quarry/not-found-contour").then((m) => m.NotFoundContour)),
  "newsletter-reader": dynamic(() => import("./quarry/newsletter-reader").then((m) => m.NewsletterReader)),
  "sprint-roadmap": dynamic(() => import("./quarry/sprint-roadmap").then((m) => m.SprintRoadmap)),
  "hero-card-flight": HeroCardFlightDemo,
  "card-blur-reveal": CardBlurRevealDemo,
  "orbit-card-stack": OrbitCardStackDemo,
  "hero-split": HeroSplitDemo,
  "hero-centered": HeroCenteredDemo,
  "feature-rows": FeatureRowsDemo,
  "cta-banner": CtaBannerDemo,
  "hero-sketch": dynamic(() => import("./quarry/hero-sketch").then((m) => m.HeroSketch)),
  "sticky-stack": StickyStackDemo,
  "event-cards": dynamic(() => import("./quarry/event-cards").then((m) => m.EventCards)),
  "parallax-gallery": ParallaxGalleryDemo,
  "product-card": dynamic(() => import("./quarry/product-card").then((m) => m.ProductCard)),
  "contact-form": dynamic(() => import("./quarry/contact-form").then((m) => m.ContactForm)),
  "cart-drawer": CartDrawerDemo,
  "like-button": dynamic(() => import("./quarry/like-button").then((m) => m.LikeButton)),
  "custom-select": dynamic(() => import("./quarry/custom-select").then((m) => m.CustomSelect)),
  "page-preloader": PagePreloaderDemo,
  "floating-chat": FloatingChatDemo,
  "scroll-statement": ScrollStatementDemo,
  "service-path": ServicePathDemo,
  "sticker-marquee": dynamic(() => import("./quarry/sticker-marquee").then((m) => m.StickerMarquee)),
  "cert-stack": dynamic(() => import("./quarry/cert-stack").then((m) => m.CertStack)),
  "floating-socials": FloatingSocialsDemo,
  "scroll-reveal-pill": ScrollRevealPillDemo,
  "auth-modal": AuthModalDemo,
  "github-heatmap": GithubHeatmapDemo,
};
