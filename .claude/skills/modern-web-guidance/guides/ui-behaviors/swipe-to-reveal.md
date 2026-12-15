# Swipe to reveal

Swipe-to-reveal slides a foreground row or content pane horizontally to expose hidden UI (e.g., contextual action buttons—*Pin*, *Mute*, *Archive*, *Delete*—or a secondary side menu) **without automatically activating any action**. The container snaps open to reveal interactive controls to inspect and activate, or swipes back to close.

> For a full-width swipe that immediately commits and dismisses an item past a threshold, see `swipe-to-remove` (via `npx -y modern-web-guidance@latest retrieve "swipe-to-remove"`). For a hidden header at the top of a vertical scroll container, see `pull-to-reveal` (via `npx -y modern-web-guidance@latest retrieve "pull-to-reveal"`).

## How to implement

Whether revealing action buttons on a list item or a side menu next to a scrollable pane, mechanics are identical. Wrap foreground content and hidden panel in an outer horizontal scroll container with **CSS Scroll Snap** (`scroll-snap-type: x mandatory`) and **`overscroll-behavior: chain`**. Native scrolling handles momentum, snapping, keyboard focus scrolling, and scroll chaining without JS gesture listeners.

### Step 1: Mark up the swipe wrapper, content, and revealed panel

Place foreground content first and revealed controls (action buttons or side menu) second in the `.SwipeReveal` scroll container. Content first in DOM order starts the container at scroll offset `0` with the panel hidden off-screen right. For each swipe action, include related content in its accessible name so people can tell controls apart.

```html
<!-- Example A: List item with revealable action buttons -->
<div class="SwipeReveal">
  <div class="SwipeReveal-content">
    <strong>Design review notes</strong>
    <p>Updated component specs for the Q3 release.</p>
    <button aria-label="Design review notes actions" aria-expanded="false">…</button>
  </div>
  <div class="SwipeReveal-panel" role="group" aria-label="Item actions">
    <button type="button" tabindex="-1">Pin</button>
    <button type="button" tabindex="-1">Archive</button>
    <button type="button" tabindex="-1">Delete</button>
  </div>
</div>

<!-- Example B: Scrollable content pane with a revealable side menu -->
<div class="SwipeReveal" role="region" aria-label="Document preview with swipeable side menu">
  <div class="SwipeReveal-content is-scrollable" tabindex="0">
    <h2>Article Preview</h2>
    <p>Scroll vertically through this pane, or swipe left to reveal the side menu...</p>
    <button aria-label="Article actions" aria-expanded="false">…</button>
  </div>
  <nav class="SwipeReveal-panel" aria-label="Contextual menu">
    <a href="#share" tabindex="-1">Share</a>
    <a href="#bookmark" tabindex="-1">Bookmark</a>
    <a href="#export" tabindex="-1">Export PDF</a>
  </nav>
</div>
```

### Step 2: Configure the horizontal snap container and `overscroll-behavior: chain`

An outer scroll wrapper created only for swipe-to-reveal becomes an intermediate scroller inside the document (or another parent scroll container).

The four `overscroll-behavior` keywords independently control whether excess scroll propagates to an ancestor scroll container (**scroll chaining**) and whether local overscroll affordances such as elastic rubber-band stretching or edge glow appear (**local boundary effect**):

| Value | Scroll Chaining (Propagates to Ancestor) | Local Boundary Effect (Rubber-band / Glow) | Role in Swipe-to-Reveal |
| :--- | :--- | :--- | :--- |
| `auto` | Yes | Yes | Default behavior; keep on inner content scrollers where normal bounce feedback is desired, but avoid on the outer swipe wrapper where it makes the menu bounce |
| `chain` | Yes | No | Use on the outer `.SwipeReveal` scroller so excess scroll chains into the parent scroller (such as the document) without the menu or action strip bouncing |
| `contain` | No | Yes | Traps scroll inside the container while still bouncing locally |
| `none` | No | No | Blocks both local bounce and scroll chaining to ancestors |

Make `.SwipeReveal` a two-column grid (`grid-template-columns: 100% max-content`) with `.SwipeReveal-content` snapping to `start` and `.SwipeReveal-panel` to `end`:

```css
.SwipeReveal {
  /* Column 1: full-width content. Column 2: auto-sized actions or side menu. */
  display: grid;
  grid-template-columns: 100% max-content;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;

  /* Prevent the swipe wrapper and revealed panel from bouncing locally while
     still chaining excess scroll into the parent scroller (the document). */
  overscroll-behavior: chain;
}

@media (prefers-reduced-motion: no-preference) {
  .SwipeReveal {
    scroll-behavior: smooth;
  }
}

.SwipeReveal-content {
  scroll-snap-align: start;
  scroll-initial-target: nearest;
  background: Canvas;
}

.SwipeReveal-content:focus-visible {
  outline: auto;
  outline-offset: -2px;
}

.SwipeReveal-content.is-scrollable {
  block-size: 20rem;
  overflow: auto;
  /* Keeps default `overscroll-behavior: auto` so the content pane retains
     its normal bounce effect while chaining horizontal swipes to `.SwipeReveal`. */
}

.SwipeReveal-panel {
  /* Snapping a trailing panel to `end` (or a leading panel to `start`) brings
     all controls fully into view while keeping the adjacent edge of the content visible. */
  scroll-snap-align: end;
  display: flex;

  &:first-child {
    scroll-snap-align: start;
  }
}
```

> To also reveal left (`inline-start`) controls with three columns (`grid-template-columns: max-content 100% max-content`) or two (`max-content 100%`), place the leading `.SwipeReveal-panel` before `.SwipeReveal-content`. Because `.SwipeReveal-content` has `scroll-initial-target: nearest`, the container initially rests on the content column, not the leading panel.

### Step 3: Reveal controls when trigger button is activated

Buttons/links in `.SwipeReveal-panel` are off-screen at rest and receive no focus by default (`tabindex="-1"`). When the user activates the corresponding trigger, reveal them: set their `tabindex` to `tabindex="0"` for focus and interaction, and set the trigger's `aria-expanded="true"`. When the user interacts with the trigger while controls are revealed, reverse these changes.

```js
for (const trigger of document.querySelectorAll('.SwipeReveal-content [aria-label$="actions"]')) {
  trigger.addEventListener('click', () => {
    const reveal = trigger.closest('.SwipeReveal');
    if (!reveal) return;

    const label = (trigger.getAttribute('aria-label') || '').toLowerCase();
    const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
    if (isExpanded) {
      if (label.includes('leading')) {
        let leadingScrollPanelWidth = reveal.querySelector('.SwipeReveal-panel').offsetWidth;
        reveal.scrollTo({
          left: leadingScrollPanelWidth,
          behavior: 'smooth',
        });
      } else if (label.includes('trailing')) {
        let leadingScrollPanelWidth = reveal.querySelector('.SwipeReveal-panel').offsetWidth;
        reveal.scrollTo({
          left: leadingScrollPanelWidth,
          behavior: 'smooth',
        });
      } else {
        reveal.scrollTo({
          left: 0,
          behavior: 'smooth',
        });
      }

      for (const actionButton of reveal.querySelectorAll('[aria-label$="actions"]')) {
        actionButton.setAttribute('aria-expanded', 'false');
      }
      setActionTabIndexes(reveal, false);
      return;
    }

    const panels = Array.from(reveal.querySelectorAll('.SwipeReveal-panel'));
    if (panels.length === 0) return;

    let targetScrollLeft = reveal.scrollWidth;

    if (label.includes('leading')) {
      targetScrollLeft = 0;
    } else if (label.includes('trailing')) {
      targetScrollLeft = reveal.scrollWidth;
    } else if (panels.length === 1) {
      targetScrollLeft = reveal.scrollWidth;
    } else {
      const content = reveal.querySelector('.SwipeReveal-content');
      const firstTrigger = content.querySelector('[aria-label$="actions"]');
      targetScrollLeft = trigger === firstTrigger ? 0 : reveal.scrollWidth;
    }

    reveal.scrollTo({
      left: targetScrollLeft,
      behavior: 'smooth',
    });

    for (const actionButton of reveal.querySelectorAll('[aria-label$="actions"]')) {
      actionButton.setAttribute('aria-expanded', actionButton === trigger ? 'true' : 'false');
    }
    setActionTabIndexes(reveal, true);
  });
}
```

Also use `scroll-snap-realtime-feedback` (via `npx -y modern-web-guidance@latest retrieve "scroll-snap-realtime-feedback"`) to keep accessibility state current if someone swipes open the content instead of using the button.

## Best practices and pitfalls

- DO use `scroll-snap-type: x mandatory`, not `proximity`; with `proximity`, a light swipe can leave action buttons or the side menu partially exposed at rest.
- DO set `overscroll-behavior: chain` on the outer `.SwipeReveal` scroller so scroll chains into the parent without the revealed menu or action strip bouncing.
- DO leave `overscroll-behavior: auto` (default) on inner scrollable content panes (`.SwipeReveal-content.is-scrollable`) for normal bounce while horizontal swipes chain to the outer scroller.
- DO implement revealed actions and menu items as real focusable DOM controls (`<button>`, `<a>`). When `.SwipeReveal-content` is focusable or contains focusable controls, pair a `focusin` listener with `event.target.matches(':focus-visible')` to call `scrollIntoView({ block: 'nearest', inline: 'start' })`, so tabbing back closes the side panel without affecting pointer interactions.
- DO NOT intercept `wheel`, `touchmove`, or `pointermove` in JavaScript to manually translate content or emulate scroll chaining. Main-thread interception blocks compositor-driven scrolling, breaks native momentum, and degrades responsiveness.

## Accessibility considerations

WCAG 2.5.1 Pointer Gestures requires functionality not be available solely through swiping. Visible buttons are an accessible alternative to activate the same functionality; they give people with disabilities, especially voice control users, a usable way to do so. Make each button at least 24×24 CSS pixels (WCAG 2.5.8 Target Size (Minimum)) and provide keyboard focus and operation.

Functionality can also be available elsewhere to meet 2.5.1. E.g., in an email app inbox, if swiping left favourites an email, a "Favourite email" button after navigating to the email suffices. With many repeated actions, this approach is less usable because people with disabilities spend more time reaching the alternative control. OS/browser features (e.g., long press on iOS) can also suffice but are often less discoverable than permanently visible buttons.

## Fallback

scroll-initial-target: Limited availability.
Supported: Chrome 133 (Feb 2025) and Edge 133 (Feb 2025).
Unsupported: Firefox and Safari.

When `.SwipeReveal` places `.SwipeReveal-panel` on the left (`inline-start`) before `.SwipeReveal-content`, browsers without `scroll-initial-target: nearest` render at offset `0` with the leading panel exposed.

If your Baseline target lacks `scroll-initial-target`, detect with `CSS.supports('scroll-initial-target', 'nearest')` and call `scrollTo()` with `behavior: 'instant'` on `load`, so leading-panel containers jump to `.SwipeReveal-content` without scrolling the page:


## Progressive enhancement

overscroll-behavior: Limited availability.
Supported: Chrome 144 (Jan 2026), Edge 144 (Jan 2026), and Firefox 150 (Apr 2026).
Unsupported: Safari.

Scroll snap: Widely available, Baseline since 2020-01-15.
Supported: Chrome 69 (Sep 2018), Edge 79 (Jan 2020), Firefox 68 (Jul 2019), and Safari 11 (Sep 2017).

scrollbar-width: Newly available, Baseline since 2024-12-11.
Supported: Chrome 121 (Jan 2024), Edge 121 (Jan 2024), Firefox 64 (Dec 2018), and Safari 18.2 (Dec 2024).

Treat `overscroll-behavior: chain` and `scrollbar-width: none` as progressive enhancements without JavaScript fallbacks:

- **Automatic CSS cascade fallback**: Initial `overscroll-behavior` is `auto`. Browsers not recognizing `chain` ignore `overscroll-behavior: chain` at parse time and keep `auto`. Since `auto` allows scroll chaining to ancestor scroll containers, the swipe gesture and parent scroll chaining work everywhere out of the box; supporting browsers suppress unwanted rubber-band bounce on the outer wrapper.
- **Overriding `contain` or `none`**: If a base stylesheet or utility class sets `overscroll-behavior: contain` or `none`, declare `overscroll-behavior: auto` immediately before `overscroll-behavior: chain`, so browsers without `chain` support still chain to the parent rather than trapping scroll.
- **Scrollbar hiding (`scrollbar-width: none`)**: Hiding the horizontal scrollbar is purely cosmetic; if an older engine ignores `scrollbar-width: none`, the container remains fully functional with a standard scrollbar.
