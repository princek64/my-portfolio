# AI decisions

Decisions in this file are already made. Follow them when the task touches the same area. Do not ask first.

## How we work

- **Checking.** Test what you changed, once. Run the full tests once at the end. No benchmarks, before and after comparisons or repeat runs unless asked. Go deep only for risky work: upgrades, caching, anything that could take the site down or lose data.
- **Visual work.** Build your own pick on a preview link, and hand over the other options at the same time (an interactive mock with two or three versions) so they can be compared. Say which one you would choose and why.
- **Merging to main.** Bug fixes, new Pexels photos and tests can go live once the tests and the build pass. Say so afterwards. Anything that changes how the site looks or reads waits for "merge it".
- **Scope.** Do what was asked. List anything else worth doing at the end and leave it alone.
- **Safari.** Only Chromium is available to test in. After a visual or touch change, name the one or two things to look at on an iPhone.
- **Words.** Anything a visitor reads follows `.claude/skills/plain-words/SKILL.md`. No AI-sounding wording.
- **Changing words.** Show the new wording in chat and wait for a yes before editing the page. Give one line you would pick and at most one other, not a long list.
- **Prince's own words.** When Prince says how a line should go, use that wording and only tidy the grammar. If the idea is general, keep it general. Do not add details, examples or reasons Prince did not give, even when they are true and in a case study.
- **Results and CV lines.** Write one full, plain sentence, like a normal designer CV. No bare labels ("Result: 336 events"), no "the brief expected", no visit counts.
- **Facts.** Never invent numbers, quotes or outcomes in case studies. Ask, or leave a marked gap.

## Phone screenshots in case studies

Mobile case-study images must be the device only. No matte, padding, coloured canvas, or border outside the phone bezel.

Screenshots exported from a browser device frame or a design tool usually include a flat background around the phone. The shots cleaned in October 2026 used a solid `#2C2C2C` (`rgb(44, 44, 44)`) canvas, with the iPhone bezel and side buttons inside it. That canvas showed up in the portfolio as extra space and a second colour around the phone. `PhoneFrame` used to add another rounded border and padding on top of that. Both are wrong. The bezel is the frame.

When you add or replace a project image that is a phone screenshot, clean it before it is committed. Do this for every new mobile shot, including replacements of existing ones.

1. Open the PNG and read the corner colour. That is the matte.
2. Flood-fill from every edge. A pixel is matte when it is still connected to the edge and its L1 distance from the corner colour is 28 or less (`|r| + |g| + |b|`).
3. Make the matte fully transparent.
4. Feather only the one-pixel fringe where the bezel meets the matte, so the edge anti-aliases onto the page instead of leaving a hard step. Do not eat into the bezel highlight.
5. Trim to the bounding box of pixels that are still visible. Keep the side buttons. Do not crop inside the bezel, and do not remove browser chrome that sits inside the phone screen.
6. Save a PNG with an alpha channel. Current cleaned shots are 802×1626. If a new export crops to a different size, use that size.
7. Check the result on white and on `#121212`. Corners must show the page background. There must be no gray rectangle and no extra outline.

Then wire it up without a second frame:

- Ichie and GetSociable use `PhoneFrame`. It renders the image only: `h-auto w-full max-w-[280px]`, no border and no padding. Pass `width` and `height` that match the cropped file. The defaults are 802 and 1626.
- Community Christmas mobile shots use `CaseStudyImage` with `plain`, so they also have no border. Set `width` and `height` to the cropped size.
- Do not add `rounded-*`, `border`, `p-*`, or a background behind these images. A rounded wrapper clips the bezel and brings the extra frame back.
- Desktop and web screenshots are not device frames. Do not run this crop on them.
