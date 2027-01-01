---
name: plain-words
description: Write or edit any words on the portfolio (pages, case studies, posts, captions, button labels, page descriptions) so they sound like Prince and not like AI. Use before writing or changing copy, and when asked to check the wording.
---

# Plain words

Write the way Prince would explain it to a friend. Say what the thing is or what happened, in full sentences.

## Don't write

- **Short dramatic sentences in a row.** "The page changes too. The cat is mine." "The plain dashboard won."
- **"Not this, but that".** "The model only picks, it never decides." "It isn't X. It's Y."
- **Groups of three for the rhythm.** List the things there really are, whether that's two or five.
- **A neat closing line** that sums up the paragraph or sounds like a quote.
- **Sales words and AI words.** `tests/plain-words.test.mjs` has the worst ones.
- **Em dashes, title case headings, "Oops!"**, or telling people to have fun.

## Do

- Say who did what: "I added a Listings / Plans toggle", not "the home was split".
- Join short sentences with "and", "so" or "because" when one leads to the other.
- Headings say what's under them: "The phone line", not "Not in the brief".
- If a line works without an adjective, leave the adjective out.

| Before | After |
|---|---|
| Drag the clay to shape it. The page changes too. The cat is mine. | I do pottery, so I built a wheel you can use in the browser. Drag the clay to change its shape. |
| Listings are what the app shows you. A plan is something you make. | I added a Listings / Plans toggle, so events are on one side and the plans you make with friends are on the other. |

## Never change

- Client quotes (`<Finding>` and `app/components/testimonials-data.ts`), even if they sound like AI.
- Numbers, names and results. Don't add any either. If something is missing, ask or leave a marked gap.
- The job title is "Design Engineer". No "sole", "solo" or "senior".
- GetSociable: seven interviews, and no tester names. Community Christmas: the Marmalade Trust team, and nobody else by name.

## Steps

1. Read the whole page first, so a fix doesn't repeat what's already there.
2. Rewrite, then read it out loud. If you wouldn't say it, change it.
3. Check every fact against the old text.
4. Run `npm test`. New wording waits for "merge it".
