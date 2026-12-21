# Accessibility

Target: [WCAG 2.2](https://www.w3.org/TR/WCAG22/) AA for every component. It covers the WCAG 2.1 AA that EN 301 549 requires ([European Commission](https://digital-strategy.ec.europa.eu/en/policies/web-accessibility)). The client is not a public body, so no accessibility statement is needed; the target stays (client decision).

## Requirements

**Table** ([APG grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/))

- `<table role="grid">` with full `aria-rowcount` / `aria-colcount` and `aria-rowindex` per row, since virtualization drops rows from the DOM. No explicit cell roles or `aria-readonly`.
- Headers sort on click, Enter or Space; `aria-sort` only on the primary column. The column menu also sorts, because VO+arrows reach the menu button, not the header.
- One tab stop (roving `tabindex`); arrows, Home/End, Ctrl+Home/End and PageUp/PageDown move focus, and the focused cell scrolls into view.
- Loading cells have hidden "Loading" text and `aria-busy`.
- The column menu changes width (Wider / Narrower ±50 px, Fit to content) for WCAG 2.5.7; the drag handle is `aria-hidden`.

**Search**

- Visible labels; checkboxes grouped in `<fieldset>` + `<legend>`.
- Count and progress in a `role="status"` region.
- Validation via `aria-describedby`, `aria-invalid` when too short.
- Help is a modal dialog; the disabled file selector uses native `disabled`.

**Other**

- The lens dropdown follows the APG menu button pattern.
- `ParquetGrid` / `ParquetLayout` tooltip data is also available as a table ("Show as table").
- Scrollable regions are named `<section>`s with `tabindex="0"`.
- Visible focus; text contrast ≥ 4.5:1.
- Targets ≥ 24×24 px or spaced per [2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html); targets nested in clickable elements always full size.
- Focus does not move when the table appears or the file changes (3.2.2).
- The page reflows and scrolls when small or zoomed (1.4.10).
- `ErrorBar` uses `role="alert"`; `<html lang="en">`, page title, logo `alt`.

**Client decisions**

- The header dot (≈ 2.3:1) carries no needed information, so 1.4.11 does not apply (2026-10-16).
- "Column menu" stays in the header reading, and column choice stays as checkboxes (2026-10-19).

## Verification

- `test/a11y.test.tsx` runs axe-core on the main UI states. jsdom misses contrast and scrollable regions, so also run axe in the browser after UI changes.
- The client runs the checklist below. Last full pass 2026-10-19; a re-check is open ([backlog.md](backlog.md)).

## Manual checklist (keyboard + VoiceOver, Safari on macOS)

VoiceOver on: Cmd+F5; VO = Ctrl+Option. Tab for keyboard, VO+arrows to read. Report failures with step, browser and what was read.

1. **Start**: title and heading "DNS TAPIR Sample Viewer"; VO+U lists the heading and landmarks main and search.
2. **File selector**: Tab reaches "Choose file, pop-up button"; changing file keeps focus and updates the table.
3. **Search form**: Tab order is field → Search → Help → Domain/Columns → label0–label9 (Columns mode) → Extended search, each read with its label.
4. **Validation**: `a` + Enter announces "Enter at least 2 characters." and the field is invalid.
5. **Columns**: Columns mode shows group "Columns"; unchecking label1 announces "Choose at least one column to search."
6. **Options changed**: ticking Extended search disables the file selector and shows "Options changed – press Search to update."
7. **Result**: `office` announces the match count without moving focus.
8. **Help**: opens with focus on its heading; Tab stays inside; Esc or Close returns focus to Help.
9. **Table, entering**: Tab from View lands on a cell; VoiceOver says "Table"; headers read once ("label0, Column menu"); rows as "Row N". Tab leaves the table.
10. **Table, keys**: Home/End, Ctrl+Home/End, PageUp/PageDown work; the focused cell stays visible.
11. **Sorting**: Enter or VO+Space on a header sorts; the column menu sorts too (current choice read as checked); "Sorted by label1, ascending" is announced; "Row number" announces file order.
12. **Column menu**: Tab to "Column menu", Enter opens, arrows move, Esc closes and returns focus.
13. **Resize**: Wider / Narrower / Fit to content work and return focus to the menu button; mouse drag still works.
14. **Lenses**: "View: …" opens the menu; Metadata toggles read expanded/collapsed; Layout and Grid scroll with arrows; "Show as table" has caption and headers.
15. **Zoom**: 200 % without overlap or clipping (1.4.4); 400 % / 320 px reflows (1.4.10).
16. **Focus**: every step shows a visible outline.
