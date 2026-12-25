---
name: Scoluna
description: A welcoming moonlit world of growing learning adventures, starting with maths.
colors:
  ink: '#172555'
  ground: '#edf7fb'
  cream: '#fffdf5'
  primary: '#c91860'
  muted: '#4c6079'
  focus: '#1746ab'
  success-ground: '#dfefe3'
  warm-ground: '#fff1cb'
typography:
  body:
    fontFamily: Fredoka, Trebuchet MS, sans-serif
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  display:
    fontFamily: Fredoka, Trebuchet MS, sans-serif
    fontSize: clamp(30px, 4vw, 48px)
    fontWeight: 600
    lineHeight: 1.15
rounded:
  surface: 16px
  panel: 24px
  button: 30px
spacing:
  small: 8px
  medium: 16px
  large: 24px
  section: 40px
components:
  button-primary:
    backgroundColor: '{colors.primary}'
    textColor: '#ffffff'
    rounded: '{rounded.button}'
    padding: 15px 24px
  button-secondary:
    backgroundColor: '#ffffff'
    textColor: '{colors.ink}'
    rounded: '{rounded.button}'
    padding: 15px 24px
  content-status:
    textColor: '{colors.ink}'
---

# Scoluna design

The logo, its colours and its rules are in [docs/brand.md](docs/brand.md).

## Overview

Scoluna is a calm, welcoming moonlit world for children's growing learning adventures, starting with maths. Preserve the approved illustrated direction: the treasure dragons under the night sky, and the blonde fairy with blue-grey eyes, pale mint leaf dress, gold slippers, translucent wings, golden star wand, friendly rounded Fredoka lettering, blue text, cream/pastel surfaces and pink next actions.

The main illustration is [the treasure dragons](public/images/treasure-dragons.webp): a red and a blue dragon, a rabbit and an open chest under a crescent moon. The start screen, the Games page, the completion screen and sign-in use it. It replaced [the older fairyland illustration](public/images/feenland.webp) in December 2026, which stays the reference for the fairy. The fairy is modelled on the owner's daughter: light golden-blonde hair, blue-grey eyes, a pale mint dress and gold shoes. New poses must preserve hair color, eye color, the mint leaf outfit, gold slippers, wing construction, wand and proportions. Helpful pointing, a welcoming wave and a gentle celebration are suitable future variants; avoid changing the character between screens. Never use expression or motion alone to communicate success or a gate.

## Colors

CSS tokens live on `:root` in `packages/ui/styles/tokens.css`, compiled from `packages/ui/tokens.json` (the `@feenland/ui` design system); the frontmatter records their values. Ink is the default foreground, muted blue is supporting copy, pale blue is the page, cream is a grouping surface. Pink is the primary next action. Pale green supports earned/caught-up messages; warm yellow supports the current recommendation and the explicit demo notice. Focus uses a 3px blue outline with a 5px offset.

World-specific colors and mathematical emblems belong to catalog configuration: Missing Number uses warm yellow, Number Magic green, Power of Ten blue, Subtraction mauve, Big Numbers peach, Math Master lavender. All keep ink text; colors supplement names, icons and labels. Test actual foreground/background pairs at WCAG AA: 4.5:1 body and 3:1 large text.

## Typography

Use local Fredoka 400/600. Display headings use 30–48px with 1.15 line height; section headings 26–30px; item titles 23–26px; ordinary copy 16px/1.6; state labels 14px/1.4. Home retains its established larger wordmark composition. Keep body measures around 65–75 characters and instructions shorter. Allow wrapping, including long German and French strings; no fixed text heights or truncation of instructions.

## Layout

Phone screens use a vertical path and full-width actions. Tablet screens use two-column choices and split intros where legible. Desktop screens constrain content to 1180–1320px and use wider chapter/level arrangements rather than enlarging phone controls. Home remains a split hero with a horizontal achievement group on wide screens; Settings places preferences beside explanatory sections.

Use 8/16/24/40px spacing tokens, typically 20px phone page gutters and 40px wider gutters. Surfaces use 24–28px inner padding. No fixed whole-screen heights. Short landscape views reduce illustration height; system safe-area insets pad the body. Navigation restores scroll positions and chapter/level anchors.

The actual validation matrix is recorded in [verification](docs/history/verification.md): 320, 375, 393, 768, 820, 1024, 1180, 1366, 1440 and 1920px widths, plus 852×393 and 568×320 landscape, with all four languages. Test overflow, keyboard focus and text growth on changed screens.

## Elevation & Depth

Destination and path surfaces are flat. Existing primary actions use a soft offset shadow (`0 6px 16px #b722511c`); secondary actions use `0 4px 15px #214d5a0a`. Native modal previews use a dark translucent backdrop, never nested modal panels. Keep illustration readable and avoid extra floating decoration around learning choices.

## Shapes

Use 16px destination/path surfaces, 24px panels/dialogs, and 30px action pills. Smaller controls remain at least 44×44px; primary actions are at least 56px tall. The fairyland hero may keep its existing organic top corners. Number emblems are subject content, not replacements for the SVG icon system.

## Components

Buttons use shared `.button`, `.primary` and `.secondary` styles. Links navigate; buttons open dialogs, choose a language or submit a demo result. Keep the primary next step prominent; secondary actions return or explore alternatives. Hover raises buttons by 2px; keyboard focus is visible. No hover/drag-only behavior.

Nothing in the catalog is locked, so there is no locked state and no unlock dialog. Level cards on the hub show two things from progress: a `StarRating` (three star slots, the earned ones filled, announced as "n of 3 stars") and a short status (Mastery earned, or Completed). The recommended level carries a "Your next step" badge in the world's colour. A level card is one link; the whole card is the tap target and ends in a pink play button.

Home cards and hub sections render keyed catalog configuration, with icons and text before action links. A current Completed state is distinct from a permanently earned chapter award. Earned markers use saved IDs; Home uses semantic `dl`/`dt`/`dd` cumulative counts. Never invent stars or use a whole-game fraction/percentage. Completion displays supplied results and only awarded stars; demo results and chapter awards are explicitly labeled and stored separately.

The shared header is a pill with Home, Games and an unobtrusive Settings gear; on narrow phones the wordmark collapses to its logo and Home to its icon. Inside a game the shared `GameHeader` replaces it: an All games link back to that game's section of the hub, the title, and an optional sound toggle. Links back from games and completion carry chapter/level anchors; Settings retains a validated local return destination. Language buttons use native language names and `aria-pressed`, and update the document language immediately. No unsupported audio switches or destructive actions are shown.

## Do's and Don'ts

Use English, German, Spanish and French message keys for every player-facing string, including previews, prerequisites, result feedback and statuses. Keep content IDs independent of language. Respect the system reduced-motion preference: all authored transitions/animations become zero-duration. Current completion uses restrained static celebration rather than mandatory animation.

The player's avatar is the hero: the market, the room, the piggy bank and the race draw it (`ui-avatar` in 2D, the creature kit in `shared/three/hero` in 3D) in the player's colours, and text names the player or, with no name, talks to the child. Lumi (the fairy in mint and gold) is the look when there is no player. Never guess a child's gender: without one, gendered lines use "you".

Use the same fairy and authored SVG icons; keep actions touch-friendly and focusable. Preserve earned IDs as content grows. Do not imply a permanent world ending, fabricate learning rewards, lock a game or level behind progress, or rely on color alone.
