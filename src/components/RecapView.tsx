import { useEffect, useRef, type ReactNode } from 'react'
import { Sparkles, Trophy, MapPin, Users, CalendarHeart, Flame, Wallet, Repeat, Sun, Drama } from 'lucide-react'
import type { Recap } from '../lib/recap'
import { busiestMonth } from '../lib/recap'
import { formatAverage } from '../lib/rating'
import { formatDate, money, plural } from '../lib/format'
import { categoryColour, categoryIcon } from '../lib/categories'
import { LogoMark, Tagline, Wordmark } from './Logo'
import { Skyline } from './Stage'

export const possessive = (name: string) => (name ? `${name}’${name.endsWith('s') ? '' : 's'}` : 'My')

function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') return el.classList.add('in')
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), {
      threshold: 0.15,
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <section ref={ref} className={`reveal relative overflow-hidden rounded-[2rem] p-6 sm:p-10 ${className}`}>
      {children}
    </section>
  )
}

function Kicker({ children, icon: Icon }: { children: ReactNode; icon?: typeof Trophy }) {
  return (
    <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] uppercase opacity-80">
      {Icon && <Icon className="h-4 w-4" aria-hidden />}
      {children}
    </p>
  )
}

const MONTH_INITIALS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

export function RecapView({ recap: r }: { recap: Recap }) {
  const every = r.days / r.count
  const bm = busiestMonth(r)
  const maxMonth = Math.max(1, ...r.perMonth)
  const maxDist = Math.max(1, ...r.dist)
  const shortDate = (d: string | null) => (d ? formatDate(d, { day: 'numeric', month: 'long' }) : '')
  const meta = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ')

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 1. Title */}
      <Reveal className="min-h-[70vh] bg-gradient-to-br from-plum-800 via-[#5a1a3f] to-pink-700 text-white sm:min-h-[60vh]">
        <div className="valance pointer-events-none absolute inset-x-0 top-0" />
        <div className="pointer-events-none absolute -bottom-24 left-1/2 h-72 w-[140%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(243,217,143,0.45),transparent)]" />
        <div className="relative flex h-full min-h-[inherit] flex-col justify-between">
          <LogoMark className="h-12 w-12" />
          <div className="py-10">
            <p className="font-display text-2xl text-pink-200 italic sm:text-3xl">{possessive(r.name)}</p>
            <h1 className="font-display text-7xl leading-none font-bold sm:text-9xl">{r.year}</h1>
            <p className="mt-2 font-display text-3xl sm:text-4xl">
              in the <span className="text-foil italic">stalls</span>
            </p>
          </div>
          <p className="text-sm text-pink-100/80">A year in review · Scroll for your encore ↓</p>
        </div>
        <Skyline className="absolute inset-x-0 bottom-10 h-16 text-pink-300/25 sm:h-24" />
      </Reveal>

      {/* 2. The count */}
      <Reveal className="bg-gradient-to-br from-pink-500 to-pink-700 text-white">
        <Kicker icon={Drama}>The curtain went up</Kicker>
        <p className="mt-4 font-display text-8xl leading-none font-bold tabular-nums sm:text-9xl">{r.count}</p>
        <p className="mt-2 font-display text-3xl">{r.count === 1 ? 'show' : 'times'}</p>
        <p className="mt-6 max-w-md text-lg text-pink-50">
          That’s a show every <b>{every < 1.5 ? `${every.toFixed(1)} days` : plural(Math.round(every), 'day')}</b>,{' '}
          {(r.placed ?? r.count) * 2 >= r.count && r.venues > 0 ? (
            <>
              across <b>{plural(r.venues, 'venue')}</b> and{' '}
            </>
          ) : (
            'covering '
          )}
          <b>{plural(r.productions, 'different production')}</b>
          {r.matinees > 0 && (
            <>
              , including <b>{plural(r.matinees, 'matinée')}</b>
            </>
          )}
          .
        </p>
        {r.goal != null && (
          <p className="mt-4 inline-flex rounded-full bg-white/15 px-4 py-2 font-semibold">
            {r.count >= r.goal
              ? `Goal of ${r.goal} smashed 🎯`
              : r.live
                ? `${r.count} of ${r.goal} towards this year’s goal 🎯`
                : `Goal was ${r.goal}`}
          </p>
        )}
      </Reveal>

      {/* 3. Ratings */}
      <Reveal className="bg-surface ring-1 ring-line">
        <Kicker icon={Sparkles}>How it rated</Kicker>
        <div className="mt-4 flex flex-wrap items-end gap-x-10 gap-y-4">
          <div>
            <p className="font-display text-7xl font-bold text-pink-600 tabular-nums dark:text-pink-300">{formatAverage(r.avg)}</p>
            <p className="text-muted">average rating</p>
          </div>
          <div>
            <p className="font-display text-7xl font-bold tabular-nums">
              <span className="text-foil">{r.tenPlus}</span>
            </p>
            <p className="text-muted">10+ standing ovations</p>
          </div>
        </div>
        <div
          className="mt-8 flex h-32 items-end gap-1.5"
          role="img"
          aria-label={`Ratings: ${r.dist.map((n, i) => `${i === 10 ? '10+' : i + 1}: ${n}`).join(', ')}`}
        >
          {r.dist.map((n, i) => (
            <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[10px] text-muted tabular-nums">{n || ''}</span>
              <div
                className={`w-full rounded-t ${i === 10 ? 'bg-gold-500' : 'bg-pink-500'}`}
                style={{ height: `${(n / maxDist) * 100}%`, minHeight: n ? 4 : 0 }}
              />
              <span className="text-[10px] font-semibold text-muted">{i === 10 ? '10+' : i + 1}</span>
            </div>
          ))}
        </div>
      </Reveal>

      {/* 4. Hall of fame or top 5 */}
      <Reveal className="bg-gradient-to-br from-plum-800 via-plum-900 to-[#3b1530] text-white">
        <Kicker icon={Trophy}>The Hall of Fame</Kicker>
        {r.tenPlus ? (
          <>
            <p className="mt-3 font-display text-3xl font-bold">
              {r.tenPlus === 1 ? 'One night went off the scale' : `${r.tenPlus} nights went off the scale`}
            </p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {r.fame.map((f, i) => (
                <li key={i} className="foil rounded-full px-4 py-2 font-display font-bold">
                  {f.t}
                  {f.n > 1 && <span className="ml-1.5 font-sans text-sm opacity-80">×{f.n}</span>}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-3 font-display text-2xl">No 10+ nights this year. The bar stays high!</p>
        )}
        {r.top.length > 0 && <h3 className="mt-8 font-display text-xl font-bold text-pink-200">Top of the bill</h3>}
        <ol className="mt-3 space-y-2">
          {r.top.map((x, i) => (
            <li key={i} className="flex items-center gap-3 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display font-bold ${i === 0 ? 'foil' : 'bg-pink-500/30'}`}
              >
                {i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-lg font-bold">{x.t}</span>
                {meta(x.v, shortDate(x.d)) && <span className="block truncate text-xs text-pink-100/70">{meta(x.v, shortDate(x.d))}</span>}
              </span>
              <span className={`font-display text-2xl font-bold ${x.r === '10+' ? 'text-foil' : 'text-pink-200'}`}>{x.r}</span>
            </li>
          ))}
        </ol>
      </Reveal>

      {/* 5. Categories */}
      <Reveal className="bg-surface ring-1 ring-line">
        <Kicker>The mix</Kicker>
        <p className="mt-3 font-display text-3xl font-bold">
          Mostly <span style={{ color: categoryColour(r.categories[0].c) }}>{r.categories[0].c.toLowerCase()}</span>
          {r.categories.length > 1
            ? ', with a side of ' +
              r.categories
                .slice(1, 3)
                .map((c) => c.c.toLowerCase())
                .join(' and ')
            : ''}
        </p>
        <div className="mt-6 flex h-5 overflow-hidden rounded-full" role="img" aria-label={r.categories.map((c) => `${c.c}: ${c.n}`).join(', ')}>
          {r.categories.map((c) => (
            <div
              key={c.c}
              style={{ width: `${(c.n / r.count) * 100}%`, background: categoryColour(c.c) }}
              className="h-full border-r-2 border-[var(--surface)] last:border-r-0"
            />
          ))}
        </div>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {r.categories.map((c) => {
            const Icon = categoryIcon(c.c)
            return (
              <li key={c.c} className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3 ring-1 ring-line/70">
                <Icon className="h-6 w-6 shrink-0" style={{ color: categoryColour(c.c) }} aria-hidden />
                <span>
                  <span className="block font-semibold">{c.c}</span>
                  <span className="text-sm text-muted">
                    {c.n} · avg {formatAverage(c.avg)}
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
        {r.formats && r.formats.length > 1 && (
          <>
            <h3 className="mt-6 font-display text-xl font-bold">By format</h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {r.formats.map((x) => (
                <li key={x.f} className="rounded-full bg-surface-2 px-4 py-2 ring-1 ring-line/70">
                  <b>{x.f}</b>{' '}
                  <span className="text-muted">
                    {x.n} · avg {formatAverage(x.avg)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Reveal>

      {/* 6. Places & people */}
      {(r.venueTop.length > 0 || !!r.buddies?.length) && (
        <Reveal className="bg-gradient-to-br from-pink-100 to-pink-300 text-plum-900 dark:from-pink-900 dark:to-plum-800 dark:text-pink-50">
          {r.venueTop[0] && (
            <>
              <Kicker icon={MapPin}>Second home</Kicker>
              <p className="mt-3 font-display text-4xl font-bold">{r.venueTop[0].n}</p>
              <p className="mt-1 text-lg">
                {plural(r.venueTop[0].c, 'visit')} · avg {formatAverage(r.venueTop[0].avg)}
              </p>
            </>
          )}
          {r.venueTop.length > 1 && (
            <p className="mt-4 text-sm opacity-80">
              Runners-up:{' '}
              {r.venueTop
                .slice(1)
                .map((v) => `${v.n} (${v.c})`)
                .join(' and ')}
            </p>
          )}
          {r.buddies && r.buddies.length > 0 && (
            <div className={r.venueTop[0] ? 'mt-8 border-t border-plum-900/10 pt-6 dark:border-white/10' : ''}>
              <Kicker icon={Users}>Partner in crime</Kicker>
              <p className="mt-3 font-display text-4xl font-bold">{r.buddies[0].n}</p>
              <p className="mt-1 text-lg">{plural(r.buddies[0].c, 'show')} together</p>
              {r.buddies.length > 1 && (
                <p className="mt-2 text-sm opacity-80">
                  Also on the guest list:{' '}
                  {r.buddies
                    .slice(1)
                    .map((b) => b.n)
                    .join(' and ')}
                </p>
              )}
            </div>
          )}
          {r.solo > 0 && (
            <p className="mt-6 text-sm opacity-80">…plus {plural(r.solo, 'solo outing')}, because sometimes the best seat is a single.</p>
          )}
        </Reveal>
      )}

      {/* 7. Rhythm */}
      {r.dated > 0 && (
        <Reveal className="bg-surface ring-1 ring-line">
          <Kicker icon={CalendarHeart}>The rhythm of the year</Kicker>
          {r.dated < r.count && <p className="mt-1 text-xs text-muted">From the {r.dated} shows with an exact date.</p>}
          <div className="mt-6 flex h-36 items-end gap-1.5 sm:gap-3" role="img" aria-label={`Shows per month: ${r.perMonth.join(', ')}`}>
            {r.perMonth.map((n, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] text-muted tabular-nums">{n || ''}</span>
                <div
                  className={`w-full rounded-t ${n === maxMonth ? 'bg-pink-600' : 'bg-pink-300 dark:bg-pink-800'}`}
                  style={{ height: `${(n / maxMonth) * 100}%`, minHeight: n ? 4 : 0 }}
                />
                <span className="text-[10px] font-semibold text-muted">{MONTH_INITIALS[i]}</span>
              </div>
            ))}
          </div>
          <ul className="mt-6 grid gap-3 sm:grid-cols-3">
            {bm && <Fact icon={Flame} label="Busiest month" value={bm.month} sub={plural(bm.n, 'show')} />}
            {r.weekday && <Fact icon={Sun} label="Favourite night" value={`${r.weekday.day}s`} sub={plural(r.weekday.n, 'show')} />}
            <Fact icon={CalendarHeart} label="Longest streak" value={plural(r.streak, 'week')} sub="in a row with a show" />
          </ul>
        </Reveal>
      )}

      {/* 8. Money */}
      {r.money && (
        <Reveal className="bg-gradient-to-br from-emerald-50 to-surface ring-1 ring-emerald-200 dark:from-emerald-950/40 dark:ring-emerald-900">
          <Kicker icon={Wallet}>The box office</Kicker>
          <div className="mt-4 flex flex-wrap gap-x-10 gap-y-4">
            <div>
              <p className="font-display text-6xl font-bold tabular-nums">{money(r.money.spent, true)}</p>
              <p className="text-muted">
                on {plural(r.money.priced, 'ticket')}
                {r.money.avg != null && <> · avg {money(r.money.avg)}</>}
              </p>
            </div>
            {r.money.saved > 0 && (
              <div>
                <p className="font-display text-6xl font-bold text-emerald-700 tabular-nums dark:text-emerald-400">{money(r.money.saved, true)}</p>
                <p className="text-muted">saved with rush, lottery & deals</p>
              </div>
            )}
          </div>
        </Reveal>
      )}

      {/* 9. Encore */}
      <Reveal className="bg-gradient-to-br from-pink-500 via-pink-600 to-plum-800 text-white">
        <Kicker icon={Repeat}>Encore</Kicker>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-white/10 p-4">
            <p className="text-sm text-pink-100">Opened the year with</p>
            <p className="font-display text-2xl font-bold">{r.first.t}</p>
            {r.first.d && <p className="text-sm text-pink-100">{shortDate(r.first.d)}</p>}
          </div>
          <div className="rounded-2xl bg-white/10 p-4">
            <p className="text-sm text-pink-100">Most recent curtain call</p>
            <p className="font-display text-2xl font-bold">{r.last.t}</p>
            {r.last.d && <p className="text-sm text-pink-100">{shortDate(r.last.d)}</p>}
          </div>
        </div>
        {r.rewatch && (
          <p className="mt-5 text-lg">
            Couldn’t stay away from <b className="font-display">{r.rewatch.t}</b>: seen {r.rewatch.c} times.
          </p>
        )}
        {r.milestones && r.milestones.length > 0 && (
          <div className="mt-6">
            <p className="text-sm text-pink-100">Milestones {r.live ? 'so far' : 'this year'}</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {r.milestones.map((m) => (
                <li key={m.t} className="rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold">
                  {m.e} {m.t}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="mt-10 font-display text-4xl font-bold">Bravo{r.name ? `, ${r.name}` : ''}! 👏</p>
        <p className="mt-1 text-pink-100">{r.live ? 'And the year’s not over yet.' : `Here’s to ${r.year + 1}.`}</p>
      </Reveal>
    </div>
  )
}

function Fact({ icon: Icon, label, value, sub }: { icon: typeof Flame; label: string; value: string; sub: string }) {
  return (
    <li className="rounded-2xl bg-surface-2 p-4 ring-1 ring-line/70">
      <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted uppercase">
        <Icon className="h-3.5 w-3.5 text-pink-500" aria-hidden /> {label}
      </p>
      <p className="mt-1 font-display text-2xl font-bold">{value}</p>
      <p className="text-sm text-muted">{sub}</p>
    </li>
  )
}

/** Fixed-size (540×675 → 1080×1350 at 2×) card rendered to an image for sharing on social. */
export function ShareCard({ recap: r }: { recap: Recap }) {
  return (
    <div
      style={{ width: 540, height: 675 }}
      className="relative flex flex-col overflow-hidden bg-gradient-to-br from-plum-800 via-[#5a1a3f] to-pink-600 p-9 font-sans text-white"
    >
      <div className="valance absolute inset-x-0 top-0" />
      <div className="absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-[radial-gradient(closest-side,rgba(243,217,143,0.35),transparent)]" />
      <div className="relative mt-3 flex items-center gap-3">
        <LogoMark className="h-10 w-10" />
        <Wordmark light className="text-[26px]" />
      </div>
      <p className="relative mt-8 font-display text-2xl text-pink-200 italic">{possessive(r.name)}</p>
      <p className="relative font-display text-7xl leading-none font-bold">{r.year}</p>
      <p className="relative font-display text-2xl">
        in the <span className="text-foil italic">stalls</span>
      </p>
      <div className="relative mt-7 grid grid-cols-3 gap-3">
        {[
          [String(r.count), 'shows'],
          [formatAverage(r.avg), 'avg rating'],
          [String(r.tenPlus), '10+ nights'],
        ].map(([v, l], i) => (
          <div key={l} className="rounded-2xl bg-white/10 p-3 text-center">
            <p className={`font-display text-4xl font-bold ${i === 2 ? 'text-gold-300' : ''}`}>{v}</p>
            <p className="text-xs text-pink-100">{l}</p>
          </div>
        ))}
      </div>
      <div className="relative mt-6 space-y-2.5 text-[15px]">
        {r.top[0] && (
          <p>
            <span className="text-pink-200">Top of the bill:</span> <b className="font-display">{r.top[0].t}</b>{' '}
            <span className="text-gold-300">({r.top[0].r})</span>
          </p>
        )}
        {r.venueTop[0] && (
          <p>
            <span className="text-pink-200">Second home:</span> <b>{r.venueTop[0].n}</b> ({r.venueTop[0].c})
          </p>
        )}
        {r.buddies?.[0] && (
          <p>
            <span className="text-pink-200">Partner in crime:</span> <b>{r.buddies[0].n}</b> ({r.buddies[0].c})
          </p>
        )}
      </div>
      <div className="relative mt-auto">
        <div className="flex h-3 overflow-hidden rounded-full">
          {r.categories.map((c) => (
            <div
              key={c.c}
              style={{ width: `${(c.n / r.count) * 100}%`, background: categoryColour(c.c) }}
              className="h-full border-r-2 border-plum-800 last:border-r-0"
            />
          ))}
        </div>
        <p className="mt-2 text-xs text-pink-100">{r.categories.map((c) => `${c.c} ${c.n}`).join(' · ')}</p>
        <p className="mt-3 font-script text-sm text-pink-50">
          <Tagline light />
        </p>
      </div>
      <Skyline className="absolute inset-x-0 bottom-0 h-20 text-pink-300/15" />
    </div>
  )
}
