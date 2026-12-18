'use client'

/**
 * components/practice/MatchingGame.tsx — pair the target-language word with its native meaning.
 *
 * Like every practice exercise, deliberately NOT a study session: it writes nothing — no
 * card_states, no review events, no due dates. It also needs no generation, so it starts instantly.
 *
 * The session's words play in ROUNDS of up to eight pairs — rounds are why the word count is
 * unlimited: any selection is just more boards. Both columns shuffle independently, so a pair is
 * never straight across from itself.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Rating } from '@/domain'
import { AudioToggle, usePracticeAudio } from './usePracticeAudio'

export interface MatchPair {
  id:    string
  /** Target-language side (the word being learned). */
  front: string
  /** Native side (the meaning). */
  back:  string
}

const ROUND_SIZE = 8

const shuffle = <T,>(xs: T[]): T[] => {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}

interface Round {
  pairs: MatchPair[]
  left:  MatchPair[]   // front tiles, shuffled
  right: MatchPair[]   // back tiles, shuffled independently
}

function buildRounds(pairs: MatchPair[]): Round[] {
  const shuffled = shuffle(pairs)
  const rounds: Round[] = []
  for (let i = 0; i < shuffled.length; i += ROUND_SIZE) {
    const chunk = shuffled.slice(i, i + ROUND_SIZE)
    rounds.push({ pairs: chunk, left: shuffle(chunk), right: shuffle(chunk) })
  }
  return rounds
}

const fmtTime = (ms: number) => {
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export interface MatchAttempt {
  /** The TARGET-side pair the learner picked. */
  pair: MatchPair
  correct: boolean
  /** On a mismatch: the pair whose native tile they wrongly chose. */
  confused?: MatchPair
}

export function MatchingGame({ pairs, onExit, targetSide = 'left', onSpeakTarget, onAttempt, renderFinish, shouldCollectRating, onRateMatch, redoMissed, onRedoRound, onInfo, onFastTrack, holdAtRoundEnd, onResetMatch }: {
  pairs:  MatchPair[]
  onExit: () => void
  /** Which column holds the target-language words. */
  targetSide?: 'left' | 'right'
  /** Plays a word's audio; called on every tap of a target-language tile while audio is on. */
  onSpeakTarget?: (pair: MatchPair) => void
  /** Fire-and-forget attempt log — right or wrong, and wrong WITH WHAT. */
  onAttempt?: (a: MatchAttempt) => void
  /**
   * Replaces the default result screen (which says nothing was scheduled — true for practice,
   * wrong for express review, where a clean match IS a review). Also suppresses "Play again":
   * a replayed board would re-test cards that were just credited.
   */
  renderFinish?: (stats: { total: number; mistakes: number; elapsedMs: number }) => ReactNode
  /**
   * Express-with-ratings hook: called on a CORRECT match; return true to show Again/Hard/Good/Easy
   * over the tile that completed the pair. Ratings are NON-BLOCKING — the learner keeps matching
   * and rates whenever (or never). Passing this prop also changes how rounds end: they never
   * advance automatically; a Continue/Finish button appears once the round is fully matched, and
   * pressing it auto-rates that round's unrated matches as GOOD (via `onRateMatch`) before moving
   * on — so a rating can't be lost to a round flip, and the last round can't end without consent.
   */
  shouldCollectRating?: (pair: MatchPair) => boolean
  /** The rating chosen for a pair — tapped on its tile, or 'good' applied by the Continue button. */
  onRateMatch?: (pair: MatchPair, rating: Rating) => void
  /**
   * Due-now express mode: pairs MISSED during the built rounds come back as fresh REDO rounds at
   * the END, repeating until every pair has been matched cleanly in its latest life — a due pile
   * finishes in THIS mode instead of being deferred to a normal session (user decision
   * 2026-10-19). `onRedoRound` tells the owner which pairs start a new life (the express page
   * un-dirties them so a clean redo match earns credit again).
   */
  redoMissed?: boolean
  onRedoRound?: (pairIds: string[]) => void
  /** Renders the "i" info/edit affordance on each tile's LEFT corner (opposite the "?"),
   *  matched tiles included — the owner opens its card modal (edit, set maturity, …).
   *  Omit and it's absent. */
  onInfo?: (pair: MatchPair) => void
  /** Renders a "→" on a CLEANLY matched tile (no miss/"?" on that pair this board) — the
   *  learner is confident and finishes the word right now (Due Now fast-track, user request
   *  2026-12-15). Once pressed the tile shows a ✓ and loses its "?" retraction. */
  onFastTrack?: (pair: MatchPair) => void
  /** Runner mode (user request 2026-12-18): the last match never auto-advances — the board
   *  stays up so matched-tile controls (fast-track "→", "?") remain reachable, and a Continue
   *  button appears below it (Enter also continues). The owner swaps boards itself via
   *  `onContinue`; the built-in finished screen never shows. */
  holdAtRoundEnd?: { label: string; note?: string; onContinue: () => void }
  /** Renders a "↺" on each matched tile's bottom-LEFT corner (user request 2026-12-18):
   *  a pure misclick undo — un-matches the pair with NO mistake counted (unlike "?"), and
   *  tells the owner to take back whatever the match earned (stage clear, fast-track). */
  onResetMatch?: (pair: MatchPair) => void
}) {
  const [audioOn, toggleAudio] = usePracticeAudio()
  const [rounds,   setRounds]   = useState<Round[]>(() => buildRounds(pairs))
  const [round,    setRound]    = useState(0)
  const [matched,  setMatched]  = useState<Set<string>>(new Set())   // pair ids, across all rounds
  const [selLeft,  setSelLeft]  = useState<string | null>(null)
  const [selRight, setSelRight] = useState<string | null>(null)
  /** Pair ids briefly painted red after a mismatch; cleared by a timeout. */
  const [wrong,    setWrong]    = useState<{ left: string; right: string } | null>(null)
  const [mistakes, setMistakes] = useState(0)
  /** Pairs missed in their CURRENT life — reborn as redo rounds at the end (see `redoMissed`). */
  const missedRef = useRef<Set<string>>(new Set())
  const [missedCount, setMissedCount] = useState(0)
  /** Matched pairs awaiting a rating (pair id → the tile side carrying the overlay). */
  const [unrated, setUnrated] = useState<Map<string, 'left' | 'right'>>(new Map())
  /** Pairs touched by any mismatch or "?" on this board — their match isn't clean, so the
   *  fast-track "→" never shows for them. */
  const dirtyLocalRef = useRef<Set<string>>(new Set())
  /** Pairs the learner fast-tracked (the "→"): done for good — ✓ replaces the corner controls. */
  const [fastTracked, setFastTracked] = useState<Set<string>>(new Set())
  const [elapsed,  setElapsed]  = useState(0)
  const [finished, setFinished] = useState(false)
  const startRef = useRef(Date.now())
  const wrongTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const current = rounds[round]
  const total   = pairs.length

  // A live clock makes it a game; frozen once done so the result screen shows the real time.
  useEffect(() => {
    if (finished) return
    const t = setInterval(() => setElapsed(Date.now() - startRef.current), 1000)
    return () => clearInterval(t)
  }, [finished])

  useEffect(() => () => { if (wrongTimer.current) clearTimeout(wrongTimer.current) }, [])

  // Hold mode: Enter continues once the round is fully matched (unless typing in a modal).
  const roundComplete = current != null && current.pairs.every(p => matched.has(p.id))
  useEffect(() => {
    if (!holdAtRoundEnd || !roundComplete) return
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      if (e.key === 'Enter') { e.preventDefault(); holdAtRoundEnd.onContinue() }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holdAtRoundEnd, roundComplete])

  const pairById = (id: string) => rounds.flatMap(r => r.pairs).find(p => p.id === id)

  /** Ends the round / game once every pair of the current round is in `nextMatched`. */
  function advanceIfRoundDone(nextMatched: Set<string>) {
    if (!current!.pairs.every(p => nextMatched.has(p.id))) return
    if (round + 1 < rounds.length) {
      setRound(r => r + 1)
      return
    }
    // Redo lives: everything missed on the way here plays again in fresh rounds at the end,
    // un-matched and (via onRedoRound) un-dirtied — so the redo is a real, creditable attempt.
    if (redoMissed && missedRef.current.size > 0) {
      const redoIds = new Set(missedRef.current)
      missedRef.current = new Set()
      setMissedCount(0)
      const redoPairs = pairs.filter(p => redoIds.has(p.id))
      onRedoRound?.(redoPairs.map(p => p.id))
      setMatched(prev => { const n = new Set(prev); redoIds.forEach(id => n.delete(id)); return n })
      setRounds(prev => [...prev, ...buildRounds(redoPairs)])
      setRound(r => r + 1)
      return
    }
    setElapsed(Date.now() - startRef.current)
    setFinished(true)
  }

  /** Rating mode = the express due-now game; the classic game passes no rating hook. */
  const ratingMode = !!shouldCollectRating

  /** A rating tapped on a tile's overlay. The round still advances only via the Continue button. */
  function rateTile(pairId: string, rating: Rating) {
    const tp = pairById(pairId)
    setUnrated(prev => { const next = new Map(prev); next.delete(pairId); return next })
    // Again = "show it to me again": the pair respawns in a redo round at the end, same as a
    // mismatch (user decision 2026-11-15 — a miss never kicks the card out of the mode into a
    // normal review; it keeps replaying here until matched and rated forward).
    if (rating === 'again' && redoMissed) {
      missedRef.current.add(pairId)
      setMissedCount(missedRef.current.size)
    }
    if (tp) onRateMatch?.(tp, rating)
  }

  /** The Continue/Finish button: everything still unrated in this round becomes a Good. */
  function continueRound() {
    unrated.forEach((_side, pairId) => {
      const tp = pairById(pairId)
      if (tp) onRateMatch?.(tp, 'good')
    })
    setUnrated(new Map())
    advanceIfRoundDone(matched)
  }

  /** Both sides picked → judge. Matching is by pair id, so duplicate glosses can't cross-match.
   *  `completedSide` = the column of the tap that completed the pair (where a rating overlay goes). */
  function judge(leftId: string, rightId: string, completedSide: 'left' | 'right') {
    const targetId = targetSide === 'left' ? leftId : rightId
    const otherId  = targetSide === 'left' ? rightId : leftId
    const tp = pairById(targetId)
    if (tp) onAttempt?.(leftId === rightId
      ? { pair: tp, correct: true }
      : { pair: tp, correct: false, confused: pairById(otherId) })
    if (leftId === rightId) {
      const nextMatched = new Set(matched).add(leftId)
      setMatched(nextMatched)
      setSelLeft(null); setSelRight(null)
      if (ratingMode) {
        // Never auto-advance in rating mode — even a no-overlay match (a previously fumbled pair)
        // completing the round must leave the Continue button in charge, or the round would flip
        // out from under still-unrated overlays.
        if (tp && shouldCollectRating!(tp)) {
          setUnrated(prev => new Map(prev).set(leftId, completedSide))
        }
        return
      }
      // Hold mode: completing the round leaves the board up — the Continue button advances.
      if (holdAtRoundEnd) return
      advanceIfRoundDone(nextMatched)
    } else {
      setMistakes(m => m + 1)
      dirtyLocalRef.current.add(leftId)
      dirtyLocalRef.current.add(rightId)
      if (redoMissed) {
        missedRef.current.add(targetId)
        const other = pairById(otherId)
        if (other) missedRef.current.add(other.id)
        setMissedCount(missedRef.current.size)
      }
      setWrong({ left: leftId, right: rightId })
      setSelLeft(null); setSelRight(null)
      if (wrongTimer.current) clearTimeout(wrongTimer.current)
      wrongTimer.current = setTimeout(() => setWrong(null), 500)
    }
  }

  /** The tile-corner "?" — "I don't know this pairing." Counts exactly as a mismatch: both
   *  tiles flash red, the pair earns no credit (onAttempt incorrect) and, with redo lives on,
   *  it respawns in a redo round to be done again (user request 2026-11-20). Also works on an
   *  ALREADY-MATCHED tile (user request 2026-12-12 — "I guessed that one"): the pair un-matches
   *  and replays, so a lucky elimination match can be taken back mid-round. */
  function dontKnow(pairId: string) {
    const tp = pairById(pairId)
    if (!tp) return
    if (matched.has(pairId)) {
      setMatched(prev => { const n = new Set(prev); n.delete(pairId); return n })
      setUnrated(prev => {
        if (!prev.has(pairId)) return prev
        const n = new Map(prev); n.delete(pairId); return n
      })
    }
    setMistakes(m => m + 1)
    dirtyLocalRef.current.add(pairId)
    if (redoMissed) {
      missedRef.current.add(pairId)
      setMissedCount(missedRef.current.size)
    }
    onAttempt?.({ pair: tp, correct: false })
    setSelLeft(null); setSelRight(null)
    setWrong({ left: pairId, right: pairId })
    if (wrongTimer.current) clearTimeout(wrongTimer.current)
    wrongTimer.current = setTimeout(() => setWrong(null), 500)
  }

  /** The matched-tile "↺" — a pure misclick undo: un-matches the pair with NO mistake
   *  counted, no red flash, no dirty mark; the owner takes back whatever the match earned. */
  function resetMatch(pairId: string) {
    const tp = pairById(pairId)
    if (!tp || !matched.has(pairId)) return
    setMatched(prev => { const n = new Set(prev); n.delete(pairId); return n })
    setUnrated(prev => { if (!prev.has(pairId)) return prev; const n = new Map(prev); n.delete(pairId); return n })
    setFastTracked(prev => { if (!prev.has(pairId)) return prev; const n = new Set(prev); n.delete(pairId); return n })
    onResetMatch?.(tp)
  }

  function pick(side: 'left' | 'right', id: string) {
    // Hearing the word is part of matching it — every tap of a target-language tile speaks it.
    if (side === targetSide && audioOn) {
      const p = pairById(id)
      if (p) onSpeakTarget?.(p)
    }
    if (side === 'left') {
      const next = selLeft === id ? null : id
      setSelLeft(next)
      if (next && selRight) judge(next, selRight, 'left')
    } else {
      const next = selRight === id ? null : id
      setSelRight(next)
      if (next && selLeft) judge(selLeft, next, 'right')
    }
  }

  function playAgain() {
    setRounds(buildRounds(pairs))
    setRound(0)
    setMatched(new Set())
    setSelLeft(null); setSelRight(null); setWrong(null)
    setUnrated(new Map())
    setMistakes(0)
    setElapsed(0)
    setFinished(false)
    startRef.current = Date.now()
  }

  if (finished) {
    if (renderFinish) return <>{renderFinish({ total, mistakes, elapsedMs: elapsed })}</>
    const attempts = total + mistakes
    return (
      <div className="max-w-md mx-auto pt-16 space-y-4 text-center">
        <h1 className="text-2xl font-semibold text-ink">All matched</h1>
        <p className="text-ink-muted text-sm">
          {`${total} pair${total !== 1 ? 's' : ''} in ${fmtTime(elapsed)} with ${mistakes} mistake${mistakes !== 1 ? 's' : ''} (${Math.round((total / attempts) * 100)}% accuracy). Nothing was scheduled — practice doesn’t change your review dates.`}
        </p>
        <div className="flex justify-center gap-3">
          <button onClick={playAgain} className="btn-primary">Play again</button>
          <button onClick={onExit} className="btn-ghost">Back to setup</button>
        </div>
      </div>
    )
  }

  const RATE_OPTIONS: { rating: Rating; label: string; color: string }[] = [
    { rating: 'again', label: 'Again', color: 'border-danger/60 text-danger hover:bg-danger/10' },
    { rating: 'hard',  label: 'Hard',  color: 'border-warning/60 text-warning hover:bg-warning/10' },
    { rating: 'good',  label: 'Good',  color: 'border-success/60 text-success hover:bg-success/10' },
    { rating: 'easy',  label: 'Easy',  color: 'border-accent/60 text-accent-soft hover:bg-accent/10' },
  ]

  const tile = (side: 'left' | 'right', p: MatchPair) => {
    const isMatched  = matched.has(p.id)
    const isSelected = (side === 'left' ? selLeft : selRight) === p.id
    const isWrong    = wrong !== null && (side === 'left' ? wrong.left : wrong.right) === p.id
    const isRating   = unrated.get(p.id) === side
    const isFast     = fastTracked.has(p.id)
    const canFast    = isMatched && !isFast && !!onFastTrack && !dirtyLocalRef.current.has(p.id)
    const button = (
      <div key={`${side}-${p.id}`} className="relative">
        <button
          onClick={() => !isMatched && pick(side, p.id)}
          disabled={isMatched}
          className={`w-full rounded-card border px-3 py-2 text-base sm:px-5 sm:py-5 sm:text-2xl leading-snug transition-all select-none ${
            isMatched  ? 'border-success/30 bg-success/5 text-ink-faint/50' :
            isWrong    ? 'border-danger bg-danger/10 text-danger' :
            isSelected ? 'border-accent bg-accent/10 text-accent-soft scale-[1.02]' :
            'border-line/20 text-ink hover:border-line/40 hover:bg-surface-raised cursor-pointer'
          }`}
        >
          {side === targetSide ? p.front : p.back}
        </button>
        {!isFast && (
          <button
            type="button"
            onClick={e => { e.stopPropagation(); dontKnow(p.id) }}
            className={`absolute top-1 right-2 sm:top-1.5 sm:right-2.5 z-10 px-1.5 text-base sm:text-xl leading-none transition-colors ${
              isMatched ? 'text-ink-faint/30 hover:text-danger' : 'text-ink-faint/60 hover:text-danger'
            }`}
            title={isMatched
              ? 'I guessed this one — take the match back, counts as a miss'
              : "I don't know this one — counts as a miss, the pair comes back"}
          >?</button>
        )}
        {canFast && (
          <button
            type="button"
            onClick={e => {
              e.stopPropagation()
              setFastTracked(prev => new Set(prev).add(p.id))
              onFastTrack!(p)
            }}
            className="absolute bottom-1 right-2 sm:bottom-1.5 sm:right-2.5 z-10 px-1.5 text-base sm:text-xl leading-none text-success/60 hover:text-success transition-colors"
            title="I've got this — finish this word now with a bigger boost (skips the later stages)"
          >→</button>
        )}
        {isFast && (
          <span className="absolute bottom-1 right-2 sm:bottom-1.5 sm:right-2.5 z-10 px-1.5 text-base sm:text-xl leading-none text-success/50" title="Finished early">✓</span>
        )}
        {isMatched && onResetMatch && (
          <button
            type="button"
            onClick={e => { e.stopPropagation(); resetMatch(p.id) }}
            className="absolute bottom-1 left-2 sm:bottom-1.5 sm:left-2.5 z-10 px-1.5 text-base sm:text-xl leading-none text-ink-faint/30 hover:text-ink transition-colors"
            title="Misclick? Reset this pair — undoes the match, no penalty"
          >↺</button>
        )}
        {onInfo && (
          <button
            type="button"
            onClick={e => { e.stopPropagation(); onInfo(p) }}
            title="Card info & edit"
            className={`absolute top-1 left-2 sm:top-1.5 sm:left-2.5 z-10 w-5 h-5 text-xs sm:w-6 sm:h-6 sm:text-sm flex items-center justify-center rounded-full border border-line/10 hover:border-line/20 font-semibold italic leading-none hover:text-ink transition-colors ${
              isMatched ? 'text-ink-faint/30' : 'text-ink-faint/60'
            }`}
          >i</button>
        )}
      </div>
    )
    if (!isRating) return button
    // Rating overlay on the just-matched tile. Non-blocking: it stays until rated (or the round's
    // Continue button turns it into a Good), and the rest of the board plays on around it.
    return (
      <div key={`${side}-${p.id}`} className="relative">
        {button}
        <div className="absolute inset-0 z-10 flex items-stretch gap-1 rounded-card bg-surface-deep/95 border border-success/40 p-1">
          {RATE_OPTIONS.map(({ rating, label, color }) => (
            <button
              key={rating}
              onClick={() => rateTile(p.id, rating)}
              className={`flex-1 rounded border text-xs font-medium transition-colors ${color}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    )
  }

  const done = matched.size
  return (
    <div className="space-y-3 sm:space-y-6 max-w-4xl mx-auto pb-3 sm:pb-12">
      <div className="flex items-center justify-between gap-4">
        <button onClick={onExit} className="text-sm text-ink-faint hover:text-ink transition-colors">✕ End practice</button>
        <div className="flex items-center gap-4 text-sm text-ink-muted tabular-nums">
          <AudioToggle on={audioOn} onToggle={toggleAudio} />
          <span>{fmtTime(elapsed)}</span>
          {mistakes > 0 && <span className="text-danger">{mistakes} ✗</span>}
          <span>{done} / {total}</span>
        </div>
      </div>

      <div className="h-1 rounded-full bg-surface overflow-hidden">
        <div className="h-full bg-accent transition-all" style={{ width: `${(done / total) * 100}%` }} />
      </div>

      {rounds.length > 1 && (
        <p className="text-xs text-ink-faint text-center uppercase tracking-wider">
          Round {round + 1} of {rounds.length}
        </p>
      )}

      {/* Two independent-shuffled columns; tap one from each. */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <div className="space-y-1.5 sm:space-y-2">{current!.left.map(p => tile('left', p))}</div>
        <div className="space-y-1.5 sm:space-y-2">{current!.right.map(p => tile('right', p))}</div>
      </div>

      {holdAtRoundEnd && roundComplete && (
        <div className="text-center space-y-1.5 pt-1 sm:pt-2">
          {holdAtRoundEnd.note && <p className="text-xs sm:text-sm text-ink">{holdAtRoundEnd.note}</p>}
          <button autoFocus className="btn-primary px-10" onClick={holdAtRoundEnd.onContinue}>
            {holdAtRoundEnd.label}
          </button>
          <p className="text-xs text-ink-faint">Enter ↵</p>
        </div>
      )}

      {ratingMode && current!.pairs.every(p => matched.has(p.id)) && (
        <div className="text-center space-y-1.5 pt-2">
          <button className="btn-primary px-10" onClick={continueRound}>
            {round + 1 < rounds.length || (redoMissed && missedCount > 0) ? 'Next round' : 'Finish'}
          </button>
          {unrated.size > 0 && (
            <p className="text-xs text-ink-faint">
              {`${unrated.size} unrated match${unrated.size !== 1 ? 'es' : ''} will count as Good.`}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
