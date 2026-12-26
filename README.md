# Acvariu Interactiv (aquarium-game)

A small browser game: you steer a fish around an aquarium, eat the fish that
are smaller than you to grow, and avoid the bigger ones. Eat all 30 fish to
win. The UI text is in Romanian.

Built with Next.js 16 (App Router), React 19, p5.js and Tailwind CSS 3. The
game runs entirely in the browser; there is no backend and no environment
variables are needed.

## How it plays

- Move the mouse, or touch or drag a finger, inside the tank: your fish swims
  towards that point. It swims fast (8 pixels per frame, four times the
  fastest other fish) but does not jump there.
- A fish can eat another one only if it is more than 20% bigger.
- Every fish you eat adds 1 to the score and grows you by 10% of its size.
- Touching a fish that can eat you ends the game.
- The game stands still while the start or the help dialog is open and while
  the page is hidden (another tab, a minimised window).
- With "reduce motion" set in the operating system the scenery stops moving
  and dialogs appear without animation; the fish still swim.
- The button in the bottom-right corner of the tank switches between the
  p5.js canvas renderer ("grafică avansată") and a plain DOM/CSS renderer
  ("grafică simplă").

## Requirements

- Node.js 22.12 or newer (Next.js itself runs on 20.9+, but the test runner
  needs 22.12+)
- npm

## Getting started

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Scripts

| Command         | What it does                                 |
| --------------- | -------------------------------------------- |
| `npm run dev`   | Start the development server (Turbopack)     |
| `npm run build` | Create a production build                    |
| `npm start`     | Serve the production build                   |
| `npm run lint`  | Run ESLint                                   |
| `npm test`      | Run the unit tests (vitest)                  |
| `npx tsc --noEmit` | Type-check the project                    |

## Project layout

```
app/
  page.tsx, layout.tsx        Page shell
  lib/game.ts                 Game rules as pure functions (spawn, move, eat, game over)
  lib/utils.ts                Distance, size and orientation helpers
  lib/*.test.ts               Unit tests for the rules
  components/game/
    FishTank.tsx              Tank container: input handling, game loop, dialogs
    useGameState.ts           React hook around lib/game.ts
    P5FishTank.tsx            Loads p5.js on the client and feeds it the game state
    sketch-initializer.ts     p5 sketch setup
    renderers/sketch2D.ts     p5 drawing code
    AquariumBackground.tsx, PlayerFish.tsx, AiFish.tsx   DOM/CSS renderer
    usePageHidden.ts, usePrefersReducedMotion.ts   Browser state the game reacts to
    useSound.ts               Sound hooks (placeholders, no audio yet)
  components/ui/              shadcn/ui primitives (button, card, dialog)
public/manifest.json          Web app manifest
```

## Known limitations

- The fish is steered with a mouse or a finger only; the game cannot be
  played from the keyboard. The dialogs and buttons can.
- Sound effects are not implemented; `useSound` only logs to the console.
- The web manifest is present, but there is no service worker and no
  dedicated app icons, so the app is not installable as a PWA yet.
