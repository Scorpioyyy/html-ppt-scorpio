# CLAUDE.md

Guidance for Claude Code when working on this deck. Built with the html-ppt-scorpio skill: its SKILL.md and references/ hold the general standards; this file only records what is specific to this deck. Keep it current whenever slides change.

## What this is

「{{TITLE}}」: a static HTML deck (`index.html`) for <occasion, audience, length in minutes, date>. Audience background: <what they know / don't know>.

No build step and no CDN: KaTeX, fonts and scripts are all in `assets/`, so the deck works offline. Open `index.html` directly; to move it, copy the whole folder.

## Files

- `index.html` — all slides and speaker notes. `style.css` — skill styles plus a block at the end for this deck.
- `assets/figs.js` — static figures, one function per `<svg id>`. `assets/demos.js` — interactive slides. `assets/cover-fx.js` — cover animation.
- `<name>.pdf` — exported PDF (file name chosen by the author; overwrite when re-exporting, no copies).

Keep screenshots, scripts and other working files out of this folder.

## Slides

「Clicks」 is the number of reveal steps (`data-step`).

| # | Slide | Clicks | Notes for editing |
|---|---|---|---|
| 1 | 封面 | 0 | |

## Conventions specific to this deck

**Notation.** <symbols and what they always mean>. **Vocabulary.** <terms fixed by the author, e.g. one translation used everywhere>. **Colors.** <concept → --c1…--c6>.

## Speaker notes

Planned total <x> minutes (estimate, not rehearsed).

## Exporting

`python <skill>/scripts/export_pdf.py . <name>.pdf`. Slides with several PDF pages are declared with `data-pdf` on their `<section>`.

## Sources

<where facts and numbers come from; which are computed here and how>
