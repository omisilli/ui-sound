"use client";

import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    useSyncExternalStore,
    type CSSProperties,
    type MouseEvent,
    type ReactNode,
} from "react";
import { ReactLenis, useLenis } from "lenis/react";
import { initAnchor, setAnchorScroller } from "@plusguard/anchor";
import { initLoadingProgress, startLoading } from "@plusguard/loading-progress";
import { initScrollbar } from "@plusguard/scrollbar";
import { initSlider } from "@plusguard/slider";
import { initTargetFunctions } from "@plusguard/target-functions";
import {
    initUiSound,
    isUiSoundMuted,
    playUiSound,
    ratchetSound,
    setUiSoundVolume,
    uiSoundNames,
} from "@plusguard/ui-sound";
import "lenis/dist/lenis.css";
import "@plusguard/ui-sound/index.css";
import "@plusguard/target-functions/index.css";
import "@plusguard/slider/index.css";
import "@plusguard/anchor/index.css";
import "@plusguard/skeleton/index.css";
import "@plusguard/loading-progress/index.css";
import "@plusguard/scrollbar/index.css";
import "../example.css";
// Demo only: the box at the top left. On a site, leave both out.
import { DemoWait, readWait } from "./DemoWait";
import "../demo.css";

/*
 * ui-sound, in practice: the same page as examples/react, the way we would build
 * it on a site — with our other packages doing their part.
 *
 *   skeleton           grey before the data: the table, the cards, the
 *                      questions, the projects — each the size of the real one
 *   loading-progress   the line along the top until all of it is there
 *   target-functions   opens and closes the menu: the page still, Escape, the
 *                      focus in and back. ui-sound plays as it does
 *   slider             the carousel: Swiper from 64rem, a finger's own scroll
 *                      under it. The ratchet follows the row, whoever moves it
 *   anchor             "Scroll down"
 *   scrollbar, Lenis   Plus Scroll: the page's scroll and its bar — what we
 *                      recommend; the page works the same without them
 *
 * What comes after the page sounds the moment it is there: ui-sound listens on
 * the document, so there is nothing to call again.
 *
 * On the skeleton every site of ours has: .pg-body > .pg-bodyUp +
 * .pg-bodyDown.
 *
 * Next (App Router). Mount once, high in the tree — the root layout:
 *
 *   <body>
 *       <LoadingLine />
 *       <PlusGuard />
 *       <SmoothScroll />
 *       <Bar />
 *       <div className="pg-body">…</div>
 *   </body>
 *
 * On Next, loading-progress wants to hear of a route change as well:
 * doneLoading(), in its README.
 */
export function PlusGuard() {
    // A layout effect: it runs before the page is drawn, so nothing comes in
    // before the packages are there to see it.
    useLayoutEffect(() => {
        const stops = [
            initLoadingProgress(),
            initUiSound(),
            initAnchor(),
            initScrollbar(),
            initSlider(),
            initTargetFunctions(),
        ];
        return () => stops.reverse().forEach((stop) => stop());
    }, []);
    return null;
}

/* Written "loading": it runs from the first paint, and fills once the page has
   loaded and nothing on it is aria-busy any more. */
export function LoadingLine() {
    return <div data-pg-loading-progress="" data-pg-loading-progress-state="loading" suppressHydrationWarning />;
}

/* Plus Scroll, recommended: Lenis and our own bar. Either works without the
   other, and there is nothing to hand over: the bar reads the real scroll, which
   Lenis moves. autoToggle stops Lenis while the open menu locks the page. */
export function SmoothScroll() {
    return (
        <ReactLenis root options={{ autoRaf: true, autoToggle: true }}>
            <LenisHands />
        </ReactLenis>
    );
}

/* "Scroll down" glides with Lenis; the bar taken hold of, a glide still running
   stops there. */
function LenisHands() {
    const lenis = useLenis();
    useEffect(() => {
        if (!lenis) return;
        setAnchorScroller((top, ms, easing) =>
            lenis.scrollTo(top, ms ? { duration: ms / 1000, easing } : { immediate: true }),
        );
        const onPress = (e: PointerEvent) => {
            if ((e.target as Element).closest('[data-pg-scrollbar=""]')) lenis.scrollTo(lenis.scroll, { immediate: true });
        };
        addEventListener("pointerdown", onPress, true);
        return () => {
            removeEventListener("pointerdown", onPress, true);
            setAnchorScroller(null);
        };
    }, [lenis]);
    return null;
}

/* The page's bar: the strip along the edge, the grip you hold, the thumb you
   see. Left out, the browser's own shows. */
export function Bar() {
    return (
        <div data-pg-scrollbar="">
            <div data-pg-scrollbar-grip="">
                <div data-pg-scrollbar-thumb="" />
            </div>
        </div>
    );
}

/* The server, played by a timer: on a site, a fetch — or the server's own HTML,
   with no wait at all. It takes as long as the box at the top left says. The line
   at the top runs meanwhile. */
function useServer(): boolean {
    const [ready, setReady] = useState(false);
    useEffect(() => {
        const done = startLoading();
        const timer = setTimeout(() => {
            setReady(true);
            done();
        }, readWait());
        return () => {
            clearTimeout(timer);
            done();
        };
    }, []);
    return ready;
}

/* Links here go nowhere. */
const nowhere = (e: MouseEvent) => e.preventDefault();

/*
 * The mute switch: one button silences every sound, remembered in this
 * browser, followed by every open tab. Its icon from <html>'s state — in
 * the stylesheet:
 *
 *   .sound .off, html[data-pg-ui-sound-muted] .sound .on { display: none }
 *   html[data-pg-ui-sound-muted] .sound .off { display: inline }
 *
 * aria-pressed is the package's: written at start and on every change. A
 * switch that mounts later — on another route — reads it once.
 */
export function SoundToggle() {
    const button = useRef<HTMLButtonElement>(null);
    useEffect(() => button.current?.setAttribute("aria-pressed", String(isUiSoundMuted())), []);
    return (
        <button ref={button} type="button" className="sound" data-pg-ui-sound-toggle data-pg-ui-sound-click="click-4">
            <span className="on">🔊 Sound on</span>
            <span className="off">🔇 Sound off</span>
        </button>
    );
}

/* The page's volume, 0–1. Started at initUiSound's (0.7). */
export function VolumeSlider() {
    return (
        <label className="volume">
            Volume{" "}
            <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                defaultValue="0.7"
                onChange={(e) => setUiSoundVolume(Number(e.target.value))}
            />
        </label>
    );
}

/* Where poppr.be plays each — hover as the mouse comes over, leave as it
   goes, click, or code, played by a script. */
type Kind = "hover" | "leave" | "click" | "code";
type Uses = Record<string, [Kind, string][]>;
const USES: Uses = {
    "bubble-1": [
        ["code", "The menu opens."],
        ["code", "A page is left — the moment its link is clicked."],
        ["code", "A pop-up opens — the timeline on About us."],
    ],
    "bubble-1-reverse": [
        ["code", "The menu closes."],
        ["code", "The next page has come — the menu closes behind it."],
        ["code", "The pop-up closes."],
    ],
    "bubble-2": [
        ["leave", "The round “scroll down” button on the home page."],
        ["leave", "The round back button above a case, an insight or a solution."],
    ],
    "bubble-2-reverse": [["hover", "The same two round buttons — bubble-2 as the mouse leaves them."]],
    "bubble-3": [["code", "An accordion opens — the questions."]],
    "bubble-3-reverse": [
        ["code", "An accordion closes."],
        ["hover", "Filled buttons: “Explore our virtual tours”, “Get in touch”."],
        ["hover", "The arrow button (the footer form's submit) and “Send your enquiry” — both drop-2 on a click."],
        ["hover", "The social icons in the footer."],
    ],
    "click-2-reverse": [["hover", "The menu's items: Work, Solutions, About us…"]],
    "click-3": [
        ["hover", "The menu button."],
        ["hover", "Insight cards, on the home page and the Insights page."],
        ["hover", "“Continue reading” and “View this case” links."],
        ["hover", "The footer's e-mail address and street address — drop-1 on a click."],
    ],
    "click-4": [
        ["hover", "Outlined buttons: “Get in touch” at the top, “Discover more of our work”."],
        ["hover", "The footer's phone number — drop-1 on a click."],
    ],
    "drop-1": [
        ["click", "The footer's e-mail address, phone number and street address."],
        ["click", "“View this case” and “Continue reading” at the top of a case or an insight."],
        ["click", "“Summarize with ChatGPT…” and “Copy as markdown”."],
    ],
    "drop-2": [
        ["click", "The arrow button and “Send your enquiry” — a form sent."],
        ["hover", "Projects on the Work page."],
        ["hover", "Case links on the Solutions page."],
    ],
    "ratchet-1": [
        ["code", "The carousels: a loop that runs with how fast they are dragged or scrolled past — see below."],
    ],
    "thump-1": [["click", "The owl in the footer."]],
};

function Use({ kind, text }: { kind: Kind; text: string }) {
    return (
        <>
            <span className="kind">{kind}</span>
            {text}
        </>
    );
}

/* While they are on their way: a row each, with as many lines as its words will
   take on a phone; from 48rem one line each — "long" two, up to 64rem. */
const WAITING: { lines: number; long?: boolean }[][] = [
    [{ lines: 1 }, { lines: 2 }, { lines: 2 }],
    [{ lines: 1 }, { lines: 2 }, { lines: 1 }],
    [{ lines: 2 }, { lines: 2 }],
    [{ lines: 2 }],
    [{ lines: 1 }],
    [{ lines: 1 }, { lines: 2 }, { lines: 3, long: true }, { lines: 1 }],
    [{ lines: 1 }],
    [{ lines: 1 }],
    [{ lines: 2 }],
    [{ lines: 1 }, { lines: 2 }, { lines: 2 }, { lines: 2, long: true }],
    [{ lines: 2, long: true }, { lines: 2 }],
    [{ lines: 1 }],
    [{ lines: 2 }, { lines: 2, long: true }, { lines: 2 }],
    [{ lines: 2 }, { lines: 1 }, { lines: 1 }],
    [{ lines: 2 }],
    [{ lines: 1 }],
    [{ lines: 1 }],
];

/* Every sound: its button on the left (data-pg-ui-sound-click="name"),
   where poppr.be plays it on the right. uiSoundNames lists them. The buttons
   sound as soon as they are there: attributes, nothing to call. */
export function EverySound() {
    const ready = useServer();
    return (
        <table className="sounds">
            <thead>
                <tr>
                    <th scope="col">Sound</th>
                    <th scope="col">On poppr.be</th>
                </tr>
            </thead>
            <tbody aria-busy={!ready} aria-label={ready ? undefined : "Loading the sounds"}>
                {!ready &&
                    WAITING.map((uses, i) => (
                        <tr key={i} aria-hidden="true">
                            <td>
                                <span className="name" data-pg-skeleton="" />
                            </td>
                            <td>
                                <div className="uses">
                                    {uses.map(({ lines, long }, j) => (
                                        <span
                                            key={j}
                                            className={long ? "long" : undefined}
                                            data-pg-skeleton="text"
                                            style={{ "--lines": lines } as CSSProperties}
                                        />
                                    ))}
                                </div>
                            </td>
                        </tr>
                    ))}
                {ready && uiSoundNames.map((name) => {
                    const uses = USES[name];
                    return (
                        <tr key={name}>
                            <td>
                                <button type="button" data-pg-ui-sound-click={name}>
                                    {name}
                                </button>
                            </td>
                            {!uses ? (
                                <td className="none">Not used on poppr.be.</td>
                            ) : uses.length === 1 ? (
                                <td>
                                    <Use kind={uses[0][0]} text={uses[0][1]} />
                                </td>
                            ) : (
                                <td>
                                    <ul>
                                        {uses.map(([kind, text]) => (
                                            <li key={text}>
                                                <Use kind={kind} text={text} />
                                            </li>
                                        ))}
                                    </ul>
                                </td>
                            )}
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
}

/* The cards: grey, then links that sound under the mouse. */
function Cards() {
    const ready = useServer();
    return (
        <div className="cards" aria-busy={!ready} aria-label={ready ? undefined : "Loading the cards"}>
            {["click-3", "click-3", "drop-2", "drop-2"].map((sound, i) =>
                ready ? (
                    <a key={i} href="#" onClick={nowhere} data-pg-ui-sound-hover={sound}>
                        {sound === "click-3" ? "Insight" : "Work"}
                        <span>hover=&quot;{sound}&quot;</span>
                    </a>
                ) : (
                    <div key={i} aria-hidden="true">
                        <p data-pg-skeleton="text" />
                        <span data-pg-skeleton="text" />
                    </div>
                ),
            )}
        </div>
    );
}

/* As poppr.be uses them: attributes only — no code. */
export function AsPoppr() {
    const items = ["Work", "Solutions", "About us", "Insights"];
    return (
        <>
            <ul className="nav row">
                {items.map((item) => (
                    <li key={item}>
                        <a href="#" onClick={nowhere} data-pg-ui-sound-hover="click-2-reverse">
                            {item}
                        </a>
                    </li>
                ))}
            </ul>
            <p className="note">
                Menu items: <code>hover=&quot;click-2-reverse&quot;</code>
            </p>
            <div className="row">
                <a href="#" onClick={nowhere} className="pill yellow" data-pg-ui-sound-hover="bubble-3-reverse">
                    Explore our tours
                </a>
                <a href="#" onClick={nowhere} className="pill" data-pg-ui-sound-hover="click-4">
                    Get in touch
                </a>
                <button
                    type="button"
                    className="arrow"
                    data-pg-ui-sound-hover="bubble-3-reverse"
                    data-pg-ui-sound-click="drop-2"
                    aria-label="Next"
                >
                    →
                </button>
            </div>
            <p className="note">
                Buttons: <code>hover=&quot;bubble-3-reverse&quot;</code>, outlined <code>hover=&quot;click-4&quot;</code>,
                the arrow <code>click=&quot;drop-2&quot;</code>.
            </p>
            <Cards />
            <div className="row">
                <a href="#" onClick={nowhere} data-pg-ui-sound-click="drop-1" data-pg-ui-sound-hover="click-3">
                    hello@example.com
                </a>
                <span className="note">
                    — <code>click=&quot;drop-1&quot;</code>, as the address and the mail
                </span>
            </div>
            <div className="row">
                <button type="button" className="owl" data-pg-ui-sound-click="thump-1" aria-label="The owl">
                    🦉
                </button>
                <span className="note">
                    <code>click=&quot;thump-1&quot;</code>, the footer&apos;s owl
                </span>
                <a
                    className="cta"
                    href="#questions"
                    data-pg-anchor=""
                    data-pg-ui-sound-hover="bubble-2-reverse"
                    data-pg-ui-sound-leave="bubble-2"
                >
                    Scroll
                    <br />
                    down
                </a>
                <span className="note">
                    <code>hover=&quot;bubble-2-reverse&quot;</code>, <code>leave=&quot;bubble-2&quot;</code>
                </span>
            </div>
        </>
    );
}

/* An accordion — from code: a sound as each opens and closes. React's
   onToggle is the <details> element's own toggle event. */
export function Faq({ items }: { items: { question: string; answer: ReactNode }[] }) {
    const ready = useServer();
    return (
        <div className="faq" aria-busy={!ready} aria-label={ready ? undefined : "Loading the questions"}>
            {items.map((item, i) =>
                ready ? (
                    <details
                        key={item.question}
                        onToggle={(e) => playUiSound(e.currentTarget.open ? "bubble-3" : "bubble-3-reverse")}
                    >
                        <summary>{item.question}</summary>
                        <p>{item.answer}</p>
                    </details>
                ) : (
                    <div key={i} aria-hidden="true">
                        <p data-pg-skeleton="text" />
                    </div>
                ),
            )}
        </div>
    );
}

/*
 * A carousel — slider's row of cards, and the ratchet: told how fast the row
 * goes, whoever moves it — Swiper under the mouse or gliding to its place, a
 * finger in the browser's own scroll. So the row's place is read, a frame at a
 * time, only while it moves. Scrolled fast past, it runs too, with nothing to
 * call.
 *
 * The slides are there from the start, so the row can be dragged while grey;
 * what is in them comes. React adds and takes away none: Swiper has them.
 */
export function Carousel({ slides }: { slides: { title: string; colour: string }[] }) {
    const ready = useServer();
    const carousel = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const box = carousel.current;
        const first = box?.querySelector(".slide");
        if (!box || !first) return;
        const ratchet = ratchetSound(box);
        let held = false;
        let frame = 0;
        let x = 0;
        let t = 0;
        let moved = 0;
        const look = (now: number) => {
            const at = first.getBoundingClientRect().left;
            if (at !== x) {
                ratchet.drag(Math.abs(at - x) / Math.max(1, now - t));
                moved = now;
            }
            x = at;
            t = now;
            // Still for a while, and let go: nothing more to read.
            frame = held || now - moved < 200 ? requestAnimationFrame(look) : 0;
        };
        const wake = () => {
            if (frame) return;
            x = first.getBoundingClientRect().left;
            t = moved = performance.now();
            frame = requestAnimationFrame(look);
        };
        const hold = () => {
            held = true;
            wake();
        };
        const drop = () => {
            held = false;
        };
        box.addEventListener("pointerdown", hold);
        addEventListener("pointerup", drop);
        addEventListener("pointercancel", drop);
        // Swiper gliding: a CSS transition. The browser's own scroll: caught on the
        // way down, as it does not bubble.
        box.addEventListener("transitionrun", wake);
        box.addEventListener("scroll", wake, true);
        return () => {
            box.removeEventListener("pointerdown", hold);
            removeEventListener("pointerup", drop);
            removeEventListener("pointercancel", drop);
            box.removeEventListener("transitionrun", wake);
            box.removeEventListener("scroll", wake, true);
            cancelAnimationFrame(frame);
            ratchet.destroy();
        };
    }, []);

    return (
        <div ref={carousel} className="carousel" data-pg-slider="cards" aria-busy={!ready} aria-label="Projects">
            <div className="swiper">
                <div className="swiper-wrapper">
                    {slides.map((s) => (
                        <div
                            key={s.title}
                            className="swiper-slide slide"
                            data-pg-skeleton={ready ? undefined : ""}
                            style={{ background: ready ? s.colour : undefined }}
                        >
                            {ready && s.title}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

/*
 * The menu. Who opens and closes it — the button, a link, Escape — is
 * target-functions': it writes data-pg-target-active, and that is all the sound
 * listens to. React does not write it again, as the prop never changes. Its
 * items sound from their attributes.
 */
export function SoundMenu({ links }: { links: { href: string; label: string }[] }) {
    const menu = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = menu.current;
        if (!el) return;
        const isOpen = () => el.getAttribute("data-pg-target-active") === "true";
        let was = isOpen();
        const watch = new MutationObserver(() => {
            if (isOpen() === was) return;
            was = !was;
            playUiSound(was ? "bubble-1" : "bubble-1-reverse");
        });
        watch.observe(el, { attributeFilter: ["data-pg-target-active"] });
        return () => watch.disconnect();
    }, []);

    return (
        <>
            <button type="button" className="open-menu" data-pg-target-functions="open-menu">
                Menu
            </button>
            {/* scroll-lock: treated as a dialog — the page still, the focus in and back,
                Escape. */}
            <div
                ref={menu}
                className="menu"
                role="dialog"
                aria-modal="true"
                aria-label="Menu"
                data-pg-target="menu"
                data-pg-target-active="false"
                data-pg-target-scroll-lock="true"
            >
                <button type="button" className="close" data-pg-target-functions="close-menu">
                    Close
                </button>
                {links.map((l) => (
                    <a
                        key={l.label}
                        href={l.href}
                        data-pg-target-functions="close-menu"
                        data-pg-ui-sound-hover="click-2-reverse"
                        onClick={l.href === "#" ? nowhere : undefined}
                    >
                        {l.label}
                    </a>
                ))}
            </div>
        </>
    );
}

/* ---------------------------------------------------------------------
 * The example page, as the static one. The switches are links to this page,
 * each keeping the other, read once the page is on screen.
 * ------------------------------------------------------------------- */

function useQuery(): URLSearchParams {
    const [query, setQuery] = useState(() => new URLSearchParams());
    useEffect(() => setQuery(new URLSearchParams(location.search)), []);
    return query;
}

function Switch({ query, name, value, children }: { query: URLSearchParams; name: string; value: string; children: ReactNode }) {
    const next = new URLSearchParams(query);
    if (value) next.set(name, value);
    else next.delete(name);
    return (
        <a href={`?${next}`} aria-current={(query.get(name) ?? "") === value ? "true" : undefined}>
            {children}
        </a>
    );
}

const COLOURS = ["#a374ff", "#17c9b0", "#ff7eb3", "#ffb347", "#5b8cff", "#1d1d1f", "#e8512c", "#0e8f7e"];
const SLIDES = COLOURS.map((colour, i) => ({ title: `Project ${i + 1}`, colour }));
const QUESTIONS = [
    { question: "What does it cost?", answer: "A made-up answer: as much as it takes, and not a cent more." },
    { question: "How long does it take?", answer: "A made-up answer: a few weeks, usually." },
    { question: "Can it run on my site?", answer: "A made-up answer: on any site that has a mouse or a finger." },
];

export default function InPractice() {
    const query = useQuery();
    const withLenis = query.get("lenis") !== "0";
    const withBar = query.get("bar") !== "0";

    return (
        <>
            {/* Demo only: how long the made-up server takes. */}
            <DemoWait />
            <LoadingLine />
            <PlusGuard />
            {withLenis && <SmoothScroll />}
            {withBar && <Bar />}

            {/* The skeleton: the page in .pg-bodyUp, the footer in .pg-bodyDown. What
                is fixed over the page stands outside it. */}
            <div className="pg-body">
                <div className="pg-bodyUp">
                    <main>
                        <div className="page">
                            <header>
                                <h1>ui-sound — interface sounds</h1>
                                <p>
                                    Short sounds on a click, as the pointer comes over an element and as it leaves — from attributes —
                                    and from code, as a menu opens and closes. Browsers let a page play sound only after the visitor
                                    has touched it: click anywhere first. Hover sounds need a mouse.
                                </p>
                                <p>
                                    The table, the cards, the questions and the projects are fetched after the page: grey until they are
                                    here, and they sound at once — there is nothing to call.
                                </p>
                                <div className="row">
                                    <SchemeSwitch />
                                    <SoundToggle />
                                    <VolumeSlider />
                                </div>
                                <div className="switches">
                                    <div>
                                        <span>Smooth scroll</span>
                                        <Switch query={query} name="lenis" value="">
                                            with Lenis
                                        </Switch>
                                        <Switch query={query} name="lenis" value="0">
                                            without Lenis
                                        </Switch>
                                    </div>
                                    <div>
                                        <span>Scrollbar</span>
                                        <Switch query={query} name="bar" value="">
                                            our scrollbar
                                        </Switch>
                                        <Switch query={query} name="bar" value="0">
                                            the browser&apos;s
                                        </Switch>
                                    </div>
                                </div>
                            </header>

                            <section>
                                <h2>Every sound</h2>
                                <p>
                                    Seventeen, Poppr&apos;s — used with permission. Each button on the left plays its own (
                                    <code>data-pg-ui-sound-click=&quot;name&quot;</code>); on the right, where poppr.be plays it —{" "}
                                    <b>hover</b> as the mouse comes over, <b>leave</b> as it goes, <b>click</b>, or <b>code</b>, played
                                    by a script.
                                </p>
                                <EverySound />
                            </section>

                            <section>
                                <h2>As poppr.be uses them</h2>
                                <p>Come over each with the mouse, then click.</p>
                                <AsPoppr />
                            </section>

                            <section>
                                <h2 id="questions">An accordion — from code</h2>
                                <p>
                                    <code>playUiSound(&quot;bubble-3&quot;)</code> as one opens, <code>&quot;bubble-3-reverse&quot;</code>{" "}
                                    as it closes.
                                </p>
                                <Faq items={QUESTIONS} />
                            </section>

                            <section>
                                <h2>A carousel — the ratchet</h2>
                                <p>
                                    Drag it: <code>ratchetSound(carousel)</code> runs a loop faster the faster it goes, and fades out as
                                    it stops. Scroll the page fast past it, too.
                                </p>
                                <Carousel slides={SLIDES} />
                            </section>

                            <section>
                                <h2>The menu</h2>
                                <p>
                                    The button at the bottom: <code>playUiSound(&quot;bubble-1&quot;)</code> as it opens,{" "}
                                    <code>&quot;bubble-1-reverse&quot;</code> as it closes.
                                </p>
                            </section>
                        </div>
                    </main>
                </div>
                <div className="pg-bodyDown">
                    <footer className="foot">@plusguard/ui-sound</footer>
                </div>
            </div>
            <SoundMenu links={["Work", "Solutions", "About us", "Contact"].map((label) => ({ href: "#", label }))} />
        </>
    );
}

/* ---------- The example's own: the colour scheme, one for every example ---- */

function SchemeSwitch() {
    const [choice, setChoice] = useScheme();
    // Before the paint, not after it: no flash of the other one.
    useLayoutEffect(() => {
        const system = matchMedia("(prefers-color-scheme: dark)");
        const apply = () => {
            const dark = choice === "dark" || (choice === "system" && system.matches);
            document.documentElement.dataset.scheme = dark ? "dark" : "light";
        };
        apply();
        system.addEventListener("change", apply);
        return () => system.removeEventListener("change", apply);
    }, [choice]);
    return (
        <div className="scheme" role="group" aria-label="Colour scheme">
            {["system", "light", "dark"].map((c) => (
                <button key={c} type="button" aria-pressed={c === choice} onClick={() => setChoice(c)}>
                    {c[0].toUpperCase() + c.slice(1)}
                </button>
            ))}
        </div>
    );
}

function useScheme() {
    const value = useSyncExternalStore(
        listen,
        () => localStorage.getItem("pg-example-scheme") || "system",
        () => "system",
    );
    const set = (next: string) => {
        localStorage.setItem("pg-example-scheme", next);
        dispatchEvent(new Event("pg-example:kept"));
    };
    return [value, set] as const;
}
function listen(changed: () => void) {
    addEventListener("storage", changed);
    addEventListener("pg-example:kept", changed);
    return () => {
        removeEventListener("storage", changed);
        removeEventListener("pg-example:kept", changed);
    };
}
