import { useState, type ReactNode } from 'react'
import { guide } from '../lib/guide'
import { access, FAR_METRES, fare, MINIMUM_WAGE, SNAPSHOT, station, stations, wageShare, WORK_DAYS } from '../lib/transit'

const wrap = 'mx-auto max-w-6xl px-5'
const action = 'inline-flex min-h-12 items-center justify-center rounded-control px-4 font-bold cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 sm:px-6'
const tile = 'rounded-card p-6 sm:p-8'
const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

const NAV = [['guide', 'Product'], ['corridor', 'The corridor'], ['crossing', 'For planners'], ['cost', 'Costs'], ['faq', 'Questions']]
const DOT = { near: 'bg-go', far: 'bg-stop', unknown: 'bg-line-strong' }

const FAQ = [
  ['Is it free for riders?', 'Yes. There is no account and nothing to pay.'],
  ['Does it work without data?', 'After the first visit the guide is saved to your phone and opens with no signal.'],
  ['Are the distances walking routes?', 'No. They are straight lines to the nearest footbridge on OpenStreetMap, so the walk can be longer. Treat them as a reason to look before you go.'],
  ['Can I text it today?', 'Not yet. The text message answer is a preview until a number is set up.'],
  ['Where does the fare come from?', 'The list the Lagos transport authority published, effective 2 March 2026. Where no fare is listed, we say so.'],
]

const FooterList = ({ title, children }: { title: string; children: ReactNode }) => (
  <nav aria-label={title} className="text-center">
    <h2 className="mb-2 text-base text-signal">{title}</h2>
    <ul>{children}</ul>
  </nav>
)
const footLink = 'inline-flex min-h-11 cursor-pointer items-center font-bold underline-offset-4 hover:underline'
const FooterLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <li>
    <a href={href} className={footLink}>{children}</a>
  </li>
)

function Corridor() {
  const [id, setId] = useState('maryland')
  const s = stations.find((x) => x.id === id)!
  return (
    <>
      <ol className="mt-10 flex flex-col lg:flex-row">
        {stations.map((x) => (
          <li key={x.id} className="relative lg:flex-1">
            <span aria-hidden className="absolute top-0 bottom-0 left-[13px] w-1.5 bg-paint lg:top-[13px] lg:right-0 lg:bottom-auto lg:left-0 lg:h-1.5 lg:w-auto" />
            <button
              type="button"
              onClick={() => setId(x.id)}
              aria-pressed={x.id === id}
              data-station={x.id}
              className="relative flex min-h-12 w-full cursor-pointer items-center gap-4 text-left lg:flex-col lg:items-center lg:gap-3 lg:text-center"
            >
              <span className={`size-8 shrink-0 rounded-full border-4 ${DOT[access(x)]} ${x.id === id ? 'border-signal outline-4 outline-signal' : 'border-paint'}`} />
              <span className={`text-sm ${x.id === id ? 'font-black text-signal' : 'font-semibold'}`}>{x.name}</span>
            </button>
          </li>
        ))}
      </ol>
      <div aria-live="polite" className="mt-8 grid gap-6 rounded-card bg-paint p-6 text-ink sm:grid-cols-[auto_1fr] sm:items-center sm:gap-10 sm:p-8">
        <p className={`font-heading text-7xl font-black ${access(s) === 'far' ? 'text-stop' : access(s) === 'near' ? 'text-go' : ''}`}>
          {s.footbridgeM === null ? '?' : `${s.footbridgeM} m`}
        </p>
        <div>
          <h3 className="text-2xl">{s.name}</h3>
          <p>
            {s.footbridgeM === null
              ? 'The map has no data here. We say so instead of guessing.'
              : access(s) === 'far'
                ? `No footbridge is mapped within ${FAR_METRES} metres. Visit this stop first.`
                : 'A footbridge is mapped close by. Whether it has a ramp is still unknown.'}
          </p>
        </div>
      </div>
      <p className="mt-4 max-w-2xl text-sm">
        Straight line distance to the nearest footbridge mapped in OpenStreetMap on {SNAPSHOT}. A screening list, not a survey.
      </p>
    </>
  )
}

export function Landing() {
  const price = fare('ikorodu', 'tbs')!
  const month = price * 2 * WORK_DAYS
  const lines = guide('ikorodu', 'tbs')
  const maryland = station('maryland')!
  const listen = () => {
    speechSynthesis.cancel()
    speechSynthesis.speak(new SpeechSynthesisUtterance(lines.join(' ')))
  }
  return (
    <div className="overflow-x-clip">
      <nav aria-label="Main" className="sticky top-0 z-20 border-b border-line bg-paint">
        <div className={`${wrap} flex items-center justify-between gap-3 py-3`}>
          <button type="button" onClick={() => scrollTo({ top: 0, behavior: 'smooth' })} className="flex cursor-pointer items-center gap-2 text-xl font-black">
            <img src="/icon.svg" alt="" className="size-9" /> SafeStep
          </button>
          <div className="hidden items-center gap-1 lg:flex">
            {NAV.map(([id, label]) => (
              <button key={id} type="button" onClick={() => go(id)} className="min-h-12 cursor-pointer px-3 font-semibold text-muted hover:text-ink">{label}</button>
            ))}
          </div>
          <a href="#plan" className={`${action} bg-asphalt text-paint`}>Plan a trip</a>
        </div>
      </nav>

      <main id="main" tabIndex={-1}>
        <header id="hero" className="bg-paint pt-14 lg:pt-20">
          <div className={`${wrap} text-center`}>
            <h1 className="display rise mx-auto max-w-5xl text-ink">Know the crossing before you catch the bus.</h1>
            <p className="rise mx-auto mt-6 max-w-2xl text-xl text-muted" style={{ animationDelay: '100ms' }}>
              SafeStep shows Lagos riders the fare and warns them about the road at each end. It shows planners which stop to fix first.
            </p>
            <div className="rise mt-8 flex flex-wrap justify-center gap-3" style={{ animationDelay: '200ms' }}>
              <a href="#plan" className={`${action} bg-signal text-on-gold`}>Plan a trip free</a>
              <button type="button" onClick={() => go('corridor')} className={`${action} border-2 border-line-strong bg-paint text-ink`}>Explore the corridor</button>
            </div>
          </div>

          <div className="rise mx-auto mt-12 max-w-7xl px-3 sm:px-5" style={{ animationDelay: '300ms' }}>
            <div className="relative">
              <picture>
                <source media="(max-width: 767px)" srcSet="/scene-hero-phone.jpg" width="1000" height="1100" />
                <img src="/scene-hero.jpg" width="2400" height="1080" alt="A Lagos road with yellow danfo buses, keke tricycles, a red BRT bus, and a footbridge with stairs and a ramp. A wheelchair user is on the ramp and people walk along the pavement." className="block w-full rounded-card border border-line" />
              </picture>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:absolute lg:inset-x-6 lg:top-6 lg:mt-0 lg:flex lg:items-start lg:justify-between">
                <div className="rounded-card border border-line bg-surface p-5 text-left shadow-xl lg:w-64">
                  <p className="text-sm font-semibold text-muted">Ikorodu to TBS</p>
                  <p className="text-4xl font-black">₦{price}</p>
                  <p className="text-sm">{wageShare(price)}% of minimum wage for a month of returns</p>
                </div>
                <div className="rounded-card border-l-8 border-stop bg-surface p-5 text-left shadow-xl lg:w-64">
                  <p className="text-sm font-semibold text-muted">Crossing warning, Maryland</p>
                  <p className="text-4xl font-black text-stop">{maryland.footbridgeM} m</p>
                  <p className="text-sm">to the nearest mapped footbridge</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <section id="problem" className="bg-paint py-20 lg:py-28">
          <div className={wrap}>
            <h2 className="h-section mx-auto max-w-3xl text-center">A bus trip can end at the edge of a road you cannot cross.</h2>
            <dl className="mt-12 grid divide-y divide-line border-y border-line md:grid-cols-[1fr_1fr_1.3fr] md:divide-x md:divide-y-0">
              {[
                ['1.16M', 'people died in road crashes in 2025.', 'WHO, cited in the WFEO brief'],
                ['17%', 'rise in road deaths in the African region, 2011 to 2025.', 'WHO, cited in the WFEO brief'],
                [`${wageShare(price)}%`, 'of the minimum wage goes on a month of Ikorodu to TBS returns.', 'LAMATA fare list, our arithmetic'],
              ].map(([n, text, source]) => (
                <div key={n} className="px-2 py-8 md:px-8">
                  <dt className="text-6xl font-black text-stop">{n}</dt>
                  <dd className="mt-2 font-semibold">{text}<span className="block text-sm font-normal text-muted">{source}</span></dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="guide" className="py-20 lg:py-28">
          <div className={wrap}>
            <h2 className="h-section max-w-2xl">One answer, however you can read it.</h2>
            <div className="mt-10 grid gap-4 lg:grid-cols-6">
              <article className={`${tile} bg-asphalt text-paint lg:col-span-3 lg:row-span-2`}>
                <h3 className="text-3xl text-signal">The whole trip in plain words</h3>
                <p className="mt-2 max-w-md">Fare, how to pay, and what to watch for at both ends. This is the real answer for Ikorodu to TBS.</p>
                <div className="mt-6 space-y-3 rounded-card bg-paint p-5 text-ink">
                  {lines.map((l) => <p key={l}>{l}</p>)}
                </div>
              </article>
              <article className={`${tile} bg-signal text-on-gold lg:col-span-3`}>
                <h3 className="text-2xl text-on-gold">Read aloud, large text, high contrast</h3>
                <p className="mt-2">For riders with low vision, and anyone reading in the sun.</p>
                {'speechSynthesis' in window && <button type="button" onClick={listen} className={`${action} mt-5 bg-asphalt text-paint`}>Hear this trip</button>}
              </article>
              <article className={`${tile} border border-line bg-surface lg:col-span-3`}>
                <h3 className="text-2xl">Works with no signal</h3>
                <p className="mt-2">Saved to the phone after the first visit. No app store and no account.</p>
              </article>
              <article className={`${tile} bg-sky text-paint lg:col-span-2`}>
                <h3 className="text-2xl text-paint">By text message</h3>
                <p className="mt-2">For basic phones. A preview today.</p>
                <p className="mt-5 w-max rounded-control bg-paint px-4 py-2 font-black text-asphalt">IKORODU TBS</p>
              </article>
              <article className={`${tile} bg-leaf text-paint lg:col-span-4`}>
                <h3 className="text-2xl text-paint">Riders report what is broken</h3>
                <p className="mt-2 max-w-md">A blocked ramp, an open drain, a dark crossing. Saved on the phone, sent when the rider chooses.</p>
                <a href="#report" className={`${action} mt-5 bg-paint text-asphalt`}>Report a problem</a>
              </article>
            </div>
          </div>
        </section>

        <section id="corridor" className="bg-leaf py-20 text-paint lg:py-28">
          <div className={wrap}>
            <h2 className="h-section max-w-3xl text-paint">Thirteen stops. Tap one and see how far the bridge is.</h2>
            <Corridor />
          </div>
        </section>

        <section id="crossing" className="bg-paint py-20 lg:py-28">
          <div className={wrap}>
            <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-end">
              <h2 className="h-section">For planners: where to build first, and how.</h2>
              <p className="text-lg text-muted">On a wide, fast road, paint does not protect anyone who makes a mistake. The design keeps people and vehicles apart, and gives wheels a way over, not only feet.</p>
            </div>
            <div className="mt-10 grid gap-4 lg:grid-cols-[1.9fr_1fr]">
              <figure>
                <img src="/scene-ramp.jpg" alt="The proposed ramp in three dimensions, with a wheelchair user partway up and a danfo passing below" className="h-full w-full rounded-card object-cover" width="1600" height="1100" />
              </figure>
              <img src="/scene-street.jpg" alt="A man with a white cane walking along the pavement towards the footbridge stairs" className="h-full w-full rounded-card object-cover max-lg:aspect-[4/3]" width="1200" height="1400" />
            </div>
            <p className="mt-3 text-sm text-muted">Concept views. Not to scale, and not a surveyed site.</p>
            <img src="/redesign-crossing.svg" alt="Plan of the proposed footbridge with stairs, ramps, a deck down to the bus platform, median fence, tactile paths and lights" className="mt-10 w-full rounded-card border border-line" width="1200" height="720" />
            <a href="/redesign-crossing.svg" target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-12 items-center font-bold text-link underline">Open the plan full size</a>
          </div>
        </section>

        <section id="cost" className="py-20 lg:py-28">
          <div className={wrap}>
            <h2 className="h-section">What it takes.</h2>
            <p className="mt-4 max-w-xl text-lg text-muted">Planning estimates, not quotes. A survey with disabled riders comes first.</p>
            <dl className="mt-10 grid gap-4 lg:grid-cols-[1fr_1.3fr_1fr]">
              <div className={`${tile} border border-line bg-surface`}><dt className="font-bold">Guide with text service, first year</dt><dd className="mt-3 text-4xl font-black">Under ₦6 million</dd></div>
              <div className={`${tile} bg-brick text-paint`}><dt className="font-bold">One station crossing</dt><dd className="mt-3 text-4xl font-black">₦185m to ₦415m</dd></div>
              <div className={`${tile} border border-line bg-surface`}><dt className="font-bold">One rider, a month of Ikorodu to TBS returns</dt><dd className="mt-3 text-4xl font-black">₦{month.toLocaleString('en-NG')}</dd><dd>Minimum wage is ₦{MINIMUM_WAGE.toLocaleString('en-NG')}.</dd></div>
            </dl>
          </div>
        </section>

        <section id="faq" className="bg-paint py-20 lg:py-28">
          <div className={`${wrap} grid gap-10 lg:grid-cols-[1fr_1.6fr]`}>
            <h2 className="h-section">Questions riders ask.</h2>
            <div className="divide-y divide-line border-y border-line">
              {FAQ.map(([q, a]) => (
                <details key={q} className="group">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold">
                    {q}
                    <span aria-hidden className="text-3xl font-normal transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="pb-5 text-muted">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className={`${wrap} py-16`}>
          <div className="rounded-card bg-signal px-6 py-14 text-center text-on-gold sm:py-20">
            <h2 className="display mx-auto max-w-3xl">Leave home knowing the road.</h2>
            <a href="#plan" className={`${action} mt-8 bg-asphalt text-paint`}>Plan a trip free</a>
          </div>
        </section>
      </main>

      <footer id="team" className="overflow-hidden bg-asphalt pt-16 pb-8 text-paint">
        <div className={wrap}>
          <p className="text-center font-heading text-balance text-[clamp(1.6rem,3.6vw,2.6rem)] leading-tight font-black [font-stretch:112%]">Know the road before you step onto it.</p>
          <div className="mt-10 flex flex-wrap justify-center gap-x-[clamp(48px,10vw,130px)] gap-y-8">
            <FooterList title="Product">
              {[['#plan', 'Plan a trip'], ['#stations', 'Station safety'], ['#report', 'Report a problem'], ['#text', 'Text message']].map(([href, label]) => <FooterLink key={href} href={href}>{label}</FooterLink>)}
            </FooterList>
            <FooterList title="Explore">
              {NAV.slice(1).map(([id, label]) => (
                <li key={id}><button type="button" onClick={() => go(id)} className={footLink}>{label}</button></li>
              ))}
            </FooterList>
            <FooterList title="Data">
              <FooterLink href="https://punchng.com/full-list-lagos-releases-new-brt-fares-after-13-increase">LAMATA fares</FooterLink>
              <FooterLink href="https://www.openstreetmap.org/copyright">© OpenStreetMap</FooterLink>
              <FooterLink href="https://github.com/microsoft/Microsoft-Rocketbox">3D people</FooterLink>
              <FooterLink href="https://polyhaven.com/a/wheelchair_01">3D wheelchair</FooterLink>
            </FooterList>
          </div>
          <p aria-hidden className="relative mx-auto mt-14 mb-4 w-max font-heading text-[clamp(3.6rem,17vw,12.5rem)] leading-[0.85] font-black tracking-[-0.06em] [font-stretch:110%]">
            safestep<span className="text-signal">.</span>
          </p>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-1 border-t border-paint/20 pt-4 text-sm">
            <p>© 2026 SafeStep by Team Discreet</p>
            <p>Made in Lagos</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
