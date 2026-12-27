"use client";

import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    useSyncExternalStore,
    type MouseEvent,
    type ReactNode,
} from "react";
import {
    initUiSound,
    isUiSoundMuted,
    playUiSound,
    ratchetSound,
    setUiSoundVolume,
    uiSoundNames,
    type Ratchet,
} from "@plusguard/ui-sound";
import "@plusguard/ui-sound/index.css";

/*
 * Next (App Router). Mount once, high in the tree — the root layout:
 *
 *   <body>
 *       <UiSoundInit />
 *       {children}
 *   </body>
 *
 * It fetches the sounds and listens on the document: every element with a
 * data-pg-ui-sound-… attribute sounds, those rendered later too — a route
 * change, a list that arrives — with nothing to call. Called again before
 * the first cleanup runs (React remounting in development), only the
 * newest call answers.
 *
 * The files from your own server instead of jsDelivr — copied from
 * node_modules/@plusguard/ui-sound/sounds/ to public/sounds/ui/:
 *   initUiSound({ base: "/sounds/ui/" })
 *
 * Below, each part as a component, then the whole page, as the static
 * example; its look is that page's <style>, in a stylesheet of yours.
 */
export function UiSoundInit() {
    useEffect(() => initUiSound(), []);
    return null;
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
const USES: Record<string, [Kind, string][]> = {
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

/* Every sound: its button on the left (data-pg-ui-sound-click="name"),
   where poppr.be plays it on the right. uiSoundNames lists them. */
export function EverySound() {
    return (
        <table className="sounds">
            <thead>
                <tr>
                    <th scope="col">Sound</th>
                    <th scope="col">On poppr.be</th>
                </tr>
            </thead>
            <tbody>
                {uiSoundNames.map((name) => {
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
            <div className="cards">
                {["click-3", "click-3", "drop-2", "drop-2"].map((sound, i) => (
                    <a key={i} href="#" onClick={nowhere} data-pg-ui-sound-hover={sound}>
                        {sound === "click-3" ? "Insight" : "Work"}
                        <span>hover=&quot;{sound}&quot;</span>
                    </a>
                ))}
            </div>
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
                <div className="cta" data-pg-ui-sound-hover="bubble-2-reverse" data-pg-ui-sound-leave="bubble-2">
                    Scroll
                    <br />
                    down
                </div>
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
    return (
        <div className="faq">
            {items.map((item) => (
                <details
                    key={item.question}
                    onToggle={(e) => playUiSound(e.currentTarget.open ? "bubble-3" : "bubble-3-reverse")}
                >
                    <summary>{item.question}</summary>
                    <p>{item.answer}</p>
                </details>
            ))}
        </div>
    );
}

/*
 * A carousel — the ratchet: dragged by hand, its speed told to the
 * ratchet; scrolled fast past, it runs too, with nothing to call. The
 * track moves by a ref, not by state: a drag is many moves a second and
 * none of them needs a render.
 */
export function Carousel({ slides }: { slides: { title: string; colour: string }[] }) {
    const carousel = useRef<HTMLDivElement>(null);
    const track = useRef<HTMLDivElement>(null);
    const ratchet = useRef<Ratchet | null>(null);
    const drag = useRef({ x: 0, from: null as number | null, lastX: 0, lastT: 0 });
    const [dragging, setDragging] = useState(false);

    useEffect(() => {
        if (!carousel.current) return;
        const r = ratchetSound(carousel.current);
        ratchet.current = r;
        return () => r.destroy();
    }, []);

    const limit = () => Math.min(0, (carousel.current?.clientWidth ?? 0) - (track.current?.scrollWidth ?? 0));
    const end = () => {
        drag.current.from = null;
        setDragging(false);
    };

    return (
        <div
            ref={carousel}
            className={dragging ? "carousel dragging" : "carousel"}
            onPointerDown={(e) => {
                const d = drag.current;
                d.from = e.clientX - d.x;
                d.lastX = e.clientX;
                d.lastT = performance.now();
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging(true);
            }}
            onPointerMove={(e) => {
                const d = drag.current;
                if (d.from === null) return;
                const now = performance.now();
                ratchet.current?.drag(Math.abs(e.clientX - d.lastX) / Math.max(1, now - d.lastT));
                d.lastX = e.clientX;
                d.lastT = now;
                d.x = Math.max(limit(), Math.min(0, e.clientX - d.from));
                if (track.current) track.current.style.transform = `translateX(${d.x}px)`;
            }}
            onPointerUp={end}
            onPointerCancel={end}
        >
            <div ref={track} className="track">
                {slides.map((s) => (
                    <div key={s.title} className="slide" style={{ background: s.colour }}>
                        {s.title}
                    </div>
                ))}
            </div>
        </div>
    );
}

/*
 * The menu: playUiSound("bubble-1") as it opens, "bubble-1-reverse" as it
 * closes; its items sound from their attributes. Open, it locks the page
 * behind it — in the stylesheet:
 *
 *   html:has(.menu[data-open]) { overflow: clip }
 */
export function SoundMenu({ links }: { links: { href: string; label: string }[] }) {
    const [open, setOpen] = useState(false);
    const openButton = useRef<HTMLButtonElement>(null);
    const closeButton = useRef<HTMLButtonElement>(null);
    // The sounds in the handlers, not in an effect: an effect runs twice in
    // development and would play one on load.
    const show = () => {
        if (open) return;
        setOpen(true);
        playUiSound("bubble-1");
    };
    const hide = () => {
        if (!open) return;
        setOpen(false);
        playUiSound("bubble-1-reverse");
    };

    // Focus after the render that shows or hides the menu — only on a
    // change, so not on load.
    const was = useRef(open);
    useEffect(() => {
        if (was.current === open) return;
        was.current = open;
        (open ? closeButton : openButton).current?.focus({ preventScroll: true });
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && hide();
        addEventListener("keydown", onKey);
        return () => removeEventListener("keydown", onKey);
    });

    return (
        <>
            <button ref={openButton} type="button" className="open-menu" onClick={show}>
                Menu
            </button>
            <div className="menu" role="dialog" aria-modal="true" aria-label="Menu" data-open={open ? "" : undefined}>
                <button ref={closeButton} type="button" className="close" onClick={hide}>
                    Close
                </button>
                {links.map((l) => (
                    <a
                        key={l.label}
                        href={l.href}
                        data-pg-ui-sound-hover="click-2-reverse"
                        onClick={(e) => {
                            if (l.href === "#") e.preventDefault();
                            hide();
                        }}
                    >
                        {l.label}
                    </a>
                ))}
            </div>
        </>
    );
}

/* ---------------------------------------------------------------------
 * The example page, as the static one.
 * ------------------------------------------------------------------- */

const COLOURS = ["#a374ff", "#17c9b0", "#ff7eb3", "#ffb347", "#5b8cff", "#1d1d1f", "#e8512c", "#0e8f7e"];
const SLIDES = COLOURS.map((colour, i) => ({ title: `Project ${i + 1}`, colour }));
const QUESTIONS = [
    { question: "What does it cost?", answer: "A made-up answer: as much as it takes, and not a cent more." },
    { question: "How long does it take?", answer: "A made-up answer: a few weeks, usually." },
    { question: "Can it run on my site?", answer: "A made-up answer: on any site that has a mouse or a finger." },
];

export default function Example() {
    return (
        <>
            <UiSoundInit />
            <main className="page">
                <header>
                    <h1>ui-sound — interface sounds</h1>
                    <p>
                        Short sounds on a click, as the pointer comes over an element and as it leaves — from attributes —
                        and from code, as a menu opens and closes. Browsers let a page play sound only after the visitor
                        has touched it: click anywhere first. Hover sounds need a mouse.
                    </p>
                    <div className="row">
                        <SchemeSwitch />
                        <SoundToggle />
                        <VolumeSlider />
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
                    <h2>An accordion — from code</h2>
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
            </main>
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
