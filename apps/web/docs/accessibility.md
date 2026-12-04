# Interface accessibility checks

The shared UI follows these baseline behaviors:

- Keyboard focus remains visibly outlined on inputs, textareas and selects after the global input reset. Native modal dialogs keep focus inside the dialog, restore the invoking control on close and lock background page scrolling. Pending dialog operations still prevent dismissal.
- Normal text uses design tokens with a minimum 4.5:1 contrast against the application's three opaque surfaces. Muted hints and placeholders were brightened, the violet accent was adjusted, primary buttons use the darker violet background with white labels, and destructive buttons use dark labels on red. Palette tests calculate WCAG relative luminance rather than comparing hardcoded color strings.
- Route changes are announced by Nuxt's route announcer. Session child navigation marks the current page. The recovery banner announces session state without placing its per-second timer in a live region.
- Music disclosure, recovery links and topic-progress links have at least 44px target height. Native select text uses 16px sizing to avoid forced mobile zoom. Topic reflection snippets wrap long content.
- The reduced-motion media query suppresses nonessential CSS animation and transitions. Map fit/reveal operations already use zero-duration movement.

Tailwind remains the styling system. The small global stylesheet handles cross-screen focus, color tokens and reduced-motion behavior; feature components do not add large scoped styles.

Browser verification covered history pagination/search and reopening saved notes, persisted profile/preferences, unsaved-change cancellation with Escape, keyboard input outlines, a working skip link, and progress/settings at 390px without horizontal overflow. Additional checks should include keyboard navigation through the main navigation and dialogs, Escape/cancel focus restoration, narrow screens, long user text, history pagination and settings unsaved-change confirmation. These require real browser verification in addition to type, lint and palette tests. They do not establish a full WCAG conformance certification.
