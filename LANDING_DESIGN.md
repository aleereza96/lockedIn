# intenti landing website

Approved direction for the [v0.5 private beta](V0.5_CHECKLIST.md#6-prepare-beta-distribution). Combine the constellation from concept A with the Library story from concept B. A visitor should understand what intenti does, where their work will live and how to request access.

[Desktop mockup](design-plans/landing/desktop.png) · [Mobile mockup](design-plans/landing/mobile.png) · [Self-contained HTML prototype](design-plans/landing/index.html)

Download the HTML file and open it locally to explore the layout, section links and FAQ. Resize the window to compare layouts. The form sends nothing. Sign-in, downloads and support links are illustrative.

## The page follows one piece of work

1. **Map — “A quiet place for serious work.”** Show Typography selected in a small constellation. Explain how a topic leads to a focus session and a record of the work. Make **Request beta access** the primary action. **How it works** scrolls to Focus.
2. **Focus — “One topic. One stretch of time.”** Pair the Typography timer with a short explanation of capturing a stray thought without leaving a session.
3. **Library — “What did you figure out last time?”** Show a search for “contrast” across notes, braindumps and reflections. Use the actual Library interface to demonstrate returning to the original session or taking a Markdown copy.
4. **Progress — “See your weeks take shape.”** Show twelve weeks of daily focus. Explain that recorded time still counts when a long pause ends a session. Use a text label alongside the intensity scale.
5. **Platforms and privacy — “Where will you work?”** Compare local desktop storage and hosted browser or mobile storage before asking for an email. Explain offline limits, separate accounts and the absence of cross-device sync. Provide verified desktop downloads and mobile installation instructions when available.
6. **FAQ — “Before you join.”** Open the sync question by default. Cover mobile installation, standalone notes, Markdown export and beta pricing. Keep answers consistent with the [data ownership decisions](SYNC_ARCHITECTURE.md).
7. **Invitation — “Bring a topic you care about.”** Ask for an email address. Explain what happens next and preserve the address if submission fails. End with *Per laborem ad astra* and working privacy, feedback and help links.

## Layout and visual identity

Follow the [minimal celestial direction](VISUAL_IDENTITY.md). Use a near-black background, warm white serif headings, sans-serif body text, fine dividers and restrained violet accents. Keep the sky quiet and the topic labels legible. Reserve the constellation for the opening section. Use the product itself for the remaining illustrations.

On desktop, place the copy beside the Map, alternate text and visuals for Focus and Progress, and give the Library reader the full content width. On phones, lead with the invitation, stack the sections and use the mobile Library results screen. Keep the beta action visible in the compact header. Preserve access to all destinations through the page.

## Release handoff

Treat the Map and timer as concept illustrations. Check them against the shipping build before publication. Replace invitation placeholders with the actual beta flow and verify installation steps on each supported platform. Use synthetic data in screenshots. Track implementation, accessibility and live delivery in the [release checklist](V0.5_CHECKLIST.md#6-prepare-beta-distribution).

## Full-page references

![Desktop landing page with the Typography constellation and Library reader](design-plans/landing/desktop.png)

<details>
<summary>Mobile landing page</summary>

![Mobile landing page with stacked sections and Library search results](design-plans/landing/mobile.png)

</details>
