# Design: showcase page (`site/`)

Covers the public page only. The application (`web/`) keeps its own tokens in `web/index.html`.

## World

Datacenter wayfinding: flat sign panels, thick rules, square corners, no shadows, no cards with icons.

## Colors

| Token | Value | Use |
|---|---|---|
| `--violet` | `#4a2fc4` | Hero panel |
| `--violet-deep` | `#33208c` | Board headers, rules panel |
| `--violet-light` | `#7855fa` | Rules over violet |
| `--green` | `#b0d235` | "Go" and "you are here" only |
| `--ink` | `#1c2023` | Bar, route, footer (matches the banner) |
| `--board` | `#eef0f4` | Directory ground |
| `--on-violet` | `#e4ddff` | Secondary text on violet |
| `--muted` | `#474b57` | Secondary text on light |

## Type

Overpass (highway-signage lineage, OFL, self-hosted): 900 for headings, 700 for labels, 400 for text. System monospace for file names and commands.

## Components

- Download sign: green block with drawn down arrow, green top rule.
- Route line: ring stations joined by a 6px line; dotted ring = optional step; green station = arrival.
- Directory board: violet header with scope, plain rows; hollow ring = unticked by default.
- Platform table: one link per row; the visitor's system is filled green.

## Motion

One moment: the route draws as it scrolls into view. Off with reduced motion.
