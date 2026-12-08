/*
 * ui-sound — short interface sounds from HTML attributes.
 *
 *   <a data-pg-ui-sound-click="drop-1">…</a>          a sound on a click
 *   <a data-pg-ui-sound-hover="click-3">…</a>         as the pointer comes over it
 *   <div data-pg-ui-sound-leave="bubble-2">…</div>    as it leaves
 *   <button data-pg-ui-sound-toggle>Sound</button>    mutes and unmutes them all
 *
 *   initUiSound()                  once, for the page: loads the sounds and
 *                                  listens — returns its cleanup
 *   playUiSound("bubble-1")        a sound from code — a menu opening
 *   setUiSoundMuted(true), isUiSoundMuted(), setUiSoundVolume(0.5)
 *   ratchetSound(carousel)         a loop that runs with a carousel's speed
 *
 * The sounds: Poppr's (poppr.be), used with permission — see LICENSE. By
 * default from this release's folder on jsDelivr; `base` for your own
 * server, `sounds` for sounds of your own.
 *
 * Web Audio API: each sound fetched once as the page opens and decoded
 * once the browser lets the page play — its first touch, click or key,
 * as browsers ask; until then nothing plays. A sound asked for in that
 * touch plays as soon as it is ready. Hover and leave only with a mouse
 * (on a touch screen a tap is no hover). The listeners are on the document,
 * so elements added later — by React, say — sound with nothing to call.
 *
 * Muted: nothing plays, a ratchet included; remembered in this browser
 * (localStorage), so the next page and the next visit stay quiet. <html>
 * carries data-pg-ui-sound-muted then, for your icons; each toggle button,
 * aria-pressed="true".
 */
/* This release: the default folder of the sounds. */
const VERSION = "1.0.1";
const CDN = `https://cdn.jsdelivr.net/npm/@plusguard/ui-sound@${VERSION}/sounds/`;
/* The sounds in sounds/ — Poppr's. */
export const uiSoundNames = [
    "bubble-1",
    "bubble-1-reverse",
    "bubble-2",
    "bubble-2-reverse",
    "bubble-3",
    "bubble-3-reverse",
    "click-1",
    "click-2",
    "click-2-reverse",
    "click-3",
    "click-4",
    "click-5",
    "drop-1",
    "drop-2",
    "ratchet-1",
    "thump-1",
    "thump-2",
];
const CLICK = "data-pg-ui-sound-click";
const HOVER = "data-pg-ui-sound-hover";
const LEAVE = "data-pg-ui-sound-leave";
const TOGGLE = "data-pg-ui-sound-toggle";
const MUTED = "data-pg-ui-sound-muted";
const STORE = "pg-ui-sound-muted";
/* A sound asked for while the sounds were still being decoded — the
   first touch — plays if they are ready within this, else not at all. */
const LATE = 250;
/* The page's state: one, whoever calls. */
let audio = null;
let ready = null;
let readyResolve = null;
let volume = 0.7;
let muted = false;
/* name → its file, fetched; then decoded. */
const files = new Map();
const buffers = new Map();
const decoding = new Map();
const warned = new Set();
/* The newest initUiSound: an older one's cleanup does nothing (React
   mounting twice in development). */
let live = null;
const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
function readMuted() {
    try {
        return localStorage.getItem(STORE) === "1";
    }
    catch {
        return false;
    }
}
/* Muted or not: the gain, <html>, the toggles, and the browser told. */
function showMuted() {
    const root = document.documentElement;
    if (muted)
        root.setAttribute(MUTED, "");
    else
        root.removeAttribute(MUTED);
    document.querySelectorAll(`[${TOGGLE}]`).forEach((b) => b.setAttribute("aria-pressed", String(muted)));
    if (audio)
        audio.master.gain.setTargetAtTime(muted ? 0 : volume, audio.ctx.currentTime, 0.01);
}
export function setUiSoundMuted(value) {
    muted = value;
    try {
        if (muted)
            localStorage.setItem(STORE, "1");
        else
            localStorage.removeItem(STORE);
    }
    catch {
        // Storage blocked: muted for this page only.
    }
    showMuted();
}
export function isUiSoundMuted() {
    return muted;
}
export function setUiSoundVolume(value) {
    volume = Math.min(1, Math.max(0, value));
    if (audio && !muted)
        audio.master.gain.setTargetAtTime(volume, audio.ctx.currentTime, 0.01);
}
/* The sounds' files: fetched now, decoded once there is a context. */
function fetchSound(name, url) {
    files.set(name, fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .catch((e) => {
        console.warn(`ui-sound: could not load "${name}" (${url})`, e);
        return null;
    }));
}
function decode(name, a) {
    const known = decoding.get(name);
    if (known)
        return known;
    const file = files.get(name);
    if (!file)
        return Promise.resolve(null);
    const made = file.then(async (data) => {
        if (!data)
            return null;
        try {
            // decodeAudioData takes the bytes for itself: a copy, so a
            // context made again can decode them again.
            const buffer = await a.ctx.decodeAudioData(data.slice(0));
            buffers.set(name, buffer);
            return buffer;
        }
        catch (e) {
            console.warn(`ui-sound: could not decode "${name}"`, e);
            return null;
        }
    });
    decoding.set(name, made);
    return made;
}
/* The context: made — or woken — in the visitor's first touch, click or
   key, the moment the browser lets the page play. */
function wake() {
    if (audio) {
        if (audio.ctx.state === "suspended")
            void audio.ctx.resume();
        return;
    }
    let ctx;
    try {
        ctx = new AudioContext();
    }
    catch (e) {
        console.warn("ui-sound: no Web Audio here", e);
        return;
    }
    const master = ctx.createGain();
    master.gain.value = muted ? 0 : volume;
    master.connect(ctx.destination);
    audio = { ctx, master };
    if (ctx.state === "suspended")
        void ctx.resume();
    files.forEach((_, name) => void decode(name, audio));
    readyResolve?.(audio);
}
function waitForAudio() {
    if (audio)
        return Promise.resolve(audio);
    if (!ready)
        ready = new Promise((resolve) => (readyResolve = resolve));
    return ready;
}
function start(buffer, a, options) {
    const { volume: v = 1, rate = 1, delay = 0 } = options;
    const source = a.ctx.createBufferSource();
    const gain = a.ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = v;
    source.connect(gain).connect(a.master);
    source.start(a.ctx.currentTime + Math.max(0, delay) / 1000);
    return {
        stop() {
            try {
                source.stop();
            }
            catch {
                // Ended already.
            }
        },
    };
}
/* A sound by its name. Muted, before the first touch, or not loaded: null. */
export function playUiSound(name, options = {}) {
    if (muted || !audio)
        return null;
    if (!files.has(name)) {
        if (!warned.has(name)) {
            warned.add(name);
            console.warn(`ui-sound: no sound named "${name}". Known: ${[...files.keys()].join(", ")}`);
        }
        return null;
    }
    const a = audio;
    if (a.ctx.state === "suspended")
        void a.ctx.resume();
    const buffer = buffers.get(name);
    if (buffer)
        return start(buffer, a, options);
    // Still decoding — the first touch: played if ready soon enough.
    const asked = performance.now();
    let handle = null;
    let stopped = false;
    void decode(name, a).then((b) => {
        if (b && !stopped && !muted && performance.now() - asked < LATE)
            handle = start(b, a, options);
    });
    return {
        stop() {
            stopped = true;
            handle?.stop();
        },
    };
}
/* --- The attributes --- */
const GESTURES = ["pointerdown", "pointerup", "keydown", "touchend"];
function onGesture() {
    wake();
}
function onClick(e) {
    const target = e.target instanceof Element ? e.target : null;
    if (!target)
        return;
    // The toggle first: a toggle that also sounds is heard as it unmutes,
    // not as it mutes.
    if (target.closest(`[${TOGGLE}]`))
        setUiSoundMuted(!muted);
    const el = target.closest(`[${CLICK}]`);
    const name = el?.getAttribute(CLICK);
    if (name)
        playUiSound(name);
}
/* Over and out, for each marked element the pointer came into or left —
   an element and its marked ancestors, as mouseenter and mouseleave would
   have it. Only a mouse. */
function crossing(e, attr) {
    if (e.pointerType !== "mouse")
        return;
    const other = e.relatedTarget instanceof Node ? e.relatedTarget : null;
    let el = e.target instanceof Element ? e.target.closest(`[${attr}]`) : null;
    while (el) {
        if (!other || !el.contains(other)) {
            const name = el.getAttribute(attr);
            if (name)
                playUiSound(name);
        }
        el = el.parentElement?.closest(`[${attr}]`) ?? null;
    }
}
function onOver(e) {
    crossing(e, HOVER);
}
function onOut(e) {
    crossing(e, LEAVE);
}
/* Muted in another tab: this one follows. */
function onStorage(e) {
    if (e.key !== STORE)
        return;
    muted = e.newValue === "1";
    showMuted();
}
/* The page's sounds and listeners. Call it once; again, and the newest
   counts. Returns its cleanup: the listeners off, the sounds let go of. */
export function initUiSound(options = {}) {
    const self = {};
    live = self;
    const { base = CDN, sounds = {}, volume: v = 0.7 } = options;
    setUiSoundVolume(v);
    muted = readMuted();
    const urls = {};
    uiSoundNames.forEach((name) => (urls[name] = `${base}${name}.mp3`));
    Object.assign(urls, sounds);
    Object.entries(urls).forEach(([name, url]) => {
        if (!files.has(name))
            fetchSound(name, url);
    });
    if (audio)
        files.forEach((_, name) => void decode(name, audio));
    showMuted();
    GESTURES.forEach((type) => addEventListener(type, onGesture, { capture: true, passive: true }));
    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerover", onOver, true);
    document.addEventListener("pointerout", onOut, true);
    addEventListener("storage", onStorage);
    return () => {
        if (live !== self)
            return;
        live = null;
        GESTURES.forEach((type) => removeEventListener(type, onGesture, { capture: true }));
        document.removeEventListener("click", onClick, true);
        document.removeEventListener("pointerover", onOver, true);
        document.removeEventListener("pointerout", onOut, true);
        removeEventListener("storage", onStorage);
        if (audio)
            void audio.ctx.close();
        audio = null;
        ready = null;
        readyResolve = null;
        files.clear();
        buffers.clear();
        decoding.clear();
        warned.clear();
    };
}
/* --- The ratchet ---
   Poppr's carousel: a loop that runs faster the faster the carousel goes —
   dragged, or the page scrolled past it — comes in as it starts and fades
   out as it stops. Smoothed: half the new speed, half the last. */
export function ratchetSound(element, options = {}) {
    const { sound = "ratchet-1", minRate = 0.4, maxRate = 3, dragSpeed = 2.5, scrollSpeed = 4, dragFrom = 0.15, scrollFrom = 0.5, curve = 0.6, volume: v = 0.55, fadeIn = 80, fadeOut = 200, scroll = true, } = options;
    let dead = false;
    let near = false;
    let dragV = 0;
    let scrollV = 0;
    let lastDrag = 0;
    let lastScroll = 0;
    let lastY = scrollY;
    let lastT = performance.now();
    let timer = 0;
    let lastTick = performance.now();
    let loud = false;
    let source = null;
    let fade = null;
    let a = null;
    // Reduced motion: nothing runs — a ratchet that never sounds.
    if (reduced())
        return { drag() { }, destroy() { } };
    const rateFor = (speed, top) => minRate + (maxRate - minRate) * Math.pow(Math.min(speed / top, 1), curve);
    // The loop, started once the page may play and the sound is decoded:
    // silent, at rest, until it moves.
    void waitForAudio().then(async (got) => {
        const buffer = await decode(sound, got);
        if (dead || !buffer || audio !== got)
            return;
        a = got;
        fade = got.ctx.createGain();
        fade.gain.value = 0;
        source = got.ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.playbackRate.value = minRate;
        source.connect(fade).connect(got.master);
        source.start();
    });
    const silence = () => {
        dragV = 0;
        scrollV = 0;
        if (!a || !fade || !loud)
            return;
        loud = false;
        const t = a.ctx.currentTime;
        fade.gain.cancelScheduledValues(t);
        fade.gain.setTargetAtTime(0, t, fadeOut / 3000);
    };
    // A timer, not frames: frames stop in a hidden tab, and the loop would
    // run on at full speed there. Its fall by the time gone, not by the
    // frame — the same on a 60 Hz screen and a 120 Hz one.
    const tick = () => {
        timer = 0;
        if (dead || !a || !source || !fade)
            return;
        const now = performance.now();
        const gone = now - lastTick;
        lastTick = now;
        // No word for a while: that speed has gone — halved every 16ms.
        if (now - lastDrag > 100)
            dragV *= Math.pow(0.5, gone / 16);
        if (now - lastScroll > 150)
            scrollV = 0;
        const moving = dragV >= dragFrom || scrollV >= scrollFrom;
        const t = a.ctx.currentTime;
        source.playbackRate.setTargetAtTime(Math.max(rateFor(dragV, dragSpeed), rateFor(scrollV, scrollSpeed)), t, 0.05);
        if (moving && !loud) {
            loud = true;
            fade.gain.cancelScheduledValues(t);
            fade.gain.setTargetAtTime(v, t, fadeIn / 3000);
        }
        else if (!moving && loud) {
            loud = false;
            fade.gain.cancelScheduledValues(t);
            fade.gain.setTargetAtTime(0, t, fadeOut / 3000);
        }
        if (moving || dragV > 0.01)
            timer = window.setTimeout(tick, 16);
    };
    const run = () => {
        if (timer)
            return;
        lastTick = performance.now();
        timer = window.setTimeout(tick, 16);
    };
    // The tab hidden: quiet at once.
    const onVisibility = () => {
        if (document.visibilityState === "hidden")
            silence();
    };
    const onScroll = () => {
        const now = performance.now();
        const speed = Math.abs(scrollY - lastY) / Math.max(1, now - lastT);
        lastY = scrollY;
        lastT = now;
        if (!near)
            return;
        scrollV = speed * 0.4 + scrollV * 0.6;
        lastScroll = now;
        run();
    };
    const observer = typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((entries) => (near = entries[entries.length - 1].isIntersecting), {
            rootMargin: "300px 0px",
        });
    observer?.observe(element);
    if (scroll)
        addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return {
        drag(speed) {
            if (dead)
                return;
            dragV = Math.abs(speed) * 0.5 + dragV * 0.5;
            lastDrag = performance.now();
            run();
        },
        destroy() {
            if (dead)
                return;
            dead = true;
            if (timer)
                clearTimeout(timer);
            document.removeEventListener("visibilitychange", onVisibility);
            observer?.disconnect();
            removeEventListener("scroll", onScroll);
            try {
                source?.stop();
            }
            catch {
                // Not started.
            }
            source?.disconnect();
            fade?.disconnect();
        },
    };
}
