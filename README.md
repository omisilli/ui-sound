# ui-sound

Short interface sounds from HTML attributes — a click, a hover, a menu
opening and closing, a carousel's ratchet that runs with its speed.
Played with the Web Audio API: loaded and decoded once, one volume and one
mute switch for the whole page, silent until the visitor's first touch.
Zero dependencies, framework-agnostic.

- **Sounds from attributes** — on a click, as the pointer comes over an
  element, as it leaves (hover and leave only with a mouse).
- **Sounds from code** — a menu opening and closing, an accordion.
- **A ratchet** — a loop under a carousel that runs faster as it is
  dragged or scrolled faster, and fades out as it stops.
- **A mute switch** — one button silences them all; remembered in this
  browser, followed by every open tab.

The sounds: seventeen, Poppr's ([poppr.be](https://poppr.be)), used with
permission — see [LICENSE](LICENSE).

```sh
npm install @plusguard/ui-sound
```

## Quick start

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@plusguard/ui-sound@1.0.1/index.css" />

<a href="/contact" data-pg-ui-sound-hover="click-3" data-pg-ui-sound-click="drop-1">Contact</a>
<button type="button" data-pg-ui-sound-toggle>Sound</button>

<script type="module">
    import { initUiSound } from "https://cdn.jsdelivr.net/npm/@plusguard/ui-sound@1.0.1/dist/index.js";
    initUiSound();
</script>
```

`initUiSound()` once for the page: it fetches the sounds and listens on
the document — elements added later (by React, say) sound with nothing
to call.

Browsers let a page play sound only after the visitor has touched it — a
click, a tap, a key. Until then nothing plays; the first touch wakes it,
and a sound asked for in that touch still plays.

## The attributes

| Attribute | Plays |
| --- | --- |
| `data-pg-ui-sound-click="name"` | on a click (or Enter / Space on a button) |
| `data-pg-ui-sound-hover="name"` | as the mouse comes over the element |
| `data-pg-ui-sound-leave="name"` | as the mouse leaves it |
| `data-pg-ui-sound-toggle` | — mutes and unmutes every sound |

Hover and leave are the element's, as `mouseenter` and `mouseleave`: moving
between its children plays nothing. Nested marked elements each play their
own. A click plays the innermost marked element's sound.

A toggle may also carry a click sound — heard as it unmutes, not as it
mutes.

## The sounds

Where poppr.be plays each — **hover** as the mouse comes over, **leave**
as it goes, **click**, or **code**, played by a script:

| Name | On poppr.be |
| --- | --- |
| `bubble-1` | code: the menu opens; a page is left; a pop-up opens |
| `bubble-1-reverse` | code: the menu closes; the next page has come; the pop-up closes |
| `bubble-2` | leave: the round “scroll down” button; the round back button |
| `bubble-2-reverse` | hover: the same two round buttons |
| `bubble-3` | code: an accordion opens |
| `bubble-3-reverse` | code: an accordion closes · hover: filled buttons, the arrow (submit) button, social icons |
| `click-1` | — not used |
| `click-2` | — not used |
| `click-2-reverse` | hover: the menu's items |
| `click-3` | hover: the menu button, insight cards, “Continue reading” links, the e-mail and street address |
| `click-4` | hover: outlined buttons, the phone number |
| `click-5` | — not used |
| `drop-1` | click: the e-mail, phone and street address; “View this case”; “Summarize with…”, “Copy as markdown” |
| `drop-2` | click: the arrow button, “Send your enquiry” · hover: projects on Work, case links on Solutions |
| `ratchet-1` | code: the carousels' loop (4.3 s) |
| `thump-1` | click: the owl in the footer |
| `thump-2` | — not used |

`uiSoundNames` lists them. The example plays each, its uses beside it.

## From code

```js
import { playUiSound } from "@plusguard/ui-sound";

menuButton.addEventListener("click", () => {
    menu.toggleAttribute("data-open");
    playUiSound(menu.hasAttribute("data-open") ? "bubble-1" : "bubble-1-reverse");
});

details.addEventListener("toggle", () => playUiSound(details.open ? "bubble-3" : "bubble-3-reverse"));
```

```ts
playUiSound(name: string, options?: { volume?: number; rate?: number; delay?: number }): { stop(): void } | null
```

| Option | Default | |
| --- | --- | --- |
| `volume` | `1` | 0–1, times the page's volume |
| `rate` | `1` | playback speed — 2 is an octave up and twice as fast |
| `delay` | `0` | milliseconds to wait |

Returns `null` when muted, before the first touch, or for a name it does
not know (warned in the console once).

## The ratchet

```js
import { ratchetSound } from "@plusguard/ui-sound";

const ratchet = ratchetSound(carousel);
// as it is dragged — its speed, pixels a millisecond:
ratchet.drag(Math.abs(dx) / dt);
// gone:
ratchet.destroy();
```

A loop that runs faster the faster the carousel goes — dragged, or the
page scrolled past it (while it is within 300px of the screen) — comes in
as it starts and fades out as it stops. Off under `prefers-reduced-motion`.

| Option | Default | |
| --- | --- | --- |
| `sound` | `"ratchet-1"` | the loop |
| `minRate`, `maxRate` | `0.4`, `3` | its playback speed at rest and at full speed |
| `dragSpeed`, `scrollSpeed` | `2.5`, `4` | the speed (px/ms) at which it runs fastest |
| `dragFrom`, `scrollFrom` | `0.15`, `0.5` | below this (px/ms) it falls quiet |
| `curve` | `0.6` | under 1, it climbs quickly at first |
| `volume` | `0.55` | 0–1 |
| `fadeIn`, `fadeOut` | `80`, `200` | milliseconds |
| `scroll` | `true` | the page's scroll moves it too |

## Muting

```js
import { setUiSoundMuted, isUiSoundMuted, setUiSoundVolume } from "@plusguard/ui-sound";

setUiSoundMuted(true);
isUiSoundMuted(); // true
setUiSoundVolume(0.5); // the page's volume, 0–1
```

Muted, nothing plays — the ratchet included. It is remembered in this
browser (`localStorage`, key `pg-ui-sound-muted`): the next page and the
next visit stay quiet, and other open tabs follow at once.

For your icons:

| | Muted | Not muted |
| --- | --- | --- |
| `<html>` | `data-pg-ui-sound-muted` | — |
| each `[data-pg-ui-sound-toggle]` | `aria-pressed="true"` | `aria-pressed="false"` |

```css
.sound .off,
html[data-pg-ui-sound-muted] .sound .on {
    display: none;
}
html[data-pg-ui-sound-muted] .sound .off {
    display: inline;
}
```

## Options

```ts
initUiSound(options?: { base?: string; sounds?: { [name: string]: string }; volume?: number }): () => void
```

| Option | Default | |
| --- | --- | --- |
| `base` | this release's `sounds/` on jsDelivr | the folder the sounds are in, ending in `/` |
| `sounds` | — | sounds of your own, or another file for one of these: name → URL |
| `volume` | `0.7` | the page's volume, 0–1 |

```js
// The files from your own server — copied from node_modules/@plusguard/ui-sound/sounds/:
initUiSound({ base: "/sounds/ui/" });

// A sound of your own:
initUiSound({ sounds: { pop: "/sounds/pop.mp3" } });
```

Returns its cleanup: the listeners off, the sounds let go of. Called
again, the newest call counts — an older one's cleanup does nothing.

### React

```jsx
useEffect(() => initUiSound(), []);
```

```jsx
useEffect(() => {
    const ratchet = ratchetSound(ref.current);
    return () => ratchet.destroy();
}, []);
```

## Example

[`examples/static/index.html`](examples/static/index.html) — every sound
with where poppr.be plays it, elements bound as on poppr.be, an accordion, a menu, a dragged
carousel and the mute switch. Opens by double-clicking.

[`examples/react/Example.tsx`](examples/react/Example.tsx) — the same page,
as components for Next (App Router): the start for the root layout, the mute
switch, the volume, every sound, poppr.be's elements, an accordion, the
dragged carousel and the menu.

## In practice, with our other packages

The same page once more, the way we would build it on a site — start from
this one: [`examples/in-practice/static`](examples/in-practice/static/index.html),
[`examples/in-practice/react`](examples/in-practice/react/Example.tsx), and
the look they share, [`example.css`](examples/in-practice/example.css).

| Package | What it does there |
| --- | --- |
| `skeleton` | Grey before the data — the table, the cards, the questions, the projects — each the size of the real one |
| `loading-progress` | The line along the top, until nothing on the page is `aria-busy` |
| `target-functions` | Opens and closes the menu: the page still, Escape, and the focus in and back |
| `slider` | The carousel: Swiper from 64rem, a finger's own scroll under it |
| `anchor` | "Scroll down" |
| `scrollbar`, Lenis | The page's scroll and its bar; both step aside while the menu is open |

- **What comes later sounds too.** The table, the cards and the questions
  are fetched after the page. Their attributes sound the moment they are
  there: ui-sound listens on the document, so there is nothing to call again.
- **A menu another script opens.** `target-functions` writes
  `data-pg-target-active`; the sound listens to that alone — so it plays
  whoever closes the menu: the button, a link, Escape.

  ```js
  const isOpen = () => menu.getAttribute("data-pg-target-active") === "true";
  let was = isOpen();
  new MutationObserver(() => {
      if (isOpen() === was) return;
      was = !was;
      playUiSound(was ? "bubble-1" : "bubble-1-reverse");
  }).observe(menu, { attributeFilter: ["data-pg-target-active"] });
  ```

- **Questions that are not there yet.** A `<details>` element's `toggle` does
  not bubble; caught on the way down, one listener on the box is enough:

  ```js
  faq.addEventListener("toggle", (e) => playUiSound(e.target.open ? "bubble-3" : "bubble-3-reverse"), true);
  ```

- **The ratchet, whoever moves the row.** Swiper under the mouse, Swiper
  gliding to its place, a finger in the browser's own scroll: rather than
  listening to each, the page reads where the first slide is, a frame at a
  time and only while the row moves, and tells `ratchet.drag()` its speed.
  What wakes it: `pointerdown`, `transitionrun`, and `scroll` caught on the way
  down. The whole of it is in the examples, some forty lines.

Lenis and our bar are recommended, not needed: `?lenis=0`, `?bar=0`. The page
stands on the skeleton every site of ours has — the page in `.pg-bodyUp`, the
footer in `.pg-bodyDown`, both in `.pg-body`.

The box at the top left is the example's, not the page's: how long the
made-up server takes, from 0 to 5 seconds. On a site, leave out its files —
`demo.css`, `static/demo.js` and `react/DemoWait.tsx`.

## License

The code: MIT. The sounds in `sounds/`: © Poppr, used with permission —
they may be played on sites that use this package; ask Poppr before using
them elsewhere. See [LICENSE](LICENSE).
