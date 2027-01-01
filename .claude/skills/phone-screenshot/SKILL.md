---
name: phone-screenshot
description: Clean a phone screenshot for a case study by removing the flat background around the device, then add it to the page without a second frame. Use whenever a mobile project image is added or replaced.
---

# Phone screenshot

The rules and the reasons are in `AGENTS.md`, under "Phone screenshots in case studies". This does the steps.

1. Clean it:

   ```bash
   node .claude/skills/phone-screenshot/clean.mjs in.png public/work/<project>/<name>.png
   ```

   It prints the new size. It also writes `<name>-check.png` in the system's temp folder, with the phone on white and on #121212.
2. Open the check picture. The corners must show the page colour, the side buttons must be there, and there must be no grey line around the phone. Desktop screenshots don't go through this.
3. Add it with the printed `width` and `height`: `<PhoneFrame>` for Ichie and GetSociable, `<CaseStudyImage plain>` for Community Christmas. No border, padding, background or rounding.
4. Look for private details in the screenshot (names, faces, emails, messages) and ask before using one that has any.
5. Run `npm test`. It checks the corners of every phone screenshot.
