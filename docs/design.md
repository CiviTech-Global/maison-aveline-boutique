# Design

## One idea

The shop is its own name. NOIRÉ is built as five black towers; the light comes through the O; you scroll through it into a red room. Everything after that uses the same parts: black walls, a white room for looking at clothes, steel for objects.

**The accent is the only red mark.** The slanted stroke over the É (59.6 degrees, `--lean`) is the menu sign, the button sweep, the page change, the star in a rating, the open and closed sign on a fold, and the edge that wipes between campaigns. If something new needs an ornament, it is that stroke or nothing.

## Colour

| Theme | Class | Used for |
| --- | --- | --- |
| Obsidian | default | Most pages, galleries, the menu |
| White | `.light` | The new arrivals wall, buying panels, bag, search, checkout, help |
| Crimson | `.crimson` | One statement per page at most |
| Brushed silver | `.steel` | Behind anything in 3D |

A theme only sets variables, so any component works inside any of them.

## Type

- **League Gothic**, uppercase, for anything loud. Its width axis (75 to 100%) is what moves in the homepage statement and on the menu.
- **Archivo** for everything you need to read or press. Expanded for buttons.
- **Bodoni Moda italic** for one quiet line next to something loud.

## Photographs

`studio/grade.mjs` gives all of them one look: red stays, every other colour moves toward silver and black. It changes colour only, never a face, a body or a garment.

## Rules

- No invented designers, logos, ratings, sales counts or stock.
- Buying stays plain. Effects live in the homepage, the galleries and the menu, never in the buying panel or the checkout.
- Nothing important is said only by motion, hover or colour.
