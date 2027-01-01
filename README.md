# Price

Guess the price of literally anything. Play it at https://nicolasgarzione.github.io/price/

It is a TypeScript page with no framework, with the scoreboard and each day's five on a Cloudflare Worker (`server/`).

- `src/rules.ts`: scoring, keypad, wording and share text, with no page code, so the server can reuse it. `SECONDS` is the timer
- `src/items.ts`: the first two days only. Later items must never go in the page's code
- `bank/` (private, never publish): not in this repository, because it holds future answers, so the server and its tests won't build without it. `items.json` is every item, `plan.json` says which go on which day, `days.json` is what the server hands out
- `review/`: Keep/Reject page (`npm run review`), `check.mjs` validator, `sources.py` link checker, `schedule.mjs` puts kept items on days

To add days: edit `bank/plan.json`, run `node review/schedule.mjs`, run the tests, then `npx wrangler deploy` in `server/`. The page itself doesn't need publishing again.

```
npm run phone    # build and serve on the home wifi, port 5200
npm run dev      # the same port, reloading as you edit
npm test         # rules
node test/play.mjs http://localhost:5200/ /tmp [webkit]   # full playthroughs; webkit is Safari's engine
```

## Copyright

© 2026 Nicolas Garzione. All rights reserved. This is not open source: please don’t copy, host or sell it. See [LICENSE](LICENSE).
