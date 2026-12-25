<script setup lang="ts">
definePageMeta({ layout: false })
useSeoMeta({
  title: 'intenti — A quiet place for serious work',
  description:
    'Plan focused work by topic and search notes, thoughts and reflections across sessions. Request an invitation to the private beta.',
})
const release = useRuntimeConfig().public.desktopRelease
const downloads = computed(() => {
  try {
    const url = new URL(release)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : ''
  } catch { return '' }
})
const installOpen = ref(false)
function showFeedback() {
  const panel = document.querySelector<HTMLDetailsElement>('#feedback')
  if (panel) panel.open = true
}
const shades = ['#22232d', '#3e3358', '#695295', '#9b79db', '#c9a9ff']
const sample = Array.from(
  { length: 84 },
  (_, i) => shades[i % 7 > 4 ? 0 : (i * 23 + i * i * 7 + Math.floor(i / 7)) % 5],
)
</script>
<template>
  <main class="landing">
    <article>
      <header>
        <b
          ><svg width="34" height="26" viewBox="0 0 34 26">
            <path d="M4 21L16 5L29 14" fill="none" stroke="#ab99db" />
            <g fill="#ffefd8">
              <circle cx="4" cy="21" r="2" />
              <circle cx="16" cy="5" r="3" />
              <circle cx="29" cy="14" r="2" />
            </g></svg
          >intenti</b
        >
        <nav>
          <a href="#focus">How it works</a><a href="#library">Library</a><a href="#devices">Platforms</a
          ><a href="#faq">FAQ</a>
        </nav>
        <nav><NuxtLink to="/auth/login">Sign in</NuxtLink><a href="#beta">Join the beta</a></nav>
      </header>
      <section class="hero row">
        <div>
          <small>INTENTI / PRIVATE BETA</small>
          <h1>A quiet place<br />for <em>serious work.</em></h1>
          <p>
            Choose a topic, start a focus session and keep your notes close. When you come back, find exactly
            where you left off.
          </p>
          <div class="hero-actions">
            <a class="btn" href="#beta">Request beta access ↗</a><a href="#focus">How it works ↓</a>
          </div>
        </div>
        <div class="sky">
          <img
            class="topics"
            src="/landing/topics.svg"
            width="660"
            height="540"
            alt="Illustration of Typography connected to Design, Grid systems and Web design"
          />
          <div class="tip">12h 40m · 18 sessions<br /><span>Typography</span></div>
        </div>
      </section>
      <section id="focus" class="row">
        <div class="timer">
          <small>TYPOGRAPHY / FOCUS</small>
          <div class="clock">17:04</div>
          <div class="muted">25 min target · In progress</div>
        </div>
        <div>
          <small>01 / FOCUS</small>
          <h2>One topic.<br />One stretch of time.</h2>
          <p>
            Each star on your map is a topic. Pick Typography, set a timer and get to work. When a stray thought
            comes up, jot it down without leaving the session.
          </p>
          <a class="link" href="#library">See where your notes go ↓</a>
        </div>
      </section>
      <section id="library" class="lib">
        <small>02 / LIBRARY</small>
        <h2>What did you <em>figure out</em> last time?</h2>
        <p>
          Search “contrast” to find a note, a passing thought or a reflection across sessions. Open the original
          session or take a Markdown copy with you.
        </p>
        <picture
          ><source media="(max-width:800px)" srcset="/landing/mobile.png" />
          <img
            loading="lazy"
            src="/landing/desktop.png"
            alt="Library search for contrast finds a Typography note, a saved thought and a reflection"
        /></picture>
      </section>
      <section class="row">
        <div>
          <small>03 / PROGRESS</small>
          <h2>See your weeks<br />take shape.</h2>
          <p>
            Look back at twelve weeks of focus. Even when a long pause ends a session, the time you spent
            working still counts.
          </p>
        </div>
        <div
          class="graph"
          role="img"
          aria-label="Example of twelve weeks of daily focus with lighter squares for more time spent"
        >
          Daily focus <span class="muted">Last 12 weeks</span>
          <div class="cells" aria-hidden="true">
            <i v-for="(shade, index) in sample" :key="index" :style="{ background: shade }" />
          </div>
          <div class="muted">Darker days show less time in focus.</div>
        </div>
      </section>
      <section id="devices">
        <small>04 / PLATFORMS & PRIVACY</small>
        <h2>Where will you work?</h2>
        <div class="row choices">
          <div>
            <h3>Desktop</h3>
            <p>
              On macOS, Windows or Linux, your work stays on this computer. Sign in locally and keep working
              offline. Back up your data before switching devices.
            </p>
            <a v-if="downloads" :href="downloads" class="link">Download desktop installers ↗</a>
            <a v-else href="#beta" class="link">Request beta access ↓</a>
          </div>
          <div>
            <h3>Browser & mobile</h3>
            <p>
              Use the web app in a browser or add it to your phone’s home screen. Your work is saved to your
              hosted account. You'll need a connection to save changes.
            </p>
            <a href="#install" class="link" @click="installOpen = true">How to install on mobile ↓</a>
          </div>
        </div>
      </section>
      <section class="row faq" id="faq">
        <div>
          <small>05 / FAQ</small>
          <h2>Before you join</h2>
        </div>
        <div>
          <details open>
            <summary>Does my work sync between devices?</summary>
            <p>
              Desktop and hosted accounts are separate during the beta. Using the same email address does not
              connect them.
            </p>
          </details>
          <details
            id="install"
            :open="installOpen"
            @toggle="installOpen = ($event.target as HTMLDetailsElement).open"
          >
            <summary>How do I install intenti on my phone?</summary>
            <p>
              Open the web app from your invitation. On iPhone, use Share in Safari and choose Add to Home
              Screen. On Android, look for Install app or Add to Home screen in the browser menu.
            </p>
          </details>
          <details>
            <summary>Can I write without starting a timer?</summary>
            <p>Yes. Open the Library and choose New note. A title and topic are optional.</p>
          </details>
          <details>
            <summary>Can I take my notes with me?</summary>
            <p>Open a note in the Library and download it as a Markdown file, including its source links.</p>
          </details>
          <details>
            <summary>Is the private beta free?</summary>
            <p>
              Yes. Beta access is free by invitation. We’ll ask for feedback on how intenti fits into your work.
            </p>
          </details>
        </div>
      </section>
      <section class="join" id="beta">
        <small>✦ PRIVATE BETA</small>
        <h2>Bring a topic you care about.</h2>
        <p>
          Request an invitation for the hosted beta. We’ll use your email to review your request and contact you
          if a place opens.
        </p>
        <LandingForm />
        <NuxtLink class="link existing" to="/auth/register"
          >Already have a code? Create your account →</NuxtLink
        >
      </section>
      <details id="feedback" class="feedback">
        <summary>Share feedback</summary>
        <LandingForm feedback />
      </details>
      <footer>
        <b
          ><svg width="34" height="26" viewBox="0 0 34 26">
            <path d="M4 21L16 5L29 14" fill="none" stroke="#ab99db" />
            <g fill="#ffefd8">
              <circle cx="4" cy="21" r="2" />
              <circle cx="16" cy="5" r="3" />
              <circle cx="29" cy="14" r="2" />
            </g></svg
          >intenti</b
        ><em>Per laborem ad astra.</em>
        <nav>
          <a href="#devices">Privacy</a><a href="#feedback" @click="showFeedback">Feedback</a
          ><a href="#faq">Help</a>
        </nav>
      </footer>
    </article>
  </main>
</template>
<style scoped>
* {
  box-sizing: border-box;
}
.landing {
  margin: 0;
  background: #08090f;
  color: #f7f4ef;
  font:
    16px -apple-system,
    BlinkMacSystemFont,
    Arial;
  letter-spacing: -0.18px;
}
main {
  overflow: hidden;
}
a {
  color: inherit;
  text-decoration: none;
}
header,
nav,
b,
.hero-actions,
footer {
  display: flex;
  align-items: center;
  gap: 32px;
}
header,
footer {
  justify-content: space-between;
  height: 96px;
  font-size: 15px;
  color: #c0bdcc;
}
b {
  gap: 9px;
  font-size: 26px;
  color: white;
  letter-spacing: -1px;
}
header nav:last-child a:last-child,
.outline {
  border: 1px solid #ffffff36;
  padding: 12px 18px;
  border-radius: 9px;
  color: white;
}
article {
  max-width: 1216px;
  width: 87%;
  margin: auto;
}
section,
header {
  border-bottom: 1px solid #ffffff19;
}
section {
  padding: 108px 0;
}
.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8%;
  align-items: center;
}
.hero {
  grid-template-columns: 47% 53%;
  gap: 0;
  padding: 58px 0 84px;
  background: radial-gradient(ellipse at 75% 50%, #19142e99, transparent 55%);
}
h1,
h2,
h3 {
  font: normal clamp(45px, 5.45vw, 80px)/1.04 Georgia;
  letter-spacing: -3.7px;
  margin: 26px 0;
}
h2 {
  font-size: 56px;
  letter-spacing: -2.5px;
}
h3 {
  font:
    500 24px -apple-system,
    BlinkMacSystemFont,
    Arial;
  letter-spacing: -0.7px;
}
em,
small,
.link {
  color: #c7afff;
}
small {
  letter-spacing: 2px;
  font-size: 12px;
  font-weight: 600;
}
p {
  color: #b9b7c5;
  line-height: 1.65;
  font-size: 19px;
  max-width: 480px;
  margin: 0 0 32px;
}
.btn {
  background: #c6b0ff;
  color: #191126;
  display: inline-block;
  padding: 17px 23px;
  font-weight: 600;
  border-radius: 9px;
}
.hero-actions {
  gap: 24px;
  font-size: 15px;
}
.sky {
  position: relative;
}
.tip {
  position: absolute;
  left: 42%;
  top: 6%;
  background: #14131ee8;
  padding: 14px 20px;
  border-radius: 12px;
  border: 1px solid #ffffff25;
  font-size: 14px;
  line-height: 1.7;
  color: #b9b6c6;
}
.tip span {
  color: #cebaff;
}
.timer,
.graph {
  border-radius: 18px;
  background: #101119;
  border: 1px solid #ffffff1c;
  padding: 45px;
  text-align: center;
}
.timer {
  background: radial-gradient(circle at center, #211a35, #0e0e17 78%);
}
.clock {
  font-size: 58px;
  font-weight: 300;
  letter-spacing: -2px;
  display: grid;
  place-content: center;
  margin: 22px auto;
  width: 210px;
  height: 210px;
  border-radius: 50%;
  background:
    radial-gradient(closest-side, #171426 97%, transparent 98%), conic-gradient(#c8a9ff 68%, #302a41 0);
}
.lib {
  text-align: center;
  background: radial-gradient(ellipse at center, #221939, transparent 73%);
}
.lib p,
.join p {
  margin: 0 auto 36px;
  max-width: 660px;
}
picture img {
  display: block;
  width: 94%;
  margin: 48px auto 0;
  border-radius: 15px;
  border: 1px solid #ffffff29;
  box-shadow: 0 16px 55px #0005;
}

.graph {
  text-align: left;
}
.cells {
  display: grid;
  grid-template-rows: repeat(7, 1fr);
  grid-auto-flow: column;
  gap: 6px;
  margin: 24px 0;
}
.cells i {
  aspect-ratio: 1;
  border-radius: 4px;
}
.muted {
  color: #a29fac;
  font-size: 14px;
}
.choices {
  align-items: start;
  margin-top: 48px;
}
.choices > div {
  border-top: 1px solid #ffffff24;
}
.choices p,
details p {
  font-size: 17px;
}
.faq {
  align-items: start;
  grid-template-columns: 35% 57%;
}
details {
  border-bottom: 1px solid #ffffff23;
}
summary {
  cursor: pointer;
  list-style: none;
  font-size: 18px;
  padding: 24px 0;
}
summary:after {
  content: '+';
  float: right;
  color: #cebaff;
}
details[open] summary:after {
  content: '−';
}
.join {
  background: radial-gradient(ellipse, #231937, transparent 70%);
  padding: 95px 0;
}
footer {
  border-top: 1px solid #ffffff20;
  height: 120px;
}
footer em {
  font: italic 19px Georgia;
}
@media (max-width: 800px) {
  article {
    width: 89%;
  }
  header {
    height: 72px;
  }
  header nav:first-of-type {
    display: none;
  }
  header nav:last-child a:last-child {
    font-size: 13px;
    padding: 10px;
  }
  .row {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 32px;
  }
  .hero {
    padding: 58px 0 8px;
    gap: 10px;
  }
  h1 {
    font-size: clamp(38px, 13vw, 51px);
    letter-spacing: -2.4px;
  }
  h2 {
    font-size: 39px;
    letter-spacing: -1.6px;
    margin: 18px 0;
  }
  p {
    font-size: 17px;
    margin-bottom: 24px;
  }
  .hero-actions {
    gap: 15px;
    font-size: 13px;
  }
  .btn {
    padding: 16px 14px;
  }
  .tip {
    font-size: 10px;
    padding: 6px 10px;
    left: 43%;
    top: 0;
  }
  .sky {
    margin: 15px 0;
  }

  section,
  .join {
    padding: 62px 0;
  }
  .timer,
  .graph {
    padding: 24px;
  }
  .timer {
    order: 2;
  }
  picture img {
    display: block;
    max-width: 390px;
  }
  .choices {
    margin-top: 28px;
  }
  .faq {
    gap: 0;
  }
  summary {
    font-size: 16px;
  }
  .cells {
    gap: 4px;
  }
  footer {
    height: auto;
    padding: 40px 0;
    flex-direction: column;
    gap: 22px;
  }
  footer nav {
    gap: 20px;
  }
  b {
    font-size: 22px;
  }
}

.landing {
  min-height: 100vh;
}
.topics {
  width: 100%;
  height: auto;
}
.join {
  text-align: center;
}
.existing {
  display: inline-block;
  margin-top: 24px;
}
.feedback {
  max-width: 650px;
  margin: 0 auto;
  padding: 20px 0;
  border: 0;
}
.feedback summary {
  text-align: left;
}
a,
summary {
  cursor: pointer;
}
a:hover,
summary:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.btn:hover {
  background: #d5c6ff;
  color: #141029;
  text-decoration: none;
}
summary {
  list-style: none;
}
summary::-webkit-details-marker {
  display: none;
}
summary::after {
  margin-left: 6px;
}
.hero-actions {
  flex-wrap: wrap;
}
section,
details {
  scroll-margin-top: 24px;
}
@media (max-width: 800px) {
  header nav {
    gap: 14px;
  }
  header {
    gap: 5px;
  }
  header nav a {
    font-size: 13px;
  }
  header b {
    gap: 4px;
  }
  .hero-actions {
    gap: 14px;
  }
  .choices {
    gap: 10px;
  }
  .tip {
    left: 48%;
  }
  footer nav {
    gap: 24px;
  }
}
@media (max-width: 365px) {
  header b svg {
    display: none;
  }
  header nav {
    gap: 8px;
  }
}
</style>
