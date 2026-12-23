# Lexify — project memory

This file is the persistent context for working on Lexify across separate
chat sessions. Read it at the start of any session touching this codebase.
Update it (briefly) whenever you ship a feature or learn something a future
session would need.

> **New session? Read `HANDOFF.md` first** — it's the current "what's live / what's half-done / what to do
> next" summary (updated 2026-07-25). This file is the deep reference; HANDOFF is the on-ramp.

## Feature documentation

Detailed explanations of how each major feature works live in `features/`.
**Before changing any feature that has a file there, read it in full.**
**After making changes, update the file to reflect what changed.**
Each file also contains an error log — add any bugs found and fixed to it.
Current feature files:

- `features/Learning Pipeline.md` — how a card moves from unlearned to
  graduated: the 5-step pipeline, same-day window, typing mistake streak,
  I-don't-know penalty, session queue building
- `features/Due Now.md` — post-graduation spaced repetition: interval
  multipliers, multiplier decay, timing classification (elective/due/very-early),
  10-minute relearn loop, lapse clustering, production mode (typed vs. self-graded)
- `features/Language Syncing.md` — auto-generating cards in a second language
  pair: sync rules, triggers, modes, translation API, duplicate detection,
  folder/deck infrastructure, manual review flow, settings UI
- `features/Typed Grading.md` — per-category typed-answer strictness
  (spelling/accents/articles: strict=penalty vs lenient=no penalty, always
  retype), weighted near-miss (0.2/0.3), `typing_error_marks` capture for
  future practice modes. **Fully wired for Due Now typed reviews (TypingMode +
  all 3 session pages). Needs migration 066.** Pre-grad typing + synonym-group
  typed production not yet covered.
- `features/Confusion Handling.md` — production-confusion detection (typed a
  different real word), intra/inter split, link storage + similarity tags, the
  recognition penalty, A-vs-B drill, mutual distractors, interleaving. Stages 0–5
  built; Stage 6 (standalone distinguish mode + semantic tagging) + open items
  documented as remaining.
- `features/Agent Platform.md` — AI agent infra (shared gateway + scoped grants +
  agents-as-configs). Phases 1–2 built; Phases 3+ (grants UI, job queue/dispatch,
  triggers) planned. See its status header for what's live vs remaining.
- `features/Vocabulary Onboarding.md` — bulk intake of words you already know:
  AI accuracy check, front-only duplicate drop, four confidence bands mapped to
  FSRS difficulty/stability + spread due dates, resumable queue (migration 107).
- `features/Express Review.md` — matching as a REAL review for due reverse-recognition
  cards: launch mode set in Settings → Study → Due Now (`reverse_matching`, migration 124;
  the due-picker rows navigate straight in), clean match = full Good on the reverse
  row, mismatches write nothing. REDO ROUNDS (2026-10-19): missed pairs come back as fresh
  rounds at the END (`MatchingGame` `redoMissed`/`onRedoRound`, the express page un-dirties
  reborn pairs) and a clean redo match EARNS credit — the pile finishes in-mode. 2026-11-15: an
  AGAIN rating also respawns the pair as a redo round (`rateTile` adds it to `missedRef`; the
  express page's `againRef` exclusion REMOVED) — nothing leaves matching for a normal session;
  a miss replays in-mode until matched clean and rated forward. Same day: session-page relearn re-shows
  append to the END of the queue (was index+3 splice), keeping their presentation (cloze
  cards redo their cloze). Optional RATING mode (same select,
  `express_rating`, migration 123): rating buttons on the matched tile;
  Again writes nothing. `/study/express`, `lib/expressReview.ts`.
- `features/Media Intake (proposal).md` — plan recorded 2026-11-05; STAGE 0 BUILT the same
  day: `SupabaseCardRepository.labelInBackground` fire-and-forget labels every freshly INSERTED
  card (bulkCreate + forkInDeck — the only two insert paths, so every creation flow is covered
  by construction; dynamic import avoids the labelCards cycle; offline/SSR guarded), and
  Settings → Vocabulary labels now counts pos-missing OR lemma-missing (non-phrase) cards as
  uncovered — the backstop button. 2026-11-06: `update()` with `front`/`back` in the patch nulls
  pos/lemma in the same write and relabels in the background — an edited card can never keep a
  stale lemma (offline edits null only; the backstop catches them after sync). Spec revised
  2026-11-06: media LOG tab, two maturity phases (long-term = interval ≥ 30d; was 60 for a day), implicit credit
  for unmarked sightings of long-term cards, chip-bucket add-as-known (short=14d spread /
  long=~90d), auto-graduating existing never-studied cards from chips — re-read the proposal.
  STAGES A+B BUILT 2026-11-06: `engine/implicitCredit.ts` (maturityPhase, 30d threshold,
  row/lane sighting eligibility) + `lib/implicitCredit.ts` (`creditCardSighting` — one FSRS
  advance per row, per-lane interval recompute, grow-only, sets lastReviewedAt+lastImplicitAt,
  NO review_events, ≥20h per-row cap) + ℹ-panel Phase rows. **Migration
  `127_implicit_credit.sql` (card_states.last_implicit_at) must be applied** (user ran it
  2026-11-06). No caller yet — Stage E (entry review) wires sightings. STAGE C BUILT
  2026-11-06: `/media` log tab (list/detail/wizard in one page; wizard = the former
  /create/book flow, which is now a redirect stub), `lib/data/mediaEntries.ts` +
  `MediaEntry` domain type, **migration `128_media_entries.sql` must be applied**; entry row
  saves when parsing finishes, commit updates stats; markers recalled from the book's latest
  entry; Media nav link hidden offline. STAGE D BUILT 2026-11-07: parse-page also returns
  `allLemmas` (content lemmas only, max_tokens 16000); `unmarkedLemmas` +
  `splitUnmarkedLemmas` in lib/mediaIntake; unmarked list stored on the entry, split counts
  in stats, summary lines on review/detail. STAGE E BUILT 2026-11-07 (the payoff): chip board
  on review (short/long/don't-know paint; CHIP_WINDOWS 2–14d / 80–100d, seeding mirrors
  onboarding buildStates with bulk_known), `/api/media/gloss` (Haiku) for new chips (no gloss
  → chip skipped, never an empty back), painting an existing non-graduated card graduates IT,
  implicit credit via creditCardSighting on Save for unmarked+graduated matches, Link action
  (addToDeck shared card). Read the Stage E section of the proposal before touching.
  2026-11-07: the LIBRARY pair + folder views split the Graduated stat box into Short Term /
  Long Term (`FolderCounts.longTerm/shortTerm`, `cardMaturity(state)` in lib/folderStats =
  maturityPhase on the production-lane interval; FilterKey 'longterm'/'shortterm' replace
  'graduated' on those two pages; grids now 6 boxes). Same split on DECK DETAIL + the
  LAUNCHERS (2026-11-07): StudyCategory in all 3 session pages gained
  'longterm'/'shortterm' (graduated-branch + cardMaturity filter; 'graduated' kept for old
  links), so every "Study Short/Long Term" button works. The STUDY DASHBOARD's global boxes
  split too (GlobalCounts.longTerm/shortTerm, display-only boxes + the cross-deck filter
  list). Media entries carry a READING DATE
  (`read_on`, **migration 129** — wizard date input, today or earlier only, clamped at
  create; list sorts and displays by read_on ?? created_at; fmtDay avoids the UTC-midnight
  previous-day bug). BOOKS AS RECORDS (**migration 130**, 2026-11-07): `media_books`
  (title+pair+markers+deck_id; backfill from existing entries) + `media_entries.book_id`;
  /media is now a SHELF of book cards → a book's page (entries + "+ Log pages" preset wizard:
  title/pair locked, markers editable and saved back to the book on parse) → entry detail.
  "+ New book" runs the full wizard and creates the book at parse. Book remembers its deck
  after first commit. Photo decode is two-tier (createImageBitmap → <img>) with PER-FILE
  errors naming the file — an iPhone HEIC in Chrome no longer kills the whole batch.
  ORDERING PASS (2026-11-07): photos upload in ANY order — `/api/media/order-pages` (Haiku,
  ≤8 images/call) reads each printed page number, `orderPages` sorts (unknowns keep upload
  order, after the numbered ones, badged "p. N"/none on thumbnails), and
  `windowOrderedPages` REPLACED windowPages: pair windows only for genuinely consecutive
  numbers (gap ⇒ each page parses alone; unknown gets benefit of the doubt). LANGUAGE GUARD
  + BOOK MOVE (2026-11-08): parse-page also returns `pageLanguage` (what the print actually
  is); a majority mismatch vs the book's pair shows a warning banner on review. The book
  page's "Change language" moves book + entries + deck + ALL deck cards to another pair
  (`cardRepo.moveToPair` clears pos/lemma/choices/ipa/audio in the same write and relabels;
  schedules untouched). ENGINE OVERHAUL DESIGN in `features/Media Extraction Engine (design
  draft).md` — rounds CONCLUDED 2026-11-08 (decisions in doc + chat). ENGINE STAGE A BUILT
  2026-11-08: server-side processing. **Migration 131** (media_pages + entries.status/options
  + PRIVATE `media-pages` storage bucket w/ owner policies) + **Edge Function
  `supabase/functions/media-worker/index.ts`** (user pastes into the Supabase dashboard;
  secret ANTHROPIC_API_KEY; tsconfig EXCLUDES supabase/functions — it's Deno). Worker: one
  unit per invocation (optimistic status-flip claim, 3-min stuck reclaim), numbering pass
  (Haiku, sentences mode only) → window extraction (Sonnet; composed prompts:
  circled/underlined ONLY, display forms incl. noun-article option, phrases verbatim,
  single-gloss rule, sentence field only when sentences on, pageLanguage always) →
  self-chains via fetch to its own URL; completion deletes ALL images + sets entry
  status='done', stats.engine='v2'. NO webhook: the client kicks invoke×3 after upload and
  the Media tab's 6s poll re-kicks (revives dead chains) + refreshes progress. Client:
  submitPages uploads → media_pages rows → 'processing'; openReview feeds the SAME
  review/commit screen from stored page results (ReviewRow.text defaults to
  candidate.display — the flashcard form). parse-page + order-pages routes DELETED (gloss
  stays); MarkerConfig → IntakeOptions {circled,underlined,sentences,nounArticle} on
  book.markers + entry.options; PageOccurrence/IntakeCandidate gained `display`.
  STAGES B+C BUILT 2026-11-08 (the complete rating experience; the one-shot review/commit
  screen is GONE): **migration 132** (`media_entries.ratings` jsonb — normalized lemma →
  dontknow|short|long|ignored|penalized|dismissed|credited). `lib/mediaWorklist.ts`
  (buildWorklist, pure+tested): per-page sections in reading order, dedupe at earliest page
  with mark-state OR, classification (marked+grad→penalty; marked else→dontknow prepaint;
  unmarked new or never-studied→rate prepainted LONG; unmarked grad long-term→credit;
  short-term/mid-pipeline→quiet). `lib/mediaRate.ts`: fetchGlosses, seedKnownStates
  (onboard-mirror), applyRecognitionPenalty (REAL FSRS Again per graduated row, due NOW,
  lapse+1, relearn armed; sendToLadder ignored; pipeline cards never punished).
  `lib/implicitCredit.ts` now applies **stability ×1.3** (SIGHTING_STABILITY_FACTOR — NOT a
  full Good; lastReviewedAt untouched). /media view 'rate': bucket painting w/ pre-paints,
  penalty rows (Didn't recognize ↔ Accidental mark), credits auto-apply on open, gloss-failed
  items stay unrated and reappear, stats.remaining drives the row label. AUTO-SAVE
  (2026-11-08, user decisions): NO save buttons — chips commit via a 5s idle timer
  (scheduleAutoSave on load + every interaction), PENALTIES commit only on LEAVE
  (flushOnLeave on the back button + unmount cleanup via commitWorkRef — the visit is the
  window to flip an accidental mark); commitWork spans ALL pages, wlRef mirror keeps
  sequential commits honest, "Saving…/All changes saved" indicator. A v2-done entry row opens
  the WORKLIST directly (no detail hop; detail remains for processing/legacy only). The gloss
  route also returns `display` (noun-article flashcard form per entry.options.nounArticle) so
  unmarked chips' cards get "la berge" fronts, not bare lemmas. REVISED SAVE MODEL
  (2026-11-08 PM, supersedes idle auto-save): everything commits ON EXIT ONLY (back button +
  unmount); only MARKED words pre-paint ("I don't know"); unpainted = UNDECIDED and reappears
  (never silently filed as known); × = ignored forever. WORKLIST SNAPSHOT: the lexicon match
  runs ONCE at first open and persists onto the entry (candidates = serializable
  WorklistItem[] with existingId/Front/Back strings instead of Card; stats.wlV/wlPages/
  wlLang/wlQuiet); later opens rebuild instantly via worklistFromSnapshot; the library loads
  in the BACKGROUND (ctxReadyRef — commits await it and re-resolve live cards by existingId).
  Agents page Card-status filter: Graduated chip → Short term / Long term (cardMaturity).
  LATE 2026-11-08 REFINEMENTS (all user-driven): rate view ORDER = penalty rows first, then
  bucket selector, then per-page chips. Commits are SERIALIZED through commitQueueRef and
  openWorklist AWAITS the queue + takes entryRef's fresh copy (fixes exit→quick-reopen losing
  ratings). Media nav persists in the URL (routes.media, ?book=&entry=, restore effect after
  load; wizard deliberately not restored). `normalizeKey` (lib/mediaIntake) is THE media
  normalizer (NFC, curly→straight apostrophes, œ→oe/æ→ae, whitespace, case) used by both
  lexicon matching and worklist keys — snapshot wlV bumped to 2 so pre-fix snapshots rebuild
  once. v2 `candidates` = the snapshot, so the legacy detail renderer is GATED (isV2Detail →
  "Rate the words" button) and marked counts read stats.wlMarked, never candidates.length.
  Chips: × = ignored forever; DOUBLE-CLICK edits the display form (displayEdited beats the
  gloss route's form, persists into the snapshot; onClick ignores e.detail>1).
  Saving links marked existing cards into the book's deck (addToDeck) + attaches sentences.
  BOOK CLOZE SENTENCES ARE FALLBACKS (2026-11-15, user: extraction sentences often too long):
  media attaches them via `appendStoredClozeBack` with `source:'book'` (END of the stored set —
  never the active slot, never evicting); `resolveReviewCloze` skips unpicked book sentences and
  GENERATES a fresh one on the first cloze review (persisted first = active thereafter), falling
  back to the book sentence only when generation fails/offline; `chooseStoredCloze` now sets
  `picked` (ℹ-panel "Use", works at index 0 for book sentences) which makes a book sentence
  active for good; the ℹ panel tags book sentences and withholds the Active badge from unpicked
  ones. `StoredClozeSentence.source/picked` in domain. LEGACY media sentences (attached before
  the tag) are recognized by SHAPE via `isBookCloze`: translation '' AND tokens field absent —
  media always stored both that way; generated sentences always carry a translation. So
  pre-existing cards' book sentences behave identically, no data migration.
  collapseOccurrences/unmarkedLemmas/splitUnmarkedLemmas DELETED (worklist supersedes).
  OLD STAGE 1 (superseded): /create/book (entry card on
  Create) — photos → client downscale → /api/media/parse-page (Sonnet VISION, one sliding
  page-pair window per call, marker presets + per-book free text, images never stored) →
  lib/mediaIntake.ts pipeline (windowPages / collapseOccurrences keeps per-sentence answers /
  compareWithLexicon lemma-primary with bare-front fallback) → review screen (new words
  editable+selectable; lexicon matches get skip/attach/add/replace with suggested defaults by
  card status) → commit: deck named after the book (found or created), book sentences stored
  via appendStoredCloze (translation empty — cloze hides an empty line). Stages 2+ deferred: the
  vocabulary-buddy mission — annotated book-page photos parsed by Claude vision (sliding page
  windows, full extraction, lemma dedupe with skip/attach/add/replace), YouTube transcripts
  (captions.list provenance gate + Supadata), onboarding mode setting, media-sourced cloze,
  lemma backfill as Stage 0. Read it before building anything intake-shaped.
- **External study sessions** (2026-11-15, no feature file — this entry is the doc):
  `/study/sessions` (routes.sessions; button at the BOTTOM of the Study dashboard) logs words
  studied OUTSIDE Lexify (ChatGPT batches, writing drills) so the scheduler catches up without
  the pipeline. Paste list (`word — gloss` optional; bullets stripped; single-line splits on
  commas; `normalizeKey` dedupe) → lexicon match (`matchSessionItems`, same lemma-primary index
  as media) → per-word buckets pre-painted "Just learned". Semantics (`lib/externalSession.ts`,
  tested): matched EXISTING card is UPDATED, never duplicated — graduated + fresh → both rows
  PINNED into the 2–4d window (stability reseeded, one shared offset); graduated + short/long →
  a REAL FSRS Good/Easy review on each graduated row (reps+1, lanes follow, dormant rows left
  asleep); never-studied/mid-pipeline → `seedKnownStates` graduates THAT card. Unmatched words
  → cards in the pair's found-or-created "External study" deck, born graduated per bucket.
  `CHIP_WINDOWS`/`CHIP_SEED_RATING` gained the `fresh` bucket ({2,4}, seed rating 'good';
  `SeedBucket` type) and `seedKnownStates` accepts it. **Migration `133_study_sessions.sql`
  must be applied** (next number: 134) — `study_sessions` table (items jsonb
  = SessionItem[] audit trail, stats, studied_on ≤ today, soft delete) + repo
  `lib/data/studySessions.ts` (online only, no cache). No review_events — the session row is
  the audit trail. MATCHED-CARD TEXT EDITS (2026-12-21, user: "I should be able to edit the
  word already in the library, not just the new ones"): an existing row's ✎ opens front/
  translation inputs (edits `existingFront`/`existingBack` on the item, so the audit items
  carry the new text); on Save, genuinely changed non-blank fields write to the library card
  via `cardRepo.update` (pos/lemma re-label as with any edit), EVEN when the word's rating is
  skipped. Originals captured at first ✎ (editOriginalsRef) so unchanged fields never write.
  LANGUAGE SANITY CHECK (2026-12-21, user request): after Match, `/api/sessions/check-language`
  (Haiku, fail-soft, conservative prompt — flags only clearly-wrong/swapped front-back
  languages) checks what will actually be saved (library text for matched, paste for new);
  flagged rows show an amber ⚠ + reason on the rate screen (`SessionItem.langWarning`,
  persisted in the audit items). ADVISORY ONLY — nothing blocked or auto-changed, the learner
  edits/skips/keeps.
  The TODAY tab was DELETED the same day (page + nav sub-link; story's
  back-links now point to /study — note /study/story currently has NO launcher).
- `features/Due Now Redesign (design draft).md` — directions + program builder. **READ ITS
  "ROUNDS CONCLUDED" HEADER BEFORE TOUCHING DUE NOW.** Part 1 BUILT 2026-11-20: per-pair
  Directions UI (single/multiple + one production modality) in the pair SRS modal replaced the
  four track checkboxes (`handleSrsToggle` deleted); `lib/directions.ts` (currentModality /
  modalityFlagWrites compile to the track flags; seedReverseRow copies D/S + spreads first due
  in [1, interval]; enable/disableRecognitionDirection), `cardStates.deleteReverseForCards`
  (chunked, online-only). Multiple→single DELETES reverse rows (ConfirmDialog with count) — NO
  ghosting, user decision. Reverse rows never regrow while the reverse track is off:
  seedKnownStates, CardEditModal setMaturity, and LadderStudy graduate() are all gated on
  tracks.reverse. TWO CONVERSION BUGS FIXED 2026-11-20: (1) flag writes were plain UPDATEs
  that silently NO-OP when the pair lacks that params row — `setTrackFlag` getOrCreates
  first (modality writes too); (2) the pair sweep used `listOwned` (owner_id filter), so
  SHARED/browse-imported cards' reverse rows survived — `loadPair` now unions owned cards
  with cards LINKED into the user's decks of the pair (deckIdsByCard). The Single button
  stays clickable when already Single: it doubles as the leftover-row cleanup. Part 2 BUILT 2026-11-20 (**migration 134 `review_programs` must be
  applied**): `/study/due` (routes.due) = batches per pair × direction → program builder
  (presets Busy/Standard/Deep + custom chain, strength % shown) → runner. Engine
  `engine/program.ts` (STAGE_STRENGTH 0.4/0.75/1/1, earnedStrength = max over cleared prefix,
  cappedInterval grow-only, finalStageRating); writes in `lib/program.ts` (boostRow =
  interval-only push, NO D/S/reps; creditRow = real FSRS review with growth capped by final
  stage; finalizeStalePrograms runs LAZILY on Study-dashboard + Due-page load — no cron);
  pool in `lib/programPool.ts` (RELEARN IN-SESSION, 2026-11-20: relearn-loop rows ride along
  in the batch FLAGGED `relearn` — the runner weaves them in as REAL relearn reviews
  (`lib/program.relearnReview`: live relearning/streak state through scheduleGraduatedFsrs;
  Good×2/Easy escapes+schedules, Again×3 resets to initialCardState; lapses never incremented
  in-loop) at the seams — between matching rounds, before stage cards, standalone when only
  relearns remain; production=typed, recognition=flashcard. A matching MISS also queues ONE
  remedial written check (relearnKindRef 'remedial', practice-only, no write). No link-out,
  never a separate mode;
  `nextMatchingChunk` keeps tile texts unique per round AND redistributes the stage's misses
  — an even share per remaining round, never one clumped redo; the runner's MatchingGame runs
  WITHOUT redoMissed, a missed/?-marked pair just stays uncleared and mixes into later rounds
  — express keeps its redo rounds, it has no later rounds). Matching tiles have a corner "?"
  = self-reported miss (red flash, no credit, counts as mistake — MatchingGame.dontKnow). Day-state rows
  (`lib/data/reviewPrograms.ts`): one per pair+direction+turnover-aware day, progress
  cardId→{cleared, done: credited|locked, base}; clearing the FINAL stage credits immediately;
  "Lock in progress" cashes boosts early; everything else pays out at day turnover. Misses
  replay in-stage (Again in card stages requeues at the END; matching uses redoMissed).
  DOUBLE-BOOST BUG FIXED 2026-11-21 (found via live-DB forensics with the user): boosts used
  to compute from the row's CURRENT interval, so a re-applied lock compounded 40% closer to
  the full interval each time (1−0.6²=0.64 — 기리다 went 10.9→103→158 in one night; 7 ko rows
  repaired by SQL to their single-boost values). Two holes enabled re-application: (1)
  `todayPrograms` was only set at page load, so leaving the run and re-entering the batch
  resumed PAGE-LOAD progress, forgetting locks/credits and re-arming the Lock button — now
  `updateProgress` keeps the resume map in sync; (2) no idempotency — now `WordProgress.base`
  records the pre-program interval at the first stage clear and `boostRow(state, dir,
  strength, deps, base)` always computes from it (grow-only vs current, returns the SAME
  state object when nothing moves; lockInNow/finalize skip no-op rows, lock still flags them
  done). INTERVAL HISTORY APPENDS EVERYWHERE (same session): the ℹ panel's history used to be
  appended only by the typed-forward + graduation branches, so recall-track reviews, smart
  reviews, program credits/boosts, relearn escapes, and external-session reviews grew the
  schedule invisibly — stability legitimately ≫ last history entry read as corruption (the
  ~890-row "anomaly" audit was almost entirely this display gap; only the 7 locked rows were
  real). Now appended by: all 3 session pages' recall + smart branches, `creditRow`,
  `boostRow` (real moves only), `relearnReview` (scheduled), and `externalSession.reviewRow`.
  MID-DAY PLAN EDIT (2026-11-26, user: "started with matching but want to do it differently"):
  an in-progress batch row shows an Edit button beside Continue → `openBuilderEdit` re-opens
  the builder prefilled with today's chain; Start becomes "Update program". `programRepo.open`'s
  upsert already replaced stages while keeping progress. Guard for SHORTER new chains:
  `clearedFor(id)` clamps cleared to the last stage INDEX for placement (stageIdx/active/
  currentCardId/matching-clear) so an over-cleared word queues at the crediting final stage
  instead of wedging the run; raw cleared stays for earnedStrength (slice-capped, safe).
  BUG FIXED same day: the row's `inProgress` used `cleared>0 && !done`, but a SINGLE-STAGE
  chain (matching only) credits on clear — cleared>0 implies done — so Edit never showed while
  Continue still auto-resumed. `inProgress` must MIRROR openBuilder's resume condition
  (`cleared > 0 || done` over the program's progress); keep the two in lockstep.
  RELEARN-AS-CLOZE + STANDARD PRESET (2026-11-26, user decisions): the production "Standard"
  preset is now matching → cloze (was matching → recall). A production-direction RELEARN
  review (loop or matching-remedial) presents as a CLOZE instead of the plain typed prompt —
  `profiles.relearn_cloze` (migration 135 — applied 2026-12-07, default ON), Settings → Due
  Now → "Relearning cards" select. Runner: `relearnClozeRef` (read via a SEPARATE profiles
  select — the combined-select landmine), the cloze prefetch effect also resolves
  `relearnQ.slice(0,3)` whenever the setting is on (queue set at startRun, so clozes land
  during the first matching round), and the relearn TypingMode gets `relearnClozeData`
  (clozeStrictness applied only when a cloze actually resolved; plain typed fallback when
  ineligible/offline/failed). Recognition-direction relearns stay flashcards — cloze is
  production-only. Classic session pages' relearn re-shows are NOT covered (runner only).
  RUNNER ℹ DELETE (2026-11-26, user report "where did the delete button go"): the runner's
  two CardEditModal call sites never passed `onDelete`, so the trash button only existed in
  sessions. `handleInfoDelete` now wires both — swaps a filtered batch object in (pool
  memoizes on the batch reference), prunes queue/relearnQ/relearnKind/missedStage, and
  empties-to-null the current matching chunk so the round rebuilds. Blanking a card's text
  via the edit fields does NOT delete it — the trash button is the delete path.
  RUNNER TYPED-PENALTY MARKS (2026-12-07, from the Korean "Almost without retype" report): the runner's
  TypingMode never passed `onTypedPenalty`, so accepted slips' categories were never captured — now the
  onRate wrapper consumes a `typedPenaltyRef` and records `typing_error_marks` (session parity). Programs
  write NO review events, so the 0.2/0.3 near-miss WEIGHT can't ride an event like sessions. FIRST
  attempt (2026-12-07) made the weight a growth dampener on the credit; SUPERSEDED next day by the
  user's actual intent ("it should be queued again later on"): a PENALIZED near-miss does not clear
  the stage at all — `penalizedSlipRef` is set by the onRate wrapper when weight ∈ (0,1), and
  onStageRate replays the word in-stage (same branch as misses and hinted-Hard); only a clean answer
  clears. 'Retype only' and 'Accept' strictness levels still clear on the spot. Relearn paths (loop +
  matching-remedial) deliberately untouched: a penalized almost there still counts as its rating —
  folding it into eff='again' would feed the Again×3 → ladder gate, too harsh. Classic session pages
  also untouched (they keep the event-weight semantics). The report
  itself ("Korean set to Strict but no retype on Almost") could NOT be reproduced: the ko forward_typed
  row stores spelling=penalize (verified in live DB), strictFor/clozeStrictness preserve it, and a jsdom
  mount of TypingMode with the runner's exact props shows the retype box under every deck-settings
  variant; the deployed chunks match HEAD. Prime suspect: a stale installed-PWA shell (the 2026-08-13
  failure mode) — SW cache bumped v2→v3 to force old shells out. TWO LATENT FINDS while investigating:
  (1) all 29 of the user's ko decks (and likely older decks generally) store LEGACY-SHAPED
  `grading_settings` ({allowOneTypo, accentInsensitive, caseInsensitive, ignoreParentheticals, …}) that
  the current GradingSettings reader ignores entirely — every toggle reads undefined, so e.g.
  `accentInsensitive:true` decks now enforce accents. **Migration `136_convert_legacy_grading_settings.sql`
  converts them** (prefer existing current key → legacy twin → legacy default; preserves stored
  autoPlayAudio + hybrid rows' explicit edits; idempotent). Dry-run verified, then APPLIED to the
  live DB 2026-12-07 — 677 rows converted, post-census confirms zero legacy-shaped rows remain.
  Next migration number: 137.
  (2) node_modules/psl was corrupt (dist/ missing), breaking any jsdom test run — reinstalled locally.
  MATCHING TILE CORNER BUTTONS PERSIST (2026-12-12, user: "the i and ? should not go away after you
  get it right"): `MatchingGame` now renders the "i" and "?" on MATCHED tiles too (dimmed). "i" stays
  fully functional; "?" on a matched tile is a RETRACTION ("I guessed that one") — un-matches the pair,
  counts a mistake, fires onAttempt incorrect, redo-respawns under redoMissed. The due RUNNER's
  incorrect handler additionally takes the stage clear back (`cleared` → stageIdx when `!done`) so the
  word replays in the coming rounds; a CREDITED final-stage clear stays written (FSRS review already
  happened) but the remedial written check still queues. Express: an already-credited pair keeps its
  credit (creditedRef guards the re-match); dirty blocks a second credit. Non-rating rounds auto-advance
  on the last match, so the final pair of a round can't be retro-?'d — inherent, fine.
  FAST-TRACK ARROW + PHONE FIT (2026-12-15, user decisions): a CLEANLY matched tile in the DUE RUNNER
  (no miss/"?" on that pair this board — `dirtyLocalRef` in MatchingGame) shows a "→" bottom-right:
  pressing it finishes the word NOW at `FAST_TRACK_STRENGTH = 0.65` (engine/program.ts) — an immediate
  per-word lock-in (`fastTrackWord`: boostRow at 0.65 from the idempotent base, done:'locked', interval-
  only, NO FSRS review; user wanted more than matching's 0.4 but less than a full review). Tile then
  shows ✓ and loses its "?" retraction. Hidden when matching is the final stage (`isFinalStage` — the
  match already credits) and in express/practice (prop not passed). If every word gets fast-tracked the
  done screen takes over (remaining empties; that branch renders before the matching board). PHONE:
  MatchingGame compacted below `sm:` (tile px-3 py-2 text-base, gap-2, space-y-1.5, outer space-y-3
  pb-3; corner buttons shrunk) so an 8-pair round fits one phone screen without scrolling.
  REMEDIAL CHECK STEERS THE MISSED WORD (2026-12-15, user decisions, supersedes "redistributes AND
  one remedial"): a matching miss no longer re-enters the rounds automatically — the word's path runs
  through its remedial written check: EASY = accidental miss, forgiven (missedStage cleared, matching
  stage cleared on the spot via clearWord); GOOD = resolved, word redistributes back into the rounds
  (missedStage retry as before); HARD/AGAIN = re-show the CHECK after 5 min / 1 min (`relearnDueRef`
  due-times + a 1s `clock` tick; `REMEDIAL_*_MS` consts). Plumbing: relearnId selection and the
  chunk-effect seam gate are now DUE-filtered (a cooling remedial doesn't block rounds; its word is
  excluded from fresh/retry while pending), chunk set to null (never []) when nothing's buildable,
  and when only cooling remedials remain a countdown screen shows with a "Show it now" escape hatch.
  Loop relearns untouched (no due entry = always due). relearnDueRef reset in startRun, cleaned in
  handleInfoDelete. A wrong answer on the check = eff 'again' (1 min), like before.
  BOARD HOLDS AT ROUND END (2026-12-18, user: last match auto-advanced past the fast-track arrow):
  runner matching rounds no longer auto-advance on the last match — `MatchingGame.holdAtRoundEnd`
  ({label, note, onContinue}) keeps the board up with a Continue button below (autoFocus; a window
  Enter listener also continues, ignoring INPUT/TEXTAREA/contentEditable targets), so matched-tile
  controls (→ fast-track, ? retraction) stay reachable. The runner's renderFinish screen was replaced
  by this prop (same label/missed-note logic, onContinue = setMatchChunk(null)); express/practice
  keep renderFinish + auto-advance. A retro-"?" while holding un-completes the round and the
  Continue block disappears until re-matched.
  MATCHED-TILE ↺ RESET (2026-12-18, user: misclick undo): matched tiles in the runner also show a
  "↺" bottom-LEFT (`MatchingGame.onResetMatch`, runner-only) — a PURE undo, unlike "?": un-matches
  with no mistake/dirty/remedial, and `resetMatchWord` takes back what the match earned — rewinds
  progress (cleared → stageIdx, done flag dropped) and, when a fast-track boost or final-stage
  credit was written, restores the PRE-MATCH row (`word.state` is never mutated by boostRow/
  creditRow, so upserting it is a clean DB rewind). Also clears the tile's fastTracked ✓ so a
  re-match can re-arrow. Tile corners now: i top-left, ? top-right, →/✓ bottom-right, ↺ bottom-left.
  2026-12-19 fix (user: "reset then right still counts as wrong"): ↺ also ERASES the pair's miss
  slate — MatchingGame drops dirtyLocal + missed life; the runner drops dirtyRef/missedStageRef and
  removes the pair's QUEUED remedial (kind 'remedial' only — loop relearns untouched) — so the
  re-match is judged fresh (clean clear + arrow). The mistakes ✗ counter is display-only and keeps
  the tally. Per-pair: a mismatch's OTHER pair keeps its own miss.
  PARKED WORDS (2026-12-19, user screenshot: 65 cleared words stuck behind a "Next check in 1:37"
  countdown): a word whose remedial is COOLING is excluded from the stage basis (`parkedWord` +
  `stageBasis` in the runner derivations) — stageIdx/active move on to the next stage while it
  waits; when the check comes due it preempts the card stage (existing relearn seam), a Good pulls
  the stage pointer back to matching for the word's retry round, then the card stage resumes (its
  queue re-keys via stageKeyRef). Only when EVERY remaining word is parked does stageBasis fall
  back to all remaining — that's the one genuine countdown-screen case. stage derivations now
  depend on `clock`.
  GHOST DUE COUNT FIXED (2026-12-19, user: dashboard "11 due" but the Due page said nothing due):
  `buildProgramBatches` used a strict TIMESTAMP check while the dashboard's `deckDuePools` is
  DATE-based (due any time today, turnover-aware) — rows due later today (relearn-loop timers,
  intraday snaps) counted on the dashboard but built no batch. The builder now takes
  `day: { tz, today }` instead of `now` and uses the same en-CA toLocaleDateString ≤ today rule;
  the due page passes its already-computed tz + todayRef. Tests updated (DAY const).
  NO MID-CARD PREEMPTION (2026-12-20, user: "sometime before I finish a card it randomly switches
  to a different one" — a cooling remedial's timer expiring mid-card stole the screen): two changes
  in the runner. (1) `parkedWord` no longer unparks on time — a check answered Hard/Again (has a
  `relearnDueRef` entry) stays parked until RESOLVED (Good/Easy/reset/delete), so the stage
  derivations never flip under the card on screen; a FRESH miss (no due entry) is still unparked so
  the current board plays out. `clock` no longer feeds the stage derivations. (2) `heldCardRef`
  latches the card currently rendered: the seam selection keeps it up even when a relearn comes due
  (and keeps the SAME check up if one is already showing); the due check then slots in directly
  after the held card is rated. Set at card render; cleared by onStageRate/onRelearnRate/
  handleInfoDelete/startRun. Also fixed latent: the loop-relearn branches removed `relearnQ[0]`
  (slice(1)) but the due-filtered pick may not be the head when a cooling remedial sits ahead of
  it — now they filter by the rated card's id.
  FAST-TRACK GUARANTEE + EASY JUMPS TO THE FINAL STAGE (2026-12-23, both user requests):
  (1) the "→" must DEFINITELY move the word onto its next interval — boostRow is grow-only
  and returns the SAME row when the FSRS full-Good interval can't beat the current one,
  which left dueAt in the past (word locked today, due again immediately). `fastTrackWord`
  now falls back to `rescheduleRow` (lib/program.ts, tested): dueAt = now + current
  interval, interval/memory untouched. (2) EASY on a matching-miss remedial check now sets
  the word's cleared to stages.length-1 — straight to the FINAL stage, skipping the
  re-match AND any middle stages (the old `clearedFor === stageIdx` guard silently no-oped
  for a parked word whose run had moved on, so it re-matched anyway — the user's report).
  If the run is already ON the final card stage, the word is appended to the live queue
  (it wasn't in the stage's build). Matching-as-final still credits via clearWord.
  GLOBAL AUTOPLAY HONORED EVERYWHERE (2026-11-24, user: typing in Due Now kept pausing their
  music): Settings → Audio "Auto-play audio in Study mode" (`profiles.study_mode_autoplay`,
  migration 047, default ON) was only wired into all/session — now the due RUNNER
  (`autoplayGlobalRef` ANDed into `autoplay` + gating the matching `onSpeakTarget`), the deck +
  folder session pages (ANDed into every `autoPlayAudio` prop), and express's tile-tap speak all
  honor it. Off = total silence in Due Now study; Listen buttons still play on request. No
  migration — the setting and its checkbox already existed.
  BATCH ROWS EXPANDABLE (2026-11-21): clicking a due-picker batch row (not the Start button)
  expands its word list inline — each word shows front — back (+ relearning tag) with an
  optimistic star toggle (`setStarred`; cached library Cards are immutable, so the toggle
  SWAPS `w.card` for a copy and re-sets `batches`, reverting the swap on write failure).
  The dashboard's "Study all due" button now LINKS to /study/due — the old due-picker
  popover (pairTypeDue, forward_cloze/reverse_matching launch modes) was DELETED; express/
  cloze/story pages still exist and their deep links work, they're just not launched from
  the dashboard anymore. SESSION PARITY PASS (2026-11-20, user: "reuse all the same stuff"):
  the runner re-reads the batch's cards via `cardRepo.listSessionByIds` (SESSION columns —
  **a BULK card must NEVER reach anything that writes `choices` back**: the cloze generator
  persisting onto a bulk card's null choices would CLOBBER stored distractors/synonyms/
  sentences; the render blocks on `sessionCards`), hydrates audio for the next 3 queue cards
  (`hydrateSessionAudio`), and wires per-pair typed strictness (forward_typed row), typed-
  answer OVERRIDES (load + persist), synonyms, hint button (growthFactor dampens the final
  credit via `creditRow` opts; hinted Hard replays — session rule), IPA (recognition
  direction only, transcribe-once-and-store), autoplay/Listen when the prompt shows the
  target word, and I-don't-know → replay. Cloze stage = TYPED (clozeStrictness over the pair
  strictness). PARITY PASS 2 (2026-11-20): grading uses each card's DECK gradingSettings
  (cardDeckRef via deckIdsByCard — defaults had silently broken accent acceptance), ℹ info
  modal (CardEditModal with forwardRef state + same-deck pool cards; onStateChange patches
  the pool word's row), star, prompt/answer editing, "Add as synonym", Almost (difficulty
  bump + replay, no event), deck name label, autoplay from deck settings. Still NOT in the
  runner: deck-sibling two-phase credit, confusion detection/drills, soft-wrong recall
  rating, Undo — classic sessions only.
- `features/Phrasebook (proposal).md` — DEFERRED idea (2026-09-21, nothing built): per-pair
  idioms/constructions whose mastery signal is usage in journal entries; on-demand Sonnet
  analysis stored on the entry, mastery aggregates, struggle-driven journal prompts. Read it
  before building anything phrasebook- or journal-analysis-shaped.
- `features/Catch Up.md` — spread an overdue backlog across days up to a date you pick
  (Settings → Data): deferral-damage ordering, evenly-paced relearning, why moving past-due
  dates is safe. Includes an error log for the invisible first version.
- `features/Batch Deck Import.md` — Word document → folders + decks, NO AI. Heading
  structure becomes the tree; decks saved one at a time through the normal
  duplicate check. Parser (zip + WordprocessingML + outline) in `lib/docx.ts`.
- `features/Card Connection Agent (proposal).md` — PINNED, not built. Contains the
  synonym/confusion infrastructure audit — including a real `addMember` merge bug
  worth fixing independently of the agent.
- `features/Library Export.md` — the ⚙ gear at every library level: scoped Label cards + Export as
  text/.txt/.docx/PDF. Dependency-free `.docx` writer; the export re-imports through batch import.
- `features/Card Organizer Agent.md` — the second agent: sorts existing cards into folders/decks
  from a Word document's structure or a natural-language description. Moves are deck relinks.
- `features/Goal Scheduler.md` — deadline-driven goals ("200 words by Dec 1"): the
  derived daily number, water-filled day limits, the drag-select calendar, checkpoints,
  feasibility remedies. **Never run against a real account.**

## ⚠️ Pending from 2026-06-15 session(s) — verify before relying on this

These sessions implemented and **committed/pushed**: TypingMode
never-auto-advance, the stages 3-5 same-day window (`stage3EnteredDate`,
migration 024), persisted typed-answer overrides (`typed_answer_overrides`,
migration 025), confusion-driven distractor promotion (`answer_side` /
`is_word_mixup` on `card_confusions`, migration 026), per-category
"Study" buttons + an elective-study picker on the deck detail/session pages,
elective session batch-cap (migration 027, `elective_session_limit`),
"Study [Category]" button above filtered card list, "Study ahead" button
on session done screen — see the dated subsections below for details.

As of the end of the latest session:

- `npm run build` / `npm test` **not yet confirmed** by the user for the
  latest changes (027 + "Study ahead" + category button above card list).
- Migration `027_elective_session_limit.sql` **not yet applied** in Supabase.
- Migrations `024_stage3_same_day_window.sql`,
  `025_typed_answer_overrides.sql`, and
  `026_card_confusion_word_mixups.sql` — status of application in Supabase
  is unknown (user should verify).
- `?category=` support was added to all three session pages in the latest
  session (2026-06-15): `study/[deckId]/session`, `study/folder/[folderId]/session`,
  and `study/all/session`. All three support `?category=new|learning|graduated|due`.
  Folder and all-session use a hardcoded `FOLDER/ALL_ELECTIVE_LIMIT = 20`.
  "Study ahead" in folder/all sessions is a page reload (router.push to same URL);
  the deck session tracks remainingElective in-memory for seamless continuation.
- The per-stat-box "Study" buttons were **removed** from the deck detail page
  stat boxes; the category study button appears above the filtered card list instead.
- `study/[deckId]/page.tsx`: "Study [Category]" button above filtered card list.
- `library/[folderId]/page.tsx`: "Study [Category]" button above filtered card list → folder session.
- `library/page.tsx` (pairing view): "Study [Category]" button above filtered card list → all session.

If you're picking this up: check whether these migrations are live before
assuming this work is fully deployed or debugging it as "broken".

## Locating this codebase (read this first)

The real "Lexify" app — the one deployed at lexify-flax.vercel.app — lives at:

    /Users/alexanderpapazov/Code/alex_creates/lexify

(Renamed 2026-07-09 from `.../alex_creates/lang_learn_app`; the old path no
longer exists.)

If you don't already have access to this folder, **ask the user for access
before doing anything else** (e.g. via the cowork directory-connection tool).
Do not assume any other connected folder is this project — in particular,
there is a separate, older/divergent folder elsewhere in this user's
workspace (`.../Documents/Claude/Projects/Language Learning Application/
lang_learn_app`, branded "LinguaStage") that is **not** Lexify and should not
be read or edited for Lexify work.

Once you have access, before making any changes:

1. Read this file (`CLAUDE.md`) in full.
2. Read `domain/index.ts`, all of `engine/*.ts` (`pipeline.ts`, `scheduler.ts`,
   `grading.ts`, `productionMode.ts`, `density.ts`), `lib/data/interfaces.ts`
   and the relevant `lib/data/*.ts` repo implementations, the
   `components/session/*.tsx` UI, the `app/study/**` pages, and the most
   recent `supabase/migrations/*.sql` files — enough to build an accurate,
   *current* understanding of how the pipeline, grading, scheduler,
   distractors, and confusion-tracking actually work (this file describes the
   state as of the last update, but the code is the source of truth).
3. If asked to plan or scope a change, report your understanding back to the
   user for correction first — don't start implementing until that's
   confirmed.

## What Lexify is

A Quizlet-style vocabulary app with an Anki-style spaced-repetition engine,
intended to grow into a broader language-learning tool (spoken + signed
languages, AI-assisted features). Currently focused on a Spanish↔English
vocabulary pipeline, but the domain model is language-pair-generic.

## Tech stack

- Next.js App Router + TypeScript (strict mode), all pages are `'use client'`.
- Supabase (Postgres + Auth + RLS) as the backend. SQL migrations live in
  `supabase/migrations/`, numbered sequentially (`001_...` through
  `029_...` as of 2026-06-15).
- Tailwind for styling.
- Jest for engine unit tests (`npm test`).
- `lib/dates.ts` — `getToday(tz?)` utility for timezone-aware YYYY-MM-DD dates.

## Directory layout

- `domain/index.ts` — all shared TypeScript types (`Card`, `Pipeline`,
  `PipelineStep`, `CardState`, `ReviewInput`, `ReviewEvent`, `CardConfusion`,
  `GradingSettings`, etc.). Start here when changing data shapes.
- `engine/` — pure, framework-free logic (no React/Supabase imports). This is
  the core SRS/pipeline logic:
  - `pipeline.ts` — `progressAfterReview()` (the pipeline state machine) and
    `initialCardState()`.
  - `scheduler.ts` — post-graduation spaced-repetition scheduling (interval
    growth, lapse clustering, relearn-loop, "very early review is a no-op"
    threshold).
  - `grading.ts` — `gradeTyping()` (normalizes/compares typed answers —
    case, accents, articles, slash-alternatives, parentheticals) and
    `classifyWrongAnswer()` (severity 0–1 for scheduling impact).
  - `productionMode.ts` — constants/logic for when a post-graduation review
    is typed vs. self-graded flashcard.
  - `density.ts` — smoothing helper for the due-cards forecast chart.
  - `__tests__/` — Jest tests for all of the above. Run with `npm test`.
- `lib/data/` — repository layer (Supabase access). One file per entity
  (`cards.ts`, `cardStates.ts`, `cardConfusions.ts`, `pipelines.ts`,
  `decks.ts`, `folders.ts`, `deckPreferences.ts`, `languagePairs.ts`,
  `dismissedPairs.ts`, `reviewEvents.ts`), plus `interfaces.ts` defining the
  repository contracts. **Always import the concrete repo module** — the
  `index.ts` barrel was deleted in the 2026-07-30 cleanup because nothing used it.
- `app/` — pages (App Router):
  - `study/[deckId]/session/page.tsx`, `study/all/session/page.tsx`,
    `study/folder/[folderId]/session/page.tsx` — the three study-session
    pages. They share **nearly identical** `handleAnswer` logic; when fixing
    a session bug, check whether the fix needs to be applied to all three.
  - `study/[deckId]/page.tsx` — deck detail (stats, confusions, edit links).
  - `study/[deckId]/edit/page.tsx`, `study/[deckId]/add/page.tsx` — card
    editing / AI-assisted card generation.
  - `library/`, `upload/`, `browse/`, `profile/`, `settings/`, `auth/`,
    `study/page.tsx` (dashboard with due-forecast chart).
- `components/session/` — `FlashcardMode.tsx`, `MultipleChoiceMode.tsx`,
  `TypingMode.tsx`, `RatingButtons.tsx` — the per-step UI renderers.
- `components/nav/Navbar.tsx`, `components/LanguageCombobox.tsx`.
  (The library UI lives inline in `app/library/page.tsx` as
  `LibraryPageInner` / `LibraryPageBody`; the old standalone
  `components/library/Library.tsx` was deleted in the 2026-07-30 cleanup.)
- `supabase/migrations/` — sequential SQL migrations (see below).

## Domain conventions (important — easy to get backwards)

- `Card.front` = the word/phrase in the **language being learned** (source
  language, e.g. Spanish).
- `Card.back` = the word/phrase in the learner's **native/basis language**
  (target language for translation purposes, e.g. English).
- `PipelineStep.promptSide` = which side is *shown* to the learner.
  `PipelineStep.answerSide` = which side the learner must *produce*
  (pick in multiple choice, or type).
- `step.stepType` is `'recognition'` (multiple choice) or `'typing'`.

## The learning pipeline (core feature)

Each card has a `CardState` tracking `currentStepOrder`, `correctInStep`,
`graduated`, plus SRS fields (`dueAt`, `intervalDays`, `ease`, `reps`,
`lapses`, lapse-clustering fields, typed-production fields, etc.).

`engine/pipeline.ts: progressAfterReview()` is the state machine:

- **Pre-graduation**: generically finds
  `sortedSteps.find(s => s.stepOrder > state.currentStepOrder)`. If a card
  completes `requiredCorrect` correct answers on its current step, it moves
  to the next step (or graduates if there is none). This means **adding a
  new pipeline step is just a migration insert** — no engine code changes
  needed.
- **Post-graduation**: hands off to `scheduler.ts` for interval scheduling,
  lapse clustering, and the relearn loop (3 close-together lapses sends a
  graduated card back into the pipeline at step 0).

### Default pipeline (`00000000-0000-0000-0000-000000000001`) — 5 steps

As of migration 023, the default pipeline has 5 steps (`step_order` 0–4):

0. **recognition**, prompt=front, answer=back, requiredCorrect=1 —
   Spanish shown, pick English (multiple choice with distractors).
1. **recognition**, prompt=back, answer=front, requiredCorrect=1 —
   English shown, pick Spanish.
2. **typing**, prompt=back, answer=front, requiredCorrect=2 —
   English shown, type Spanish. Must get this right **twice in a row**
   before moving on.
3. **typing**, prompt=front, answer=back, requiredCorrect=1 —
   Spanish shown, type English (only needs 1 correct, unlike step 2's 2-in-a-row).
4. **recognition**, prompt=front, answer=back, requiredCorrect=1 —
   *(new, migration 023)* one final Spanish→English multiple-choice check
   before the card graduates.

### Same-day window for stages 3-5 (migration 024, this session 2026-06-15)

The last 3 steps of the default pipeline (stages 3-5: typing back→front x2,
typing front→back x2, final front→back recognition) must all be completed
**on the same calendar day** for a card to graduate. Generically, the
"window" is `sortedSteps.slice(-3)` — the final 3 steps of *any* pipeline,
not hardcoded to the 5-step default.

- Tracked via `CardState.stage3EnteredDate` (ISO date `YYYY-MM-DD`, column
  `card_states.stage3_entered_date`, migration 024). Set to "today" whenever
  the card enters the window's first step (stage 3).
- In `engine/pipeline.ts: progressAfterReview()`: when the learner passes a
  step *inside* the window (but not the first step of the window) on a
  different calendar day than `stage3EnteredDate`, the card is sent back to
  the window's first step (stage 3), `correctInStep` resets to 0, and
  `stage3EnteredDate` is reset to today (restarting the window).
- `stage3EnteredDate: null` (new/legacy cards that haven't reached the window
  yet) skips this check entirely — backward compatible.
- This rule is **independent of and coexists with** the typing-mistake-streak
  → stage-1 redo below: that path returns via spread and leaves
  `stage3EnteredDate` untouched, so a stage-1 redo doesn't reset the same-day
  window's start date.

### Typing-mistake-streak → multiple-choice redo (migration 022)

Tracked via `CardState.typingMistakeStreak` / `typingFailCycles` (stored
per-card, not per-step, so it applies whether the learner is typing Spanish
*or* English):

- 3 wrong typing answers in a row = 1 "fail cycle" (streak resets to 0).
- On the **3rd fail cycle** (i.e. 9 wrong-in-a-row typing answers, in groups
  of 3), the card is sent back to `sortedSteps[0]` (step 0), which naturally
  flows through step 1 too — so the learner redoes **both** recognition
  directions before resuming typing.
- A correct typing answer resets `typingMistakeStreak` to 0 immediately.

### TypingMode never auto-advances (this session, 2026-06-15)

`components/session/TypingMode.tsx`:

- Checking an answer never auto-advances. The learner must press **Continue**
  or hit **Enter** (inputs/buttons are auto-focused) to move to the next
  card, in every scenario — including after a correct "retype the answer"
  step.
- Wrong answers (and answers marked "Override as incorrect") require
  retyping the correct answer. Once `gradeTyping()` says the retype is
  correct, a Continue button appears (Enter also works); advancing always
  counts as rating `'again'`.
- Override controls are labeled **"Override as correct"** /
  **"Override as incorrect"** / "Undo override" (renamed from "Actually mark
  right/wrong" this session).

### Persisted typed-answer overrides (migration 025, this session 2026-06-15)

`typed_answer_overrides` table (one row per `user_id, card_id, answer_side,
answer_text`, `answer_text` stored as `gradeTyping()`'s `normalizedUser`) +
`lib/data/typedAnswerOverrides.ts: SupabaseTypedAnswerOverrideRepository`
(`listForUser`/`add`/`remove`, imported directly from its own module, same as
`cardConfusions` — this is now the only import style, since the `lib/data/index.ts`
barrel was deleted in the 2026-07-30 cleanup).

- All 3 session pages load every override for the user once at session start
  into a `Map<string, Set<string>>` keyed by `` `${cardId}:${answerSide}` ``,
  and pass the relevant set to each `TypingMode` as `overrideAnswers`, plus a
  `handleOverrideAnswer(cardId, answerSide, answerText, accept)` callback as
  `onOverrideAnswer` (fire-and-forget, `.catch(console.error)`).
- In `TypingMode.tsx`: `check()` computes `gradeTyping()`'s `normalizedUser`
  and treats the answer as correct (`viaOverride: true`) if it's a naturally
  wrong answer that matches a persisted override — shown as "(remembered
  override)".
- `setOverrideAndPersist()` wraps the three override buttons:
  - "Override as correct" on a naturally-wrong answer → persists an add.
  - "Override as incorrect" on an answer that was correct *only* via
    `viaOverride` → persists a remove. Naturally-correct answers marked
    incorrect stay session-local (not persisted), as before.
  - "Undo override" reverses whichever of the above the current `override`
    state represents.

## Elective study mode (this session, 2026-06-15)

Two related additions, both scoped to `study/[deckId]/page.tsx` (deck detail)
and `study/[deckId]/session/page.tsx` (session) only — **not** `study/all` or
`study/folder/[folderId]`.

### Per-category "Study" buttons (deck detail page)

Each of the 4 stat boxes (Unlearned / Learning / Graduated / Due Now) now has
its own "Study" button below the existing clickable filter-link area, linking
to `/study/[deckId]/session?category={new|learning|graduated|due}`. The
button is disabled (greyed `<span>`, not a link) when that category's count is
0.

### `?category=` queue building (session page)

`study/[deckId]/session/page.tsx` reads `?category=` via `useSearchParams()`.
When present (`StudyCategory = 'new' | 'learning' | 'graduated' | 'due'`),
`load()` takes an early branch that builds the queue from **only** that
category — matching the deck-detail stat counts exactly — and skips all
new-card-budget / daily-limit logic entirely:

- `new` → cards with no `CardState` (via `initialCardState()`).
- `learning` → cards with a state where `!graduated`.
- `graduated` → cards with `state.graduated === true` (any due date).
- `due` → cards with `state.graduated === true && dueAt <= now`.

Each category's queue is shuffled and passed to the shared `finalizeQueue()`
helper (prefetch + confusion-promotion — extracted from the old inline logic
so it can run from multiple call sites). `electiveSession` is set to `true`
and the in-session banner shows a category-specific message
(`CATEGORY_BANNER`). If the category is empty, the "done" screen shows
`CATEGORY_EMPTY_MESSAGE[category]` instead of the generic "all caught up"
copy.

### Elective session batch cap (migration 027)

Elective and category sessions are capped at a configurable number of cards
per batch (default: 20). Controlled via `DeckPreferences.electiveSessionLimit`
(`user_deck_preferences.elective_session_limit`): `null` → 20 (default),
`0` → no cap, positive integer → cap at that value.

- **As of 2026-06-15 (refactor)**: `DeckSettingsPanel` no longer shows a
  separate "Cap elective/study-ahead sessions" section. The elective cap is
  now always set equal to `cardsPerSession` when batch mode is on, and 0
  (disabled) when batch mode is off. `handleSave()` sets
  `electiveSessionLimit = cardsPerSessionOn ? cardsPerSession : 0`.
- In `study/[deckId]/session/page.tsx`, after building any elective/category
  queue, the first `batchLimit` cards go into the session queue and the rest
  are stored in `remainingElective` state.
- The session done screen shows a "Study ahead (N more)" button when
  `electiveSession && remainingElective.length > 0`. Clicking it runs
  `continueElectiveSession()`, which pulls the next batch from `remainingElective`
  and calls `finalizeQueue()` without a page reload.
- `study/[deckId]/page.tsx`: when a category filter is active (`?filter=`),
  a "Study [Category]" button now appears above the filtered card list,
  linking to `?category=` on the session page.

### Elective picker (session page, no `?category=`)

Previously, when the normal new/due queue was empty, the session silently
auto-loaded not-yet-due graduated cards ("electiveCards"). This is now a
user choice:

- If `unlearnedCards` (beyond today's budget) and/or `electiveCards`
  (graduated, not yet due — "early review") are non-empty, `load()` sets
  `electivePickerData` and `showElectivePicker = true` instead of
  auto-starting.
- The `ElectivePicker` component (bottom of the session page file) shows a
  checkbox per non-empty category ("Unlearned" / "Early review"), each
  pre-checked, with a "Start studying" button (disabled if both are
  unchecked).
- `startElectiveSession({ unlearned, earlyReview })` combines the selected
  pools, shuffles, sets `electiveSession = true`, and calls
  `finalizeQueue()`.
- If *both* pools are empty, the old "Session complete!" screen is shown
  as before (nothing to elect into).

### TypingMode Enter-to-submit/Enter-to-continue — already correct, no change

Verified against the existing implementation (see "TypingMode never
auto-advances" above): the typing input's `onKeyDown` already calls `check()`
on Enter, and the resulting "Continue" / retype-Continue buttons are
`autoFocus`, so a second Enter press already advances. No code change was
needed for this.

## Wrong-answer ("confusion") tracking

`card_confusions` table (migration 021, extended by migration 026) +
`record_card_confusion` RPC + `lib/data/cardConfusions.ts:
SupabaseCardConfusionRepository.record()` /
`listForCard()`/`listForUser()`. Surfaced in the deck detail page's card
stats (CardEditModal-equivalent).

As of this session (2026-06-15), all 3 session pages' `handleAnswer` record
**every** wrong answer — multiple-choice pick or typed response, in either
direction — not just the original "English shown → pick Spanish, picked
wrong" case. The "confused with" card lookup uses `step.answerSide` to know
whether to match against `card.front` or `card.back` of the candidate cards.

### Confused words promoted to multiple-choice distractors (migration 026, this session 2026-06-15)

Addresses the former backlog item "Confusions aren't fed back into
distractors".

- `card_confusions` gained two columns: `answer_side` ('front'/'back' — which
  side the learner was asked to produce) and `is_word_mixup` (boolean —
  true if `confused_text` is a genuinely different word, not just a typo).
  `record_card_confusion()` now takes `p_answer_side` and `p_is_word_mixup`
  in addition to the existing params; on conflict, `is_word_mixup` is OR'd
  (once word-level, stays word-level) and `answer_side` is overwritten with
  the latest value. Existing rows (pre-migration) default to
  `answer_side='front'`, `is_word_mixup=true` (the original use case was
  always a multiple-choice pick on the front side).
- `engine/grading.ts: isDifferentWordMistake()` — new pure helper, true when
  `classifyWrongAnswer()` would return 1.0 for a non-blank answer (i.e.
  "essentially a different word", not a typo/spelling/accent/article slip).
  Has Jest tests in `engine/__tests__/grading.test.ts`.
- In each session page's `handleAnswer`, `isWordMixup` passed to `record()`
  is `true` for recognition-step wrong picks (always a real word) and, for
  typing steps, `isDifferentWordMistake(userAnswer, expected, gradingSettings)`
  — so repeatedly *mistyping* the same word doesn't count, but repeatedly
  typing a *different real word* does.
- `lib/distractors.ts`:
  - `CONFUSION_PROMOTION_THRESHOLD = 3` — how many times a word-level mix-up
    must recur before being promoted.
  - `promoteConfusionDistractor(card, side, confusions)` — pure function.
    If `card.choices[side]` already has a full cached distractor set
    (`OPTIONS_NEEDED - 1` entries) and the highest-count eligible confusion
    (`answerSide === side && isWordMixup && count >= THRESHOLD`, not already
    a distractor, not the correct answer) exists, returns updated
    `CardChoices` with that confusion word swapping in for the *last*
    existing distractor. Returns `null` (no-op) if `choices[side]` isn't
    fully populated yet — promotion is deferred to a later session once AI
    choices are cached, to avoid racing with `ensureChoicesGenerated()`'s
    cache write.
  - `promoteConfusionDistractors(items, confusionsByCard, onCached)` —
    background pass (same shape as `prefetchChoices`) that persists the
    above via `cardRepo.update({ choices })` and reports through `onCached`.
- All 3 session pages: at session load, fetch
  `SupabaseCardConfusionRepository().listForUser()` once, group by
  `cardId`, and run `promoteConfusionDistractors()` for every upcoming
  recognition step in the queue (not just `slice(1)` — no AI calls, so it's
  cheap), wired to the existing `handleChoicesCached` callback.

## Migrations

**Layout (2026-07-22):** migrations `001`–`104` are archived under
`supabase/migrations/archive/` (all already applied) so the top level shows only
the newest few — no scrolling to find the next one to run. New migrations are
numbered sequentially at the top level (`supabase/migrations/1NN_*.sql`); move
them into `archive/` once they're comfortably live. Nothing reads the directory
programmatically (migrations are pasted into the Supabase SQL editor by hand), so
this is purely organizational. **Latest applied: `104_goal_deferrals.sql`.**
**PENDING at top level: `105_reverse_dormancy_backfill.sql` — MUST be run** (per-direction
dormancy; without it every existing dormant card's recognition reviews come back at once).
Next migration number after that is `106`.

Sequential, in `supabase/migrations/`. Latest is `029`:

- `001_initial.sql` … `020_scheduler_v2.sql` — core schema, folders, language
  pairs, shared cards, scheduler v1→v2, lapse clustering.
- `021_card_confusions.sql` — `card_confusions` table + RPC.
- `022_typing_streak_redo.sql` — typing-mistake-streak → MC redo (pipeline
  logic was already generic; this migration's SQL content should be checked
  if you need the exact DDL).
- `023_pipeline_step5_recognition_redo.sql` — adds pipeline step 4 (final
  Spanish→English MC) to the default pipeline.
- `024_stage3_same_day_window.sql` — adds `card_states.stage3_entered_date`
  (DATE, nullable) for the stages 3-5 same-day-window rule.
- `025_typed_answer_overrides.sql` — adds `typed_answer_overrides` table
  (owner-RLS) for persisted typed-answer overrides.
- `026_card_confusion_word_mixups.sql` — adds `answer_side` and
  `is_word_mixup` to `card_confusions` and updates `record_card_confusion()`
  to accept them; used to promote recurring word-level mix-ups into
  multiple-choice distractors.
- `027_elective_session_limit.sql` — adds `elective_session_limit INTEGER`
  (nullable) to `user_deck_preferences`. NULL = default (20 cards/batch),
  0 = no cap, positive integer = cap at that value.
- `028_language_pair_flags.sql` — adds `flag TEXT` (nullable) to
  `language_pairs` for per-pair custom flag emoji. NULL = use the language's
  default flag from `lib/languages.ts`.
- `029_profile_timezone.sql` — adds `timezone TEXT` (nullable) to `profiles`.
  NULL = UTC. Controls which calendar day is "today" for daily study tracking.

**Migrations are not auto-applied.** When you add one, tell the user to run
it in the Supabase SQL editor (or via CLI) — don't assume it's live just
because it's committed. If a feature seems "not working" in the deployed
app, first check (a) was the migration applied, and (b) was the code
built/pushed/deployed.

## Standing operational rules (do not drop these)

- **Commit/push commands must always be given directly in the chat as a code
  block — never written to a file.** The user runs them locally.
- **Always use this exact commit pattern** — stage everything, one commit, push immediately:
  ```
  git add .
  git commit -m "Your message here"
  git push
  ```
- **All bracket-containing route paths** (e.g. `[deckId]`, `[folderId]`)
  **must be quoted** in every git command, due to zsh glob expansion.
- The `mcp__workspace__bash` sandbox has a persistent mount error for this
  project's folder (`failed to mount ... as Language Learning Application` /
  similar for `lexify`/`lang_learn_app`) — assume it's broken unless you've just
  verified otherwise. Give build/test/migration/commit commands as chat code
  blocks for the user to run locally and paste results back.

## Library pair-grid improvements (2026-06-15)

- `lib/languages.ts`: Added `nativeName` (language name in its own language, e.g. "Français" for French) and `flag` (emoji flag) fields to every `Language` entry. Added `langNativeName(code)` and `langFlag(code)` helpers. Signed languages (ASL, BSL) keep English abbreviations as their native name. The `Language` interface now includes these two new fields — any code importing it via `LANGUAGES` or the helpers should be checked if the type shape matters.
- `lib/data/languagePairs.ts`: Added `updatePositions()`, `updateFlag()`, updated `create()` to accept optional `flag`, updated `rowToPair()` to read `flag`.
- `lib/flagOptions.ts`: New file — ~130 country flags with names for the flag picker.
- `supabase/migrations/028_language_pair_flags.sql`: Adds `flag TEXT` (nullable) to `language_pairs`. **Must be applied in Supabase before flag-picker will persist.**
- `domain/index.ts`: `LanguagePair` now has `flag: string | null`.
- `app/library/page.tsx`: Library pair boxes show native language names + per-pair custom flag (falls back to default). Boxes are draggable — left half = insert before, right half = insert after; accent border shows drop position. Drag image = source language flag emoji. Flag picker modal to change existing pair flags. Flag picker inline in "New language" form. Fix: drag-and-drop uses refs (`draggingPairKeyRef`, `pairDropPosRef`) to avoid stale-closure bugs; `effectAllowed='move'` and `dropEffect='move'` suppress the green "+" cursor.
- **Fix (2026-06-15 continued): `← Library` back button now works.** Root cause: `LibraryPageBody` was relying on `useSearchParams()` in `LibraryPageInner` to re-render and change the `key` prop when navigating from `/library?source=X&target=Y` back to `/library`. In Next.js 16 + React 19 this re-render was not reliably firing for same-route navigation when removing all params. Fix: `LibraryPageBody` now manages `pairSource`/`pairTarget` as local state (initialized from URL props, synced via `useEffect` for browser back/forward). The "← Library" button sets state to null directly and also pushes URL. The pair-box `<Link>` onClick also sets state. The `key`-based remount in `LibraryPageInner` is kept as a fallback for programmatic navigation.

## Session features (2026-06-15 continued)

### "I don't know" button (all 3 session pages)

`components/session/MultipleChoiceMode.tsx`:
- New `onIDontKnow?: () => void` prop. Renders a subtle "I don't know" link
  below the prompt (before the learner commits to a choice). Clicking it calls
  the callback; the parent applies the penalty.

All 3 session pages (`study/[deckId]/session`, `study/folder/[folderId]/session`,
`study/all/session`):
- `handleIDontKnow`: runs `progressAfterReview` 3 times with `rating:'again'`
  (heavier SRS penalty than a single wrong answer), records 3 review events,
  upserts the final state, then re-queues the card `IDONTKNOW_REQUEUE_OFFSET = 4`
  slots ahead so it resurfaces this session.
- `handleUndoIDontKnow`: restores the pre-IDontKnow state via `stateRepo.upsert`,
  removes the re-queued copy (tagged `idontknow: true` on `SessionCard`), inserts
  the card at the current queue index, and clears the undo state.
- `iDontKnowUndo` state holds `{ cardId, prevState }`.
- An undo banner appears above the current card while `iDontKnowUndo` is set.
  Banner is cleared when any other answer is submitted.

### Timezone in settings (migration 029)

`supabase/migrations/029_profile_timezone.sql`: adds `timezone TEXT` (nullable)
to `profiles`. NULL = UTC.

`app/settings/page.tsx`: new "Time zone" panel with a select populated from
`Intl.supportedValuesOf('timeZone')` (falls back to a text input). Auto-detects
the browser's timezone as default. Saved to `profiles.timezone`.

`lib/dates.ts`: new `getToday(tz = 'UTC'): string` helper that returns the
current date as YYYY-MM-DD in the given IANA timezone.

All 3 session pages: load `profiles.timezone` at session start and use
`getToday(tz)` instead of `now.toISOString().slice(0, 10)` for the `today`
variable (used for `introducedToday` counts and in-code date comparisons).

**Migration `029_profile_timezone.sql` must be applied in Supabase before
timezone settings take effect.**

### Synonym-aware multiple choice (no migration needed)

`domain/index.ts`: `CardChoices` extended with optional `frontSynonyms?: string[]`
and `backSynonyms?: string[]` — lists of words/phrases that are valid alternate
answers and should be accepted as correct, not shown as distractors.

`app/api/distractors/route.ts`: updated prompt explicitly asks the AI for
non-synonym distractors (same semantic category, different denotation) and also
returns `frontSynonyms`/`backSynonyms` lists for the correct answer. The
response now includes these in `choices`. max_tokens bumped to 800.

`lib/distractors.ts`:
- `isPotentialSynonym(correct, candidate)`: heuristic filter — returns true if
  one string contains the other, or if they share a prefix of length ≥ 3.
- `deckFallback`: filters out potential synonyms before choosing random sibling
  values, so "puppy" doesn't get "pup" or "puppy dog" as distractors.
- `buildOptions`: strips known synonyms from the cached AI distractor pool
  before building options (prevents old cached synonyms from appearing).

`components/session/MultipleChoiceMode.tsx`:
- If the learner picks a synonym of the correct answer, it's accepted as correct
  and shown in amber with a "(synonym)" note. The green highlight remains on the
  exact-match correct answer.

## Graduated card review direction (2026-06-20)

Post-graduation ("due now") reviews always show **English (native / `card.back`) as the prompt** and ask the learner to **produce Spanish (target / `card.front`)**. This is enforced in all 3 session pages with:

```ts
const reviewPromptSide: CardSide = state.graduated ? 'back' : step.promptSide
const reviewAnswerSide: CardSide = state.graduated ? 'front' : step.answerSide
```

These two derived variables replace `step.promptSide`/`step.answerSide` everywhere for graduated cards: in `handleAnswer` (event recording, confusion tracking, `wrongSeverity` calculation), `handleIDontKnow` (event recording), and in the render (both `FlashcardMode` and `TypingMode` components). Pre-graduation steps continue to use the pipeline step's configured sides unchanged.

Background: when a card graduates from step 4 (the final recognition step, `prompt=front`/`answer=back`), `state.currentStepOrder` stays at 4. Without this override, graduated cards would continue showing Spanish and asking the learner to produce English — the opposite of long-term retention review.

## Study dashboard — "Study all due" button (2026-06-20)

`app/study/page.tsx`:
- **`totalDue`** is now `global.dueNow` only (previously included `global.learning`).
- **Button when `dueNow > 0`**: links to `/study/all/session?category=due` (was `/study/all/session` without the filter, which included learning pipeline cards).
- **Button when `dueNow === 0`**: renders a disabled `<button>` with text "No cards due" (was an opacity-dimmed link + separate "Nothing due right now" text).

## TypingMode Enter double-trigger fix (2026-06-20)

Pre-graduation typing cards were auto-advancing after a single Enter press. Root cause: pressing Enter on the text input called `check()`, React committed the render (showing the Continue button with `autoFocus`), and the browser's `keypress` event then fired on the now-focused button, triggering its click. Fix: removed `autoFocus` from the Continue button and replaced with `useRef` + `useEffect` + `setTimeout(100ms)`. The button only gets focus 100ms after the result appears — well after the original key event cycle has finished.

## Day turnover setting (2026-06-20)

Allows night-owl users to count late-night study sessions as part of the previous calendar day.

- **Migration `031_day_turnover_hour.sql`**: adds `day_turnover_hour INTEGER NOT NULL DEFAULT 0` to `profiles`. 0 = midnight (no adjustment).
- **`lib/dates.ts: getToday(tz, turnoverHour)`**: new optional `turnoverHour` parameter (0-23). If the current local hour is before `turnoverHour`, returns yesterday's date in the user's timezone — so studying at 3 AM with turnoverHour=4 counts as the previous calendar day.
- **Settings page**: "Day turnover time" select (12:00 AM to 12:00 PM in hourly steps) inside the Time zone panel. Loaded and saved with `day_turnover_hour` in `profiles`.
- **All 3 session pages**: load `day_turnover_hour` alongside `timezone` from profiles, pass both to `getToday()`.

## "I don't know" UX overhaul (2026-06-15)

- **No more banner**: removed the "Marked 'I don't know' — heavy penalty applied. Undo" banner and all undo state/logic from all 3 session pages.
- **Answer revealed in-card**: pressing `?` no longer auto-advances. Instead:
  - *MultipleChoiceMode*: `?` sets `revealed=true` and `selected=correct`, showing the correct answer highlighted green. Continue (via new `onAdvance` prop) advances.
  - *TypingMode*: `?` in corner of prompt card sets `revealed=true`, shows expected answer in the input (disabled, faded), shows a neutral "Answer: [expected]" panel. Continue via `onAdvance` advances. The old "Don't know" button is removed.
- **Penalty is context-sensitive** (as of 2026-06-20): pre-graduation cards get 3× `again`; graduated/due cards get 1× `again` (same as a regular "Again" rating — the triple penalty was too harsh for long-term review). The loop count is `const penaltyCount = state.graduated ? 1 : 3`.
- **`iDontKnowCount`**: `CardState.iDontKnowCount` (integer, default 0) tracks cumulative `?` presses per card. Requires migration `030_i_dont_know_count.sql`. `initialCardState()` initializes to 0. All 3 session pages increment and persist it on each press.

## TypingMode synonym detection (2026-06-15)

`components/session/TypingMode.tsx`:

- New `synonyms?: string[]` prop — accepted alternate phrasings for the answer side, sourced from `card.choices.frontSynonyms` / `card.choices.backSynonyms`.
- `result` state shape extended with `viaSynonym: boolean`.
- `check()` now also tests the typed input against each synonym using the same `gradeTyping()` normalization. If a synonym matches, `viaSynonym = true` and the answer is counted correct.
- Display: a synonym match shows "Correct! (synonym)" in amber, plus a "The original term is: [expected]" note below. The learner can still press "Override as incorrect" to force the card back (ensuring they can recall the exact canonical form, not just a synonym).
- When overridden as incorrect, the "(synonym)" note and "The original term is:" line are hidden (the card enters the wrong-answer retype flow as normal).

All 3 session pages pass:
```tsx
synonyms={step.answerSide === 'front' ? (card.choices?.frontSynonyms ?? []) : (card.choices?.backSynonyms ?? [])}
```
to each `TypingMode` usage (2 per page — pre-graduation and graduated/graded-review).

## CardEditModal info panel additions (2026-06-15)

`app/study/[deckId]/page.tsx` — `CardEditModal` info (ℹ) panel:

- Added a **Distractors** section to the `showStats` panel (always shown, not gated on `state`). Displays the cached `card.choices` pools:
  - "Prompt [source] → pick [target]" — `choices.back` (wrong target-language options)
  - "Prompt [target] → pick [source]" — `choices.front` (wrong source-language options)
  - Target synonyms (green chips) — `choices.backSynonyms`
  - Source synonyms (green chips) — `choices.frontSynonyms`
  - If `choices === null`: italic "Not yet generated" message
- Section appears before "Often confused with".
- Uses `langName()` (imported from `@/lib/languages`) for language display names.

## DeckSettingsPanel UX refactor (2026-06-15)

`app/study/[deckId]/page.tsx` — `DeckSettingsPanel`:

- **Scrollable modal**: split into sticky header + `overflow-y-auto flex-1` body + sticky footer (Save/Cancel). `max-h-[85vh]` on the panel prevents it from overflowing the viewport.
- **Merged batch/elective cap**: removed the separate "Cap elective/study-ahead sessions" checkbox. The single "Study in fixed-size batches" checkbox now controls both `cardsPerSession` and `electiveSessionLimit` (both set to the same number). Updated description copy to reflect this.
- **Reset menu**: removed the two inline reset buttons at the bottom. Added a red ↺ icon button in the header (left of ✕) that opens a small dropdown with three options: "Reset backlog", "Reset distractors", "Reset all progress". Each triggers its own `ConfirmDialog`.
  - Reset backlog: calls existing `prefRepo.resetDeckBacklog()` (unchanged).
  - Reset distractors: clears `choices = null` for all cards in the deck via a direct Supabase `update().in('id', cardIds)`, then triggers background `prefetchChoices()` regeneration. Does NOT touch `card_states`.
  - Reset all progress: calls existing `deckRepo.resetProgress()` (SQL RPC, clears both `card_states` and `choices`), then triggers background `prefetchChoices()`.
- All three reset operations share `resetting`/`resetError` state (only one runs at a time).
- **Fix**: reset menu now uses `top-full mt-1 right-0` (drops below the header row) instead of `top-0 right-6` (which overlapped the ↺ button and prevented clicking it again to close).

## Disabled review tracks ghost their Due Now cards (2026-07-05)

When a language pair disables a review track (the "Enable review tracks"
checkboxes in the pair settings — Typed production / Recall self-grade /
Reverse recall), that track's due cards are now **filtered out of Due Now**
(ghosted) but their scheduling data is untouched, so re-enabling the track
brings them straight back.

- The three flags live on their own answer_field rows (`forward_typed_enabled`
  on the forward_typed row, `forward_recall_enabled` on forward_recall,
  `reverse_recall_enabled` on reverse_recall) — so reading them needs all three
  rows, not just forward_typed.
- `lib/sessionLimits.ts`: `buildEnabledTracksMap(rows)` →
  `Map<'${src}|${tgt}', EnabledTracks>` (built from
  `SupabaseUserSchedulerParamsRepository.listForUser()`), and
  `trackEnabled(tracks, reviewTrack, isReverse)` (legacy reviews count as typed).
- All 3 session pages gate every graduated due-push (`reviewTrack` 'typed' /
  'recall' / 'legacy', and the reverse-direction rows) on `trackEnabled(...)`,
  keyed by each card's deck pair (correct for multi-pair all/folder sessions).
- Note: the study-dashboard due **counts** are not yet track-filtered, so a
  ghosted card can still be counted there (session queue is correct).

## Card dormancy (2026-07-05)

A card can go **dormant** — stays in the deck, manually reviewable, but never
becomes due automatically. **Migration 068** adds `card_states.dormant` (bool) +
`dormancy_threshold` (int, null=never), canonical on the forward row.

- **Trigger**: after a graduated **production** review (typed/self-graded forward
  track — reverse ignored), if `reps >= dormancyThreshold` → `dormant = true`.
  Wired in all 3 session pages right before the production `stateRepo.upsert`.
- **i-menu** (`CardEditModal`): "Go dormant after N production reviews" (Set/Clear)
  + "Wake from dormancy" / "Make dormant now". Status shows **Dormant**.
- **Excluded from Due Now everywhere**: all 3 session queues (forward + reverse
  rows), the dashboard `dueNow` count + forecast (`buildForecastDays` +
  `forecastCards`), and `lib/folderStats.ts` counts.

### Dormancy is PER-DIRECTION (2026-07-28, migration 105)

Previously the FORWARD row's `dormant` was a master switch: every Due Now surface skipped a card's
reverse row when the forward row was dormant. That made the ℹ panel's "Resume recognition" a no-op on
a dormant card — you could flip the reverse flag and nothing came back. Now **each direction gates on
its own `dormant` flag**; the forward row's dormancy pauses production only. (The forward *graduated*
check on reverse rows STAYS — that's about graduation, not dormancy.)

- **Migration `105_reverse_dormancy_backfill.sql` MUST BE APPLIED** — it copies forward dormancy onto
  existing reverse rows. Without it, every existing dormant card's recognition reviews become due at
  once the moment this code deploys.
- **Whole-card pauses must set BOTH rows.** Two paths do: the ℹ panel's "Make dormant now" (via
  `setDormancy(..., 'all')` — new `direction: 'all'` mode updates every row for the card and returns
  the forward one), and **auto-dormancy** (reps >= `dormancyThreshold`), which previously wrote only
  the forward row — it now also calls `markReverseDormant` (`lib/dormancy.ts`) at all 6 session-page
  sites (smart + forward branches × 3 pages). Miss that and "go dormant after N reviews" would leave
  recognition running.
- **UI**: when a reverse row exists the panel shows two status lines with independent
  Pause/Resume for production and recognition; "Wake from dormancy (both)" appears only when BOTH are
  dormant, otherwise the per-direction controls do the work.
- **Known gap**: `markReverseDormant` uses `setDormancy`, which has no offline local-store path, so an
  auto-dormancy trigger that fires OFFLINE pauses production only (the forward flag rides the normal
  offline state upsert). Best-effort by design — it swallows both that and the no-reverse-row case.
- Sites that changed: `lib/dueStatus.ts`, `app/study/page.tsx` (reverseDueOn + the forecast's
  per-row dormancy filter), and the reverse-queue builders + the all-session `moreDue` re-check (which
  had never checked the reverse row's own flag at all — it could inflate "Continue (N)").
- Tested in `lib/__tests__/dueStatus.test.ts` ("dormancy is per-direction").
- **`?category=dormant`** studies dormant cards (they **stay dormant** — elective).
- **Dormant stat box** (neutral/white, after Due Now) + **"Dormant"** card-list
  label at deck detail, folder (`library/[folderId]`), and library-pair
  (`library/page`) views. `StudyCategory`/`FilterKey` unions extended with
  `'dormant'`; `FolderCounts` gains `dormant`.

## FSRS Due Now scheduler (Stage 2 complete, 2026-07-10)

Graduated cards are now scheduled by an FSRS memory model (Difficulty +
Stability + Retrievability) instead of the legacy interval-multiplier scheduler.
Learning (pre-graduation) is untouched — the ladder/pipeline still runs it.

- **`engine/fsrs.ts`** — pure FSRS-5 math: `retrievability`, `intervalForRetention`
  (retention clamped 0.70–0.97), `nextDifficulty`, `initialStability/Difficulty`,
  `stabilityAfterSuccess`/`stabilityAfterLapse`, `reviewCard`. `DEFAULT_FSRS_CONFIG`
  = 19-weight FSRS-5 defaults, requestRetention 0.9.
- **`engine/dueNow.ts`** — the Due Now decision layer over the math:
  - `reviewDueNow(state, grade, elapsedDays, cfg)` — clean Hard/Good/Easy advance
    (Hard grows slower, no auto-jump); Again → 5-min relearn loop. Relearn gate:
    Hard = 10-min loop (no exit/reset), needs **two Goods in a row** to escape
    (first Good = 20-min loop), Easy escapes immediately, **three Agains in a row
    → `sendToLadder`** (un-graduate).
  - `scheduleGraduatedFsrs(cur, grade, cfg)` — lazily seeds D/S for pre-FSRS cards
    (`seedDifficulty = clamp(5 + 0.7·lapses)`, `seedStability = max(0.5, interval)`),
    returns `{difficulty, stability, relearning, goodStreak, againStreak,
    intervalDays|null, dueInMinutes|null, sendToLadder}`.
  - `gradeFromTyped({status, slip, strictness, chosen})` — maps a typed answer to a
    grade using the 3-way strictness slider (penalize→Again, retype→Hard,
    accept→chosen; wrong→Again).
- **Data model** — `CardState` gained `difficulty|null`, `stability|null`,
  `relearning`, `goodStreak`, `againStreak` (migration **074_fsrs_state.sql** —
  **must be applied**). `initialCardState` + `lib/data/cardStates.ts` mappings updated.
- **Session-page wiring (all 3 pages)** — in `handleAnswer`, both the recall/reverse
  track and the forward graduated track call `scheduleGraduatedFsrs` instead of
  `scheduleNext`. `progressAfterReview` still runs for its production bookkeeping
  (typed accuracy window, forced-typing, reps/lapses); FSRS only overrides the
  schedule (D/S, dueAt, intervalDays, relearn gate). Relearn re-uses the existing
  10-min relearn pool (via `relearningStep = 1`). `sendToLadder` resets the forward
  row to `initialCardState` (un-graduate); the rare recall-track `sendToLadder` is
  treated as one more 5-min loop for v1.
- **Stage 3 (backfill) — migration `075_fsrs_backfill.sql`**: seeds D/S for all
  already-graduated rows up front (same formulas as the lazy seed), per direction
  (forward → typed interval, reverse → recall interval). Idempotent — only touches
  graduated rows with NULL difficulty/stability, so it never overwrites a card that
  already has a reviewed FSRS state. **Must be applied.**
- **Stage 4 (per-pair retention) — migration `076_fsrs_request_retention.sql`**:
  adds `user_scheduler_params.request_retention` (real, default 0.90), surfaced on
  `SchedulerParams.requestRetention` (canonical on the forward_typed row, like the
  strictness levels). The three session pages pass
  `{ ...DEFAULT_FSRS_CONFIG, requestRetention: schedulerParams.requestRetention }`
  to `scheduleGraduatedFsrs` (engine still clamps effective retention to 0.70–0.97).
  UI: a "Target retention" slider (80–95%) in the per-pair SRS settings modal in
  `app/library/page.tsx` (`handleSrsRetention`). **Must apply migration 076.**
  Note: all/folder sessions span multiple pairs but use the single loaded
  `schedulerParams` row for retention — same existing limitation as `scheduleNext`.
- **Polish pass (2026-07-10)** — four refinements on top of Stages 1–4:
  1. **Interval fuzz + redistribute.** `engine/fsrs.ts: fsrsFuzzRange(intervalDays)`
     returns the `[minDays, maxDays]` window (±5%, ≥1 day; no fuzz under 2.5 days).
     At scheduling time the session pages feed this window to `smoothDueDate`
     (density smoothing) so same-day batches don't pile up on one future day. The
     "Redistribute" buttons (`app/settings/page.tsx` global, `app/study/page.tsx`
     per-forecast-day) now compute each graduated card's movable window from
     `fsrsFuzzRange(scheduledIntervalDays)` — the same window it was scheduled in —
     instead of the retired legacy multiplier range.
  2. **`sendToLadder` → CURRENT ladder.** On a forward 3-Agains-in-a-row un-graduation,
     the session now deletes the card's `ladder_climb` row (`SupabaseLadderClimbRepository.remove`)
     so it restarts from whatever the ladder is configured as now, not a stale rung.
  3. **Only target-language production redoes the pipeline.** `sendToLadder` un-graduates
     only from the forward (production) path; the recall/reverse path never un-graduates
     (a would-be sendToLadder there just loops one more 5-min relearn).
  4. **Per-pair constants in all/folder sessions.** Both pages build a
     `paramsByPair` map (forward_typed row per `${src}|${tgt}`); `handleAnswer`
     derives `cardParams` from the reviewed card's pair and uses it for FSRS
     retention, `graduationIntervalRange`, `maxIntervalDays`, and `scheduleNext`.
     So a mixed "Study all due" session schedules each card with its own pair's
     constants. (Scoped picker rows already pass `?source=&target=` and were exact.)
     Known small gap: load-time `decideProductionMode` (typed-vs-self-graded odds)
     still uses the primary pair in a mixed session.

## Smart-typing review track (2026-07-10)

A fourth, independent forward-production review track alongside typed-production,
self-graded recall, and reverse recall. It is presented as **typed** while its
interval is below a per-pair threshold (default 20 days), then **self-graded** once
past it — and reverts to typing if a lapse drops the interval back under. Its own
FSRS schedule (`smart_due_at`/`smart_interval_days`), sharing the row's D/S.

- **Migrations** (must apply, in order): `077_smart_typing_track.sql` (adds
  `card_states.smart_due_at`/`smart_interval_days` + `user_scheduler_params.forward_smart_enabled`
  (default false) + `smart_typing_threshold_days` (default 20)); `078_migrate_typing_to_smart.sql`
  (moves every existing typed card's schedule into the smart lane — incl. legacy
  dueAt-only cards — and flips each pair's `forward_typed_enabled`→off /
  `forward_smart_enabled`←old typed value). **After 078, all existing cards are smart-typing.**
- **Data model**: `CardState.smartIntervalDays`/`smartDueAt`; `SchedulerParams.smartTypingThresholdDays`
  (canonical on the forward_typed row, like retention). `initialCardState`, cardStates
  repo, userSchedulerParams (`forwardSmartEnabled`), calibrate route all mapped.
- **Enabled tracks** (`lib/sessionLimits.ts`): `EnabledTracks.smart` (default false),
  `buildEnabledTracksMap` reads `forward_smart_enabled` off the `forward_smart` row,
  `trackEnabled(...,'smart',...)`, `dedupeDueReviews` rank typed<smart<legacy<recall.
  `smartProductionMode(smartIntervalDays, thresholdDays)` → 'typed' | 'self-graded'.
- **Session pages (all 3)**: `reviewTrack` union gains `'smart'`; queue building detects
  `isSmartDue` and pushes with `smartProductionMode(...)`; **typed pushes are now always
  'typed'** (the old probabilistic typed-vs-self-graded split is gone — that behavior
  moved into smart typing); the `legacy` due-check is guarded with `!smartDueAt`.
  `handleAnswer` has a self-contained early-return **smart branch** (mirrors the recall
  branch but writes `smart_*` columns, keeps `dueAt`/`intervalDays`/`scheduledIntervalDays`
  in sync, honors `sendToLadder` un-graduation + dormancy since it IS production).
- **Counts/forecast/redistribute** (`app/study/page.tsx`, `app/settings/page.tsx`):
  `smartDueOn` added to dueNow; forecast + forecastCards treat smart as production
  (shown under the "typed" filter); redistribute moves the active production column
  (`smart_due_at`/`typed_due_at`) alongside `due_at`. folderStats works unchanged via
  the synced `due_at`.
- **Settings UI** (`app/library/page.tsx`): the "Enable review tracks" list now has
  **Typed production (always type)**, **Smart typing** (with an inline integer
  "type until interval reaches N days" box), **Self-graded production (no typing)**
  (renamed from "Recall (self-grade)"), **Reverse recall**. `handleSrsToggle` enforces
  **Typed ⊕ Smart** mutual exclusivity (enabling one disables the other). The
  graduation-interval-by-error-count table + its handlers/`GradIntervalCell` were
  **removed** (dead with the ladder).
- **Charts**: the study-dashboard "Coming up" forecast REVIEW TYPE filter is now
  **Typed / Self-graded** (was Typed production / Recall) — a smart card's next due is
  classified typed if its interval < threshold, else self-graded; reverse counts as
  self-graded. `buildForecastDays`/`forecastCards` take a per-pair `thresholds` map.
  `components/analytics/DueForecastProjection.tsx` now draws **4 lines** (Total, Typed,
  Self-graded, Reverse); it reads the `forward_smart` row and routes each simulated
  smart review to typed-or-self-graded by interval vs threshold (new-card renewal splits
  via `stages(t, m, min(threshold, maxInt))` for the typed portion).
- **Card-info "i" panel** (`components/CardEditModal.tsx`): now recognises the smart
  track — the schedule section titles as "Smart typing track" and reads
  `smart_*` columns (falls back to typed/legacy).
- **Accelerated auto-self-grade** (migration `079_accelerated_typed_confirmed.sql`):
  `CardState.acceleratedTypedConfirmed`. An import-known card flips to self-graded
  presentation forever after its first correct **typed** review (set in the smart +
  forward FSRS branches when `acceleratedMode==='import_known' && wasTyped && wasCorrect`).
  Presentation goes through `sessionLimits.forwardProductionMode(state, track, threshold)`
  which applies the accelerated override, else the smart threshold rule, else always-type.
- **"Study all due" grouped by card type**: the dashboard popover now leads with
  **Typing** / **Self-graded** rows (counts from `dueNowTyping`/`dueNowSelfGraded`,
  split by presentation) above the by-language rows. They link to
  `/study/all/session?category=due&present=typing|selfgraded`; all-session filters the
  deduped queue by `productionMode` (`filterByPresent`). Typing = forward production
  shown typed (one direction); Self-graded = forward self-graded + recall + reverse.

## Card-editor agent: common-task buttons + deterministic De-dupe (2026-07-11)

`app/agents/page.tsx` gained a "Common tasks" row in the setup phase:
- **🧹 De-dupe** — deterministic, no AI. `lib/agents/cardEditor.ts: findDuplicates(cards)` groups cards
  whose FRONT **and** BACK match (normalized: NFC + trim + whitespace-collapse + case-insensitive, joined
  with a NUL separator so word-split can't collide) and proposes deleting all but the first of each group.
  Shared cards (same cardId in multiple decks) are collapsed to one first, so a card never dupes itself.
  Cards sharing only a gloss (세안하다 vs 세수하다, both "to wash face") are NOT duplicates. `runDedupe()`
  gathers the selected scope (or all decks if none selected), queues the deletes, and reuses the existing
  approve/deny review UI (`ProposalView` delete branch + `applyProposal` → soft `deleteCard`). Tested in
  `lib/agents/__tests__/findDuplicates.test.ts`.
- Two prefill buttons ("Strip 'to ' from verbs", "Add noun gender") that populate the instruction box for
  the normal AI flow.

Note: the agent's own "Duplicate of cardId…" delete reasons are free-form LLM rationale (matched on gloss,
so prone to false positives like the above) — the De-dupe button is the deterministic front+back alternative.

## Production-confusion detection + linkage + penalty (2026-07-11) — foundation

Typing a *different real word* (another card's target) on a typed production review is a discrimination
failure. New handling, built on the existing `card_confusion_links` table (migration **052** — verify
applied) + `SupabaseCardConfusionLinkRepository` (added `listForUser`):

- **`engine/confusion.ts`** (pure, tested in `engine/__tests__/confusion.test.ts`):
  - `findConfusedSibling(typed, expectedFront, currentCardId, siblings, settings)` → the matched card
    id (B), only when `isDifferentWordMistake` says it's a genuine different word (not a typo) and it
    exactly matches another card's `front`. `normalizeForMatch` (NFC, drop (f)/[note], lowercase).
  - `confusionPenalty(state, retention)` → recognition-track penalty: `stability ×0.5`,
    `difficulty +1` (clamped), and the resulting shorter interval. FSRS-native (persists), not a raw
    interval cut.
- **`lib/confusionResponse.ts: respondToProductionConfusion(...)`** — lazy whole-library {id,front}
  index (`cards.listFrontsForUser` via `owner_id`), detect, **link A↔B**, and **penalize BOTH cards'
  recognition (reverse) tracks** (cut D/S + pull recall due sooner). Never touches production. Returns
  B's id (for the future drill). Fire-and-forget.
- Wired into **`app/study/all/session`** `handleAnswer`: on a wrong typed production answer. **Not yet
  replicated to deck/folder session pages.**

Design decisions (from the user): respond **immediately, every time** (no escalation), **both A and B**,
**recognition track only**, **whole-library any-language** match. Note: morphological pairs (same root,
e.g. gato/gata) read as near-misses by `isDifferentWordMistake` and don't trigger.

**Intra- vs inter-language (migration 083 — adds `kind`, `tags` to card_confusion_links):**
- `confusionKind(srcA, srcB)` — **intra** = same learned language (`source_language`) → the full response
  above; **inter** = different languages → link stored with `kind='inter'`, **no penalty** (a future
  cross-linguistic feature acts on these). `listFrontsForUser` now returns `sourceLanguage` too.
- **Similarity tags** on intra links (for the future intra-language practice mode): `classifyIntraTags`
  computes the deterministic ones now — **phonetic** (NFD phoneme-level `editRatio ≥ 0.6`, e.g. 발/팔) and
  **temporal** (both cards' `introducedDate` within 2 days). **semantic** is NOT auto-detected (future
  AI/embedding tagger); **other** is left for that tagger too. Empty tags = not yet fully classified.
  Multiple of phonetic/semantic/temporal may apply; 'other' is exclusive. Tested in confusion.test.ts.

**Stage 2 (DONE):** detection wired into all 3 session pages (`all`, `[deckId]`, `folder/[folderId]`).

**Stage 3 — immediate A-vs-B drill (DONE):** on an INTRA confusion, `respondToProductionConfusion`
returns `{cardBId, cardBFront}`; the session `queueDrill`s a `components/session/ConfusionDrill.tsx`
(shows A's meaning, pick A's word vs B's word) `DRILL_OFFSET=3` cards ahead but before A or B recurs
(bounded scan). SessionCard gains `drill?: {otherFront, otherId}`; an `indexRef` tracks the live index
for the async insertion; a render branch shows the drill (pure practice — advancing schedules nothing).
Wired in all 3 session pages.

**Stage 4 — mutual distractors (DONE):** `lib/distractors.ts: injectForcedDistractor(card, side, word)`
forces a specific word into `choices[side]` (swap last when full, else append; skips dupes/correct/blank;
tested). On an intra confusion, `respondToProductionConfusion` loads A and B and injects each into the
other's `choices.front` (the "pick the target word" recognition pool) — best-effort, skipped if choices
aren't generated yet.

**Stage 5 — interleave confusable pairs (DONE):** `engine/confusion.ts: interleaveConfusablePairs(queue, links)`
(pure, tested) reorders a session queue so linked cards that are BOTH due cluster contiguously (connected
components at the first member's position; non-confusable items keep order). All 3 session pages load the
user's INTRA links once in `load()` and wrap their built due queue(s) with it (learning/new-card queues
untouched).

**STAGED next:** the standalone distinguish-confusable-cards tool + semantic tagging (user-owned).

## Grammatical gender/number tags never graded (2026-07-11)

Typing a target word without its "(f)"/"(m)"/"(pl)" gender-number tag was scored as an "almost"
(spelling near-miss) when the deck had `requireParentheticalContent` on (the tag was treated as
required content, e.g. "особеност" vs required "особеност f"). Fix: `engine/grading.ts:
stripGrammaticalTags(text)` removes parentheticals whose content is a grammatical gender/number marker
(`m|f|n|mf|masc|fem|neut|pl|sg|sing|…`, optional trailing period), and `gradeTyping` strips both the
user answer and the expected answer up front — so these tags never count, regardless of
`requireParentheticalContent`. A REQUIRED word parenthetical like "(el) camello" is left intact (its
content isn't a grammatical marker). Applies to all typed grading (production/dictation/pre-grad).
Tested in `engine/__tests__/grammaticalTags.test.ts`.

## Scoped Due Now done screen: Back to study + Continue (2026-07-11)

The "Study all due → Typing / Self-graded" scoped sessions' completion screen now shows **Back to study**
(→ `/study`, was "Back to <pair>" → `/library`) and a conditional **Continue (N)** button when more cards
are due in the same scope + present filter. `app/study/all/session/page.tsx`: on `done` (for
`category === 'due'`) a re-check effect re-fetches the scoped decks' card states and counts still-due
cards (production via `activeProductionTrack` + `forwardProductionMode`, recall/reverse gated on
`trackEnabled`, filtered by `present`), stored in `moreDue`. Continue does `window.location.reload()`
(re-runs the load). Load context (`decksRef`/`enabledMapRef`/`paramMapRef`) is persisted for the re-check.
Applies to typing, self-graded, and reverse (all are `category=due` present buckets). Non-due elective
categories keep their "Back to <pair>" + "Study ahead" screen. (Usually `moreDue` is 0 right after
finishing, since a scoped session loads all due cards uncapped — Continue appears only when new cards
became due or a relearn timer elapsed.)

## Self-graded "Almost" rating (2026-07-25)

Due Now self-graded cards have an orange **Almost** button UNDERNEATH the rating row (post-reveal,
ghost/Hint-button style — deliberately separated because it is NOT a rating) for near-miss recalls
(el cráno for el cráneo) — Again is too harsh (lapse + relearn), Good is dishonest.
Pressing it: (1) logs a 0.3-weight near-miss review event (same accounting as a typed spelling slip —
feeds measured retention → damped calibration), (2) bumps the card's FSRS **difficulty** by the Hard
delta via `nextDifficulty(d,'hard')` (small, per-card, mean-reverted), (3) leaves the SCHEDULE untouched
and re-queues the card `ALMOST_REQUEUE_OFFSET = 4` ahead this session (its queue copy carries the
updated state); the re-show's rating sets the next interval from the slightly-penalized state.
Implementation: `RatingButtons` gained optional `onAlmost` (renders the extra button only when passed);
`FlashcardMode` threads it; each of the 3 session pages has a `handleAlmost` right above `handleAnswer`,
wired on the graduated self-graded `FlashcardMode` AND (2026-07-27) the first-Undo re-rate view when
the original review was self-graded (`reRate.selfGraded`) — so "undo, then decide it was actually a
near-miss" works: the undo already reverted the rating, so Almost applies to the restored state.
`handleAlmost` clears `reRate` at the top (like `handleAnswer`) so the Undo FAB can't linger on a
stale re-rate view. Still NOT wired on: the ladder (shares FlashcardMode but never passes `onAlmost`),
any pre-grad path, or typed re-rates (typed near-misses are auto-detected by the grader). No
undo-stack entry for Almost (the effect is small; a mis-tap self-corrects when the re-show is rated).

## Hint + Hard re-shows instead of advancing (2026-07-11)

In Due Now reviews, if a hint was used (any number of times) and the card is then rated **Hard**, the
recall wasn't "cold" — so the card is **re-queued this session** (~6 cards ahead) instead of being granted
a new interval. Only a hint-free Hard advances the FSRS schedule. Implemented as an early return at the top
of `handleAnswer` in all 3 session pages, gated on `state.graduated && rating === 'hard' && hintRef.current`:
it splices a copy of the current `SessionCard` `HINT_HARD_REQUEUE_OFFSET` (6) slots ahead and advances,
leaving the card's schedule untouched (so it stays due until answered cold). No review event is recorded for
the re-show — the graded review happens when it's answered without a hint. (`hintRef` is the existing
per-card hint tracker; Again already relearns, Good/Easy still schedule with the hint's reduced growth.)

## Ghost due cards fix #2 — typed/self-graded presentation parity (2026-07-11)

Follow-up to the production-lane unification: ghosts persisted in the **Typing** bucket specifically.
Root cause (confirmed against live data): legacy dual-track cards with `smart_due_at` AND `typed_due_at`
both NULL (production scheduled on `due_at`/`interval_days`, recall on `recall_due_at`) on a smart-enabled
pair. The **dashboard** presented them typed (with `smart_due_at` null it used the typed lane, always typed),
but the **session** queued them on the enabled smart lane where `smartProductionMode(smart_interval_days=NULL)`
returned self-graded → `present=typing` filter dropped them.

Fix — make the typed/self-graded decision use the card's **effective interval** and the **same lane** on
both sides:
- `lib/sessionLimits.ts: forwardProductionMode(...)` on the smart lane now falls back
  `smart_interval_days ?? typed_interval_days ?? interval_days` (tested in
  `lib/__tests__/forwardProductionMode.test.ts`).
- `app/study/page.tsx: forwardPresentedTyping` now uses `activeProductionTrack(en)` (the enabled lane)
  instead of `s.smartDueAt ? 'smart' : 'typed'` (the date column) — matching the session's queue logic.
Sessions already route production on `activeProductionTrack` (fix #1), so with the effective-interval
change both sides classify a `due_at`/`typed_due_at`-only card identically. (The forecast-day drilldown
block in study/page.tsx still uses the date-column pick — separate display feature, not a ghost path.)

## Ghost due cards fix — production lane unification (2026-07-11)

Bug: the dashboard counted a language as having N due cards, but studying it showed "Session complete,
0 reviewed." Root cause: after the smart-typing migration (078), a pair has typed **off** / smart **on**,
but ladder graduation writes `typed_due_at` (not `smart_due_at`). The dashboard counts production-due if
EITHER production track is enabled, but the session queue only surfaced a `typed_due_at` card when the
**typed** track was enabled — so those cards were counted yet never queued (ghosts).

Fix: `lib/sessionLimits.ts: activeProductionTrack(tracks)` → the single enabled production lane
(`'smart'` if smart on, else `'typed'`, else null), since typed/smart are mutually exclusive. All three
session pages' due-queue builders (`study/all`, `study/[deckId]`, `study/folder/[folderId]`, both the
category-`due` branch and the top-up/refill branch) now compute production due generically:
`prodDueDate = smart_due_at ?? typed_due_at ?? due_at`, and push one production entry on
`activeProductionTrack(en)` when that date is due — instead of separate typed/smart/legacy branches each
gated on their own track flag. This matches the dashboard's `prodDueOn` exactly (same date priority, same
`typed||smart` enable gate), and self-heals mis-placed cards (first review on the smart lane writes the
`smart_*` columns). The deck page's `electiveCards` (early-review) fallback now triggers on
`!prodDue && !isRecallDue`. Unit-tested in `lib/__tests__/activeProductionTrack.test.ts`.

## Forecast: per-language difficulty + rating mix (2026-07-11)

Extended the FSRS forecast (`components/analytics/DueForecastProjection.tsx`) to model each language's
actual behaviour instead of an all-Good average-difficulty path:

- **`lib/forecastFsrs.ts: fsrsScheduleMix(...)`** — mean-field FSRS stepper driven by a `RatingMix`
  (`{again,hard,good,easy}` fractions). Expected stability blends the success curve (weighted by the
  hard/good/easy mix) with the lapse curve (weighted by the again rate); difficulty drifts by the mix's
  expected delta; each step's `weight` is `1 + again` to approximate relearn reviews. `normalizeRatingMix`,
  `DEFAULT_RATING_MIX` added. Tested in `lib/__tests__/forecastFsrs.test.ts` (harder mix ⇒ more load).
- **Per-language measurement (pass 1):** rating mix from every graduated forward card's `lastRating`
  (proxy — review_events aren't cheaply aggregatable); **average difficulty** and **initial interval**
  from the **NON-accelerated** population only (new cards go through the normal pipeline; we don't assume
  future acceleration). **Existing accelerated cards keep their own real difficulty/stability** (pass 2
  seeds each card from `s.difficulty`/`s.stability`), so their distinct D/S is modelled as-is.
- New cards seed at the language's measured initial interval + average difficulty + rating mix; the old
  `÷ retention` lapse fudge was dropped (lapses now live in the step weights). Load = `dailyGoal · cum(t)`.
- The stat line now shows **initial interval AND average difficulty** per language; the progress-page
  blurb was updated. Study-page "Study all due" popover: the **Typing** bucket's per-language rows now
  read Native→Target (e.g. "English → Spanish") instead of the pair identity (which was backwards for a
  typing review).

## Projected Due Now forecast rebuilt on FSRS (2026-07-11)

`components/analytics/DueForecastProjection.tsx` was rebuilt to simulate the **live FSRS stability
model** instead of the old fixed interval multiplier (`goodIdeal`). New pure helper
`lib/forecastFsrs.ts` (unit-tested in `lib/__tests__/forecastFsrs.test.ts`):

- `fsrsSchedule({stability,difficulty,firstReviewDay,retention,maxInt,horizon})` — clean all-Good
  FSRS review-day sequence (each step also carries the `intervalDays` that led to it, for smart
  typed-vs-self-graded routing). Uses `reviewCard`/`intervalForRetention` from `engine/fsrs.ts`.
- `stabilityForInterval(intervalDays, retention)` — inverse of `intervalForRetention`, to seed a
  stability from a known interval.
- `estimateInitialInterval(intervalsByReps, fallback)` — **measured per-language initial interval**:
  median interval of the freshest graduated cards (`reps<=1`, widening to `<=3`, else fallback 3).

Component behavior:
- Existing graduated cards are simulated from their real per-track due dates, seeded from stored
  `stability`/`difficulty` (or derived from the stored interval when null), preserving dormancy
  (`maxReviews`), reverse-ghosting (`stopDay`), smart routing, and per-pair retention/maxInt.
- New cards (daily goals) seed at the **measured initial interval** per pair and contribute via
  `(dailyGoal / retention) · cumulativeReviews(t)`.
- **Language filter** (pill buttons: All + one per pair, keyed by source language) filters the whole
  chart. **Per-language pie on hover** of the chart line (only when no filter) — slices = each
  language's projected cards/day at the hovered day, labeled `flag Name N/day` (`PieChart` subcomponent).
- The **measured initial interval is displayed** as a stat line under the legend (all languages, or
  the filtered one).

## FSRS: floor scheduled interval at 1 day (2026-07-14)

A hard card (maxed difficulty 10, tiny stability ~0.34) got a sub-day FSRS interval; `snapDueAtToStartOfDay`
then snapped it to **today's** start → the card was perpetually "due now" and reappeared every session despite
correct answers (looked like a stuck relearn loop, but `relearning=false`). Fix: `engine/dueNow.ts: scheduled()`
now floors the schedule interval at `Math.max(1, intervalForRetention(...))`, so a clean advance is always ≥1
day (due tomorrow, not today). Propagates to all 3 session pages via `scheduleGraduatedFsrs`. Note: difficulty
pinned at 10 still makes stability grow slowly (only Easy walks difficulty down) — a genuinely hard card reviews
daily until it stabilizes; that's expected, not a bug.

## Session 2026-07-22 → 07-25 (goals, timezone, scheduling, UI) — consolidated

Everything below shipped in this window. Each has a fuller note elsewhere in this file where cross-referenced.

**Scheduling — retention-calibration damping (Stage A of the "minimize reviews" plan).** The interval
multiplier (`retention_calibration`) used to be replaced outright each session from a 7-day retention mean,
clamped 0.5–2.5 → it oscillated (a 2-good-day streak inflated intervals, causing misses days later). Now a
slow, slew-rate-limited controller: measurement (`recent_retention_rate`) still refreshes every session, but
the multiplier moves at most `CAL_MAX_STEP_PER_DAY = 0.08` and at most once per `CAL_MIN_ACTUATE_HOURS = 20`
(gated by new `retention_calibration_at`, migration **101**), within a **0.7–2.0** band (ceiling raised
from 1.5 on 2026-07-28 — see below); half-life
widened 7→14d. `lib/retentionCalibration.ts` (`dampedCalibration`, tightened `CAL_MIN/MAX`) + `calibrate/route.ts`
(split measurement from actuation). Forecasts read the stored multiplier so they match automatically. The
user's chosen target retention: **0.85 forward, 0.80 reverse** (set in the per-pair SRS modal). **Stage B
(the per-feature learned/gradient-descent model) was designed and explicitly DEFERRED** — do not build without
the user re-opening it; the design (residual multiplier, log-loss recall model, min-workload retention, online
SGD + hierarchical prior, shadow mode) lives in the chat history, not a doc.

**Goals — full debt + waivers + deferrals (big carryover expansion; all in `lib/goalCarryover.ts`, tested).**
- **Full debt** (migration **102**: `profiles.goal_full_debt` + `goal_full_debt_since`): unbounded cumulative
  carryover. Stateless — `fullDebtGoal({baseGoal, plannedThroughYesterday, gradsThroughYesterday})`, today's
  goal = base − (grads since enable − planned since enable). Supersedes the two yesterday-only toggles.
- **Per-day waivers** (migration **103**: `full_debt_skip_shortfall_days` / `full_debt_skip_surplus_days`
  JSONB lists): two checkboxes under Full debt, "don't carry today's incomplete cards" / "…surplus". Stored as
  date-lists so each auto-unchecks at turnover while the waived day stays waived. `fullDebtExemptionAdjustment`.
- **"Move today's load to tomorrow"** (migration **104**: `profiles.goal_deferrals` JSONB list of
  `${src}|${tgt}|${date}`): a `→ tomorrow` button on the dashboard when a language's remaining goal is `< 5`.
  `owedGoalForDate(D)` = `(D deferred?0:configured(D)) + (D-1 deferred?configured(D-1):0)` — shifts a day's goal
  forward one day, conserved. **`plannedGoalSum` was changed from `goalForWeekday` to a per-date `goalForDay`
  function** so `owed(D)` threads through base + carryover history + exemptions in EVERY mode (plain / carry /
  full debt). Wired in all three goal consumers: `app/study/page.tsx`, `components/analytics/PresentSnapshot.tsx`,
  the ladder stop-at-goal cap (`LadderStudy`). **ReviewCalendar** is carryover-aware too (green when the day's
  ASSIGNED goal, after carryover, was met — incl. surplus-covered days showing 100%).
- **Auto-graduated cards never count toward daily goals** — was a real bug: `rowToCardState` collapsed
  `accelerated_mode 'bulk_known' → 'none'` on read and wrote it back, erasing the marker on first re-save.
  Fixed the mapping; added shared `isAutoGraduated()` (any non-'none' mode) replacing the 6 hard-coded literal
  checks. (Rows already flipped to 'none' by the old bug can't be recovered.)

**Timezone — the big one (was causing "goals reset at midnight not my 4am turnover").** Root cause was NOT the
turnover code (verified by executing it): the profile `timezone` fallback was **UTC**. On US-Eastern with an
unset zone, a 4am-UTC turnover fires at midnight local. **Fix: fall back to `deviceTimeZone()`** (from
`lib/offline/profilePrefs.ts`, what Settings auto-detect + offline already use) at **all 13 client
date-bucketing sites** + the 3 Settings spots (waiver checkboxes, full-debt enable date, global Redistribute
which was calling `getToday()` with NO args). Also made `localDateWithTurnover` robust (Intl parts, not
`new Date(toLocaleString())` which Safari/WKWebView misparses). **Advise the user to also Save their timezone
in Settings** so it's correct server-side. **KNOWN LANDMINE the user hit twice**: a profiles `SELECT` that
references a not-yet-migrated column errors the WHOLE `.single()` → data null → turnover/tz/carryover silently
reset to defaults. The study dashboard now falls back to a core-columns select if the full one returns null;
**other surfaces (PresentSnapshot, ladder cap) are NOT hardened** — apply migrations before deploying code that
selects new profile columns.

**Self-graded "Almost" rating** — see its own section below (orange ghost button under the rating row, Due Now
self-graded only, near-miss log + difficulty bump + re-show, no schedule change).

**UI / misc.** Learning Pathways editor: big draggable grid-snap node map, positions persist on
`PathwayState.pos` (JSONB, no migration), double-click-drag draws a transition, 8-per-row/vertical-scroll,
edge-label collision relaxation; "State N" not "Rung N"; page widened to `max-w-6xl`. Library pair view: restored
per-deck `new/learning/done/due` counters (served from `loadLibraryBulk`, zero extra queries). Deck back link
returns to that language's library, not the all-languages root. Due Now cards labelled `Language: Deck` via
`langNativeName(card.sourceLanguage)` (FlashcardMode + TypingMode). **Korean IME fix**: the ladder Dictation +
SynonymDueNow inputs submitted on Enter without a composition guard, dropping the last Hangul syllable — added
`!e.nativeEvent.isComposing`. Card ℹ modal (`CardEditModal`) mobile scroll fix was **started but the Save-button
sticky-footer / body-scroll-lock was NOT finished** — see handoff.

**Standing rules reinforced this session** (also in [[feedback-lexify-commits]]): commit blocks now START with
`cd "…/lexify"` and use **`git add -A`** (not `git add .` — a subfolder cwd silently missed files) and the
`build:cap && cap sync ios` line at the end; **never put `!` in a commit message** (zsh history-expansion fails
the commit — this actually left files staged-but-uncommitted once).

## Learning Pathways — Phase 0 engine only (2026-07-21)

A branched, state-machine successor to the linear ladder — **design + full plan in
`features/Learning Pathways (proposal).md` (read it before touching this).** Opt-in per pair; ladders stay
untouched. **Only Phase 0 (pure engine) is built; NOT wired to any UI or DB yet** — you cannot study a
pathway. Shipped so far:
- **`domain/index.ts`**: `Pathway`, `PathwayState` (superset of a `Rung`'s presentation fields),
  `Transition`, `PathwayPredicate`/`PathwayCondition` (AND-ed list; kinds: rating/correct/errorType/
  counter/attemptsInState — **no timing predicates by design**), `PathwayCounter`, `ErrorType`.
- **`engine/pathwayEngine.ts`**: `stepPathway(pathway, route, event, now) → {route, moved, graduated,
  reshowSeconds}`, `initialRouteState`, `RouteState`, `PathwayEvent = {outcome, errorTypes}`. Deterministic:
  bump per-state counters → (leaving an `intervalInit` state on a success) record that direction's interval
  (Easy → `easyInterval`, else flat 1 day) → fire the first-matching transition by `priority` → graduate on
  a terminal (`isTerminal`) state, filling any unset direction with 1 day. Reuses `easyInterval`/
  `IntervalRange` from `ladderEngine.ts`; the ladder engine is otherwise untouched.
- **`lib/pathway.ts`**: `validatePathway` (dead-ends, graduation-reachability, ≤1 interval-setter per
  direction, `canInitInterval` reuse; unreachable/no-interval are warnings) and `ladderToPathway`
  (mechanical scaffold, not a template — the app ships NO pre-built pathways). Tests:
  `engine/__tests__/pathwayEngine.test.ts`, `lib/__tests__/pathway.test.ts`.
**Phase 1a (config, 2026-07-21) — DONE.** You can now configure a pathway per pair, but **studying still
uses the ladder** — the study session is NOT wired to pathways yet (that's Phase 1b).
- **Migration `099_learning_pathways.sql`** (MUST APPLY): `language_pairs.learning_mode TEXT DEFAULT
  'ladder'` (`'ladder'|'pathway'`) + `learning_pathways` table (per-pair + `''/''` default, `pathway` JSONB;
  mirrors `learning_ladders`).
- **`domain`**: `LanguagePair.learningMode` + `LearningMode` type.
- **Repos**: `lib/data/pathways.ts` (`SupabasePathwayRepository`, online-only — pathways not in the offline
  bundle yet); `SupabaseLanguagePairRepository.updateLearningMode`; `lib/pathway.ts` gained
  `resolveEffectivePathway` + `emptyPathway`.
- **UI**: `app/settings/ladders/page.tsx` has a per-pair **Ladder | Pathway** toggle (persists
  `learning_mode`); in pathway mode it renders `components/settings/PathwayEditor.tsx` — a list-based
  state + transition editor (add states, per-state outgoing transitions with the AND-ed predicate rows,
  priority, per-branch wait override; validates on save). Switching a pair to pathway mode seeds the
  editor from `ladderToPathway(<their ladder>)` if no pathway is saved.
**Phase 1b (session, 2026-07-21) — DONE. Pathways are now studyable** (needs live testing — see caveats).
`components/ladder/LadderStudy.tsx` branches on the primary pair's `learning_mode`:
- **Additive, not a rewrite.** Every ladder code path is byte-identical; pathway logic lives in parallel
  branches gated on `isPathway` (`pathway !== null`). `states` map widened to `Map<string, ClimbState |
  RouteState>`; `SupabaseLadderClimbRepository.save` accepts either (opaque JSON).
- Load: if the primary pair is `learning_mode='pathway'` (online only — offline is always ladder), loads
  `resolveEffectivePathway(pair, default) ?? ladderToPathway(effLadder)`. Reconcile restarts a card whose
  stored climb is the *other* shape (`rightShape` checks `stateId` vs `rungIndex`).
- Derivations: `currentRoute`/`currentPathState` alongside the (now `!isPathway`-gated) `currentClimb`/
  `currentRung`; `presentationRung = stateAsRung(currentPathState)` adapts a `PathwayState` to the `Rung`
  shape `LadderStudyCard` reads.
- `onOutcomePathway` (sibling of `onOutcome`): runs `stepPathway`, reuses the exact queue/graduate/reshow/
  undo plumbing (`reshowSeconds*1000` for the delay). `onOutcome` early-returns into it when `isPathway`.
- Header shows the state name; progress bar falls back to the graduated fraction (a pathway has no fixed
  length). Undo works unchanged (opaque state).
- **KNOWN GAPS / to verify live:** (1) No 12-hour window in pathway mode (`applyWindow` is ladder-only).
  (2) Pathway mode uses the *primary* pair's mode for a multi-pair all/folder scope. (3) Not
  runtime-verified here — needs a real study run.

**Phase 2 (error types + default mode, 2026-07-21) — DONE.**
- **Error-type transitions now fire.** `LadderStudyCard.onOutcome` gained an `errorTypes?: ErrorType[]`
  arg; the typing + dictation rungs map the grader's `issueType` via `issueToErrorTypes` (`lib/pathway.ts`:
  accent→accent, article/gender→article, typo/punctuation→spelling, semantic→wrong_word) and pass it;
  `onOutcomePathway` feeds it into the `PathwayEvent`. So `errorType` predicates route real slips now.
- **Per-user default learning mode.** Migration `100_default_learning_mode.sql` (`profiles.
  default_learning_mode`). The **default** ladder page (no pair) now also has the Ladder|Pathway toggle
  (persists the profile default + edits the default pathway); `SupabaseLanguagePairRepository.create`
  inherits it on a genuinely-new pair (select-then-insert, never resets an existing pair's mode). The
  toggle was moved to the TOP of both the default and per-language pages.
- **Deferred:** session suspension safeguard (park a card after K failures) — the between-state spacing +
  pause interstitials already prevent spam; low value, skipped for now.

**Phase 3 (visual canvas, 2026-07-21) — DONE.** `components/settings/PathwayCanvas.tsx` renders the graph
as SVG: **circles = states, squares = interval-setting states, 🎓 = graduation terminal, arrows =
transitions** (labelled with a short condition summary, hover = full spec, a dot marks the start). Clicking
a node selects that state; clicking an arrow selects its source. `PathwayEditor` was rewritten around it:
global settings + the canvas + a **single focused panel for the selected state** (its config + only its
outgoing transitions) instead of the old overwhelming all-states-at-once list. Still list-based editing
underneath, just far less cluttered. (No drag-to-connect / manual node positioning — auto BFS-layered.)

## Ladder: skip-ahead rules (2026-07-21)

The reverse of a drop-back: on a positive outcome N times (in a row or total this rung sitting), a card
jumps FORWARD to a later rung, skipping the ones between. `Rung.skipAheads?: SkipAheadRule[]` (domain),
`SkipAheadRule = { on: SkipTrigger; times; inARow?; toRungId }`, `SkipTrigger = 'pass' | 'good' | 'easy'`
(`'pass'` = a clean auto-checked correct; `'good'`/`'easy'` = self-rated ratings — these are what land in
`outcomeHistory` per rung type). Optional so ladders saved as JSONB before this load fine.

- **Engine** (`engine/ladderEngine.ts: reviewRungCore`): checked right AFTER the drop-back block and
  BEFORE the normal advance logic, so it's an alternative fast path. Matches against the per-rung
  `outcomeHistory` (in-a-row = last N all equal; total = count in the bounded window). Only fires when the
  target is a LATER rung (`idx > rungIndex`) — a same/earlier target is ignored (that's drop-backs).
  Jumping past the interval-init rung means that direction graduates at the flat 1-day default.
- **Editor** (`components/settings/LadderEditor.tsx`): an "If it goes well, skip ahead:" section mirroring
  drop-backs, shown only when a later rung exists. Trigger options via `availableSkipTriggers` (self-rated
  → Good/Easy, auto-checked → Correct=`pass`); target dropdown lists only later rungs.
- Tested in `engine/__tests__/ladderEngine.test.ts` (`describe('skip-ahead rules')`). NOTE: a skip "N
  times" only accumulates if the rung doesn't normally advance before N (e.g. it advances only on Easy but
  you skip on 2 Good) — a `times:1` skip is the common case and fires immediately.

## Ladder: per-card rung progression history (2026-07-17)

`ClimbState.rungHistory?: number[]` (0-indexed) records every rung a card occupied in order, drop-backs
included — e.g. `[0,1,2,3,2,3,4]` = "1→2→3→4→3→4→5". `engine/ladderEngine.ts`: `initialClimbState` seeds
`[0]`; `advance()` appends the new rung (unless it's the past-the-end graduation index) and `toRung()`
(drop-back) appends the target rung. **No migration** — the climb row stores the whole `ClimbState` in its
JSONB `state` column, and the row survives graduation (graduate() doesn't delete it). Shown in the card ℹ
stats panel as a "Rung progression" chip row (`CardEditModal` fetches the climb via
`SupabaseLadderClimbRepository.listForCards(userId,[cardId])`, displays rung+1). Cards climbed before this
shipped have no history (empty → section hidden). Tested in `engine/__tests__/ladderEngine.test.ts`.

## Day-turnover: fix pre-turnover due-date snapping + snap ladder graduation (2026-07-17)

Two linked fixes so a card graduating before the turnover hour is due at the start of the CURRENT study
day, not pushed a day late:
- **`lib/dates.ts: snapDueAtToStartOfDay` bug.** It mutated `local` (subtract a day when the time is before
  the turnover hour) and then computed the system↔target tz offset from the *mutated* value — corrupting it
  by 24h, so a pre-turnover due date snapped to the *next* study day. Fix: capture the offset BEFORE the day
  mutation. Only the before-turnover branch changes; after-turnover snapping is unaffected. Propagates to
  every caller (all FSRS session scheduling + the ladder).
- **Ladder `graduate()` now snaps.** It used the raw `now + days` timestamp (no turnover awareness). It now
  loads the profile tz + `day_turnover_hour` (`tzRef`/`turnoverRef`) and snaps both directions' due dates via
  `snapDueAtToStartOfDay`. So: graduate at 2:30am with a 1-day interval and turnover 4am → due at 4:00am the
  same calendar day (due once you cross 4am, not before). Tested in `lib/__tests__/graduationTurnover.test.ts`.

## Audio: global default source, robotic by default (2026-07-17)

The global audio default is now a 3-way **`profiles.audio_source_default`** ('browser' | 'elevenlabs' |
'forvo', **migration 088**, default **'browser'**) — superseding the `prefer_forvo` boolean (migration 084;
column left in place, no longer read/written; 088 migrates a true value to 'forvo'). **Robotic (device
speech) is the default and generates no clips** — playback falls back to the Web Speech synth. 'elevenlabs'
/'forvo' pre-generate real clips (forvo → ElevenLabs fallback). `lib/speak.ts`: `setAudioSourceDefault(src)`
/`getAudioSourceDefault()` (replaced `setPreferForvo`/`getPreferForvo`); `speakViaTts` returns null when
'browser' (no fetch); `lib/distractors.ts: fetchAndCacheAudio` early-returns when 'browser'. Set from the
profile on load in the ladder + all 3 session pages. Per-card `audioSource` (the ℹ picker) still overrides
per card. Settings: the "Prefer Forvo" checkbox became a **"Default audio source"** select. Also added a
per-deck **audio volume** slider (migration 087, `user_deck_preferences.audio_volume`; `setAudioVolume` in
`lib/speak.ts` applies it to clips + Web Speech).

## Smart typing: a lapse reverts to typed (2026-07-16)

A lapsed smart card now goes back to **typed** and stays typed until its interval climbs past the
threshold again — this now takes precedence over the accelerated self-grade shortcut.
`lib/sessionLimits.ts: forwardProductionMode` smart lane: **relearning → 'typed'** (during relearn the
interval hasn't dropped yet, so gate on the `relearning` flag, not just the interval), else
`smartProductionMode(interval, threshold)`. The accelerated (`import_known` + `acceleratedTypedConfirmed`)
override now applies only to the **typed (always-type) lane**, not the smart lane — so getting a smart card
wrong means you type it again even if it's import-known. All 3 session pages' smart branch now recompute
`productionMode = forwardProductionMode(smartNewState, 'smart', threshold)` when re-queuing a lapsed card,
so the revert shows up **immediately in-session** (the relearn re-show), not just next session. Tested in
`lib/__tests__/forwardProductionMode.test.ts`.

## FSRS: difficulty mean-reversion — escape "difficulty hell" (2026-07-16)

Cards that ratcheted up to difficulty 10 were frozen there: `DIFFICULTY_DELTA.good = 0`
(only Easy lowered difficulty), and at difficulty 10 the `stabilityAfterSuccess` growth factor
`(11 − D)` bottoms out at 1, so stability crawled and `intervalForRetention ≈ stability < 1 day`
→ floored to 1 → the card was due **every day forever**, no matter how many times you rated it Good.
(Confirmed from live data: e.g. `la tos` difficulty 10, stability 0.76, reps 11, last_rating hard.)
This is what the earlier "floor at 1 day" note called out as "expected" — it is NOT; it's now fixed.

Fix: `engine/fsrs.ts: nextDifficulty` now applies FSRS-5 **mean reversion** toward `BASE_DIFFICULTY`
(`DIFFICULTY_REVERSION = 0.1`): `D' = clamp((D + delta) + 0.1·(5 − (D + delta)))`. So a run of Goods
walks a maxed-out card back down (10 → 9.5 → 9.05 → …), which raises the `(11 − D)` factor and lets
stability — and the interval — grow. Again still climbs (5→6.8), Easy still drops fast (10→7.7), Hard
roughly holds near the top. Tests updated (difficulty assertions now mean-reverted, `toBeCloseTo`).
Already-stored difficulty-10 cards self-heal over subsequent Goods; a one-time SQL can lower pinned
`difficulty` (e.g. ≥9 → 7) to accelerate recovery.

Secondary observation (not yet changed): `isDueByDate` in the session pages compares the card's due
date via plain `toLocaleDateString` (no turnover) against a turnover-adjusted `today` — an asymmetry
that can make an early-morning (pre-turnover) review feel same-day. Left as-is for now.

## Ladder: "Learning" card_states count as pipeline + honest progress bar (2026-07-14)

Two ladder fixes in `app/study/ladder/[deckId]/page.tsx`:
- **Pipeline over-growth.** A card with a forward `card_state` that's `!graduated` but NO climb row (booted
  from Due Now, or a legacy learner — shows "Learning" in deck detail) was treated as **fresh** by the
  ladder, so batch mode saw an empty pipeline and introduced a whole new group of `cap` on top of it
  (13 learners with a cap of 12). Fix: a `learningStateSet` (forward `card_state`, `!graduated`) is now
  pushed to `learning` at the **initial rung** (`initialClimbState`), not `fresh`. So "Learning" = start
  of the pipeline, and the batch cap counts them.
- **Progress bar showed phantom %.** It counted the *absolute* rung positions of resumed cards, so it read
  ~48% before you'd done anything with only 1/7 graduated. Now it baselines the rung-steps already done at
  session start (`startStepsRef`) and reports `(stepsDone − start) / (totalSteps − start)` — 0% at start,
  100% when all graduate. Still monotonic.

## Relearn resurfacing — never slip a difficult card (updated 2026-07-14)

**Superseded the earlier "roll to a later session" behavior.** A lapsed graduated card (rated Again/Hard →
5/10/20-min relearn loop) **keeps coming back THIS session until it exits the relearn loop** (Good×2 /
Easy, or 3 Agains → ladder) — it is never deferred to a later session, so difficult cards can't slip by.
The relearn *gate* itself is in `engine/dueNow.ts: reviewDueNow` (Again keeps relearning, needs two Goods
in a row or one Easy to escape; the gate state — `relearning`/`goodStreak`/`againStreak` — persists on the
row so it continues correctly across sessions).

The relearn *effect* (all 3 session pages, deps `[index, queue.length, done, loading, relearnPool]`; deck
page also guards `showElectivePicker`):
- Resurfaces a relearn card mid-session once its real-clock `dueAt` has passed (spliced ~3 ahead).
- When the main queue empties while relearns are still pending, it **flushes the soonest-due relearn card
  to the end** (regardless of clock) instead of ending — the session doesn't finish with unresolved
  relearns.

`lib/relearnPool.ts` and the `batchSizeRef` in the three session pages were both DELETED in the
2026-07-30 dead-code cleanup (the batch-size "roll over after N cards" window had been removed long
before, leaving them unreferenced). Note the local `relearnPool` **useState variable** in the three
session pages is a different thing entirely and is very much live — it holds the in-session relearn
queue described above. `SessionCard.relearnLapsedAt` is NO LONGER
dead (2026-07-27): it's set at every relearn-pool add site and nowhere else, and `handleUndo` now reads
it as the marker identifying spliced relearn copies to remove — keep setting it on any new pool-add.

## Audio: TTS hardening + multi-source + per-deck speed (2026-07-10)

- **TTS route** (`app/api/tts/route.ts`): ElevenLabs `eleven_turbo_v2_5` with enforced
  `language_code` (multilingual_v2 auto-detected and mis-read Cyrillic as Russian);
  `cleanForSpeech()` strips `(f)`/`[notes]` annotations (they were being vocalised into
  nonsense); **anti-clip retry** — generates up to 3× (varying stability/seed) and keeps
  the first clip whose duration (bytes·8/128000, CBR 128k) is plausible for the text,
  else the longest (self-corrects onset/offset clipping of short words).
- **Multi-source audio** (migration `081_card_audio_sources.sql`): `Card.audioSource`
  (`'elevenlabs'|'forvo'|'browser'`) + `Card.audioSources` (base64 per provider). The
  `/api/tts` route takes a `source` param; **Forvo** (`ttsForvo`, real native recordings)
  needs `FORVO_API_KEY` (+ optional `FORVO_API_BASE`, default apifree.forvo.com). The
  card-info "i" panel (`components/CardEditModal.tsx`) has a **source picker** — play/fetch
  each of ElevenLabs / Forvo / Robotic and "Use this" to set the active one (mirrored into
  `audio_data` so all playback call sites keep working). `lib/speak.ts: fetchAudioSource`
  fetches a source without playing. Clear-audio reset wipes all sources.
- **Per-deck audio speed** (migration `080_deck_audio_speed.sql`): `DeckPreferences.audioSpeed`;
  applied at playback time via `lib/speak.ts: setAudioPlaybackRate` (playbackRate +
  preservesPitch), set from deck prefs by the ladder/session pages; control in Deck
  settings → Audio. (Cross-deck all/folder sessions use normal speed.)

## Offline mode (Stage 3 done, 2026-07-18)

Toggle-based, online-primary offline study. **The study path (ladder + Due Now) works offline;
sync-back (Stage 5) and the conflict popup (Stage 6) are NOT built yet — see below.**

- **Local store**: `lib/offline/localStore.ts` (Dexie/IndexedDB) + `getLocalStore()` singleton;
  tables for cards, cardStates, ladderClimb, decks/folders, ladders, schedulerParams, overrides,
  deckCards, meta, and an **outbox** (`++id, entity`) that captures every offline write.
- **Toggle**: `lib/offline/mode.ts` — `isOfflineActive()` (server-safe, reads localStorage
  `lexify-offline-mode`), `setOfflineMode(on)`. The reactive React hook `useOfflineMode()` lives in
  `lib/offline/useOfflineMode.ts` (SEPARATE file, `'use client'`) — do NOT put the hook back in
  `mode.ts`; `mode.ts` is imported into server bundles via the repo layer and must stay React-free.
- **Download**: `lib/offline/download.ts: downloadForOffline({scope, dueWindowDays, includeAudio})`
  gathers cards/states/climb/config for a scope (library/language/folder/deck), pre-generates
  distractors, strips audio unless includeAudio, and hydrates the local store. UI:
  `components/settings/OfflinePanel.tsx` (in Settings) — scope picker + due-window + audio toggle +
  Download + the **offline toggle** (shown once a bundle exists) + Clear. Outbox pending-count shown.
- **Repo router (Option B)**: the Supabase repos delegate to `lib/offline/localRepos.ts` when
  `isOfflineActive()` — guards added to `cardStates`, `ladderClimb`, `ladders`, `ladderEvents`,
  `userSchedulerParams`, `typedAnswerOverrides`, `decks`, `folders`, `cards`. So the study
  pages/ladder are UNCHANGED; offline is a flag with zero online impact when off. Every local write
  also `enqueue()`s to the outbox (undo of a ladder event removes its pending insert).
- **Ladder profiles fix**: `LadderStudy.tsx` skips the direct `supabase.from('profiles')` read when
  offline — uses the DEVICE timezone (`Intl…resolvedOptions().timeZone`), turnover 0, browser audio.
  Deck-prefs fetch also skipped offline.
- **AI gating**: an amber **offline banner** (Navbar) with "Go online"; the **Agents** and **Upload**
  nav links are hidden offline; `CardEditModal` blocks audio-provider fetch and the reset/regenerate
  actions offline (robotic/device TTS still works — it needs no network). Audio *generation* is
  already neutralized offline (browser default + `fetchAndCacheAudio` early-return).
- **Migrations**: `095_offline_updated_at.sql` (adds `updated_at` triggers to
  user_scheduler_params, card_confusion_links, typed_answer_overrides — for future conflict
  detection). USER CONFIRMED RAN 095.
- **Tests**: `lib/offline/__tests__/localStore.test.ts`, `download.test.ts`, `localRepos.test.ts`
  (fake-indexeddb). All green; tsc + `npm run build` pass.
### Sync engine + conflict resolution (Stage 5 + 6 done, 2026-07-18)

Toggling offline OFF now **syncs the outbox back to Supabase**.

- **`lib/offline/coalesce.ts`** (pure, tested): `coalesceOutbox(entries)` collapses the outbox — state
  entities (cardState/ladderClimb/override/card) are last-write-wins per key (accumulating all outbox
  ids to clear on success); events (ladderEvent/reviewEvent) stay distinct appends.
- **`lib/offline/sync.ts`**: `pushOutbox(userId, onProgress)` drains the outbox. Non-cardState writes
  (events, overrides, card edits, ladder climb) push unconditionally via the normal Supabase repos
  (which are online because the toggle flipped first). **cardState writes are conflict-checked**: it
  compares the server row's `updated_at` to the local download baseline (`serverUpdatedAt`, preserved
  across offline edits by `localUpsertCardState`); if the server changed too, the local write is held
  back as a `CardStateConflict`. `resolveConflicts(userId, conflicts, choices)` applies per-card
  keep-device (push local) / keep-cloud (adopt server locally). Reuses `cardStateToRow`/`rowToCardState`
  (now exported from `lib/data/cardStates.ts`).
- **`components/settings/SyncConflictModal.tsx`**: per-card device-vs-cloud diff (due/interval/reps/
  lapses/rating/graduated/dormant/difficulty/stability/reviewed) with per-card + bulk keep-device/
  keep-cloud, "Apply & finish sync", and "Decide later" (keeps the outbox for a later "Sync now").
- **`OfflinePanel`** toggle: ON → `setOfflineMode(true)`; OFF → `setOfflineMode(false)` then `pushOutbox`
  (progress line + conflict modal + result). A "Sync now (N)" link appears when online with a
  non-empty outbox.
- **reviewEvents offline guard (Stage 3 leftover, fixed here):** `lib/data/reviewEvents.ts` create/
  delete are now offline-guarded (`localCreateReviewEvent`/`localDeleteReviewEvent` — local id +
  outbox, undo removes the pending insert). Without this, offline **Due Now** reviews threw. (Ladder
  events were already guarded.)
- **Known v1 limits**: offline review_events push with server-default `reviewed_at` (push time, not
  study time — analytics timing only); conflict detection is cardState-only (climb/override/card edits
  are last-write-wins); `fetchServerState` uses `maybeSingle()` so duplicate forward rows would need
  cleanup first. Confusion-linking during offline study is best-effort (fire-and-forget, fails silently
  offline) — scheduling is unaffected.
### Offline: create decks + edit ladders (2026-07-18)

- **Create page** (`app/create/page.tsx`, formerly `/upload`): online form keeps the **AI agent**
  ("Format with AI agent") — it's online-only (the offline `OfflineUploadForm` has no AI). Offline mode
  is per-device localStorage (`lexify-offline-mode`); one device's offline state never affects another.
- **Offline deck creation** (`OfflineUploadForm`): full flow (name, languages, separators, paste,
  preview, exact+near dup check via the pure `analyzeDuplicate`, folder picker) writing to the local
  store + outbox (`deckCreate`/`folderCreate`/`deckCardLink`/`cardCreate`, pushed FK-safe order on sync).
- **Offline ladder editing**: `SupabaseLadderRepository.list/saveForPair/saveDefault/resetPair` are now
  offline-guarded → `localAllLadders`/`localSaveLadder`/`localResetLadder` (local + outbox
  `ladderSave`/`ladderReset`, synced on reconnect). `ladderKey('','')` = `'default'`. Every download
  ALWAYS bundles all pair ladders + the default (whole-user config, any scope) so downloaded cards run
  the pipeline accurately offline.
- **Download distractor pre-generation REMOVED (2026-08-13, user's direction)** — one AI call per
  missing card made big downloads take minutes. Cards ship with whatever `choices` they already
  have; offline MCQ falls back to deck-sibling distractors for the rest. The 2026-07-20 download
  speed notes below describe machinery that no longer exists.
- **Download speed (2026-07-20)**: distractor pre-generation was strictly sequential — one AI round-trip
  per card, awaited one at a time — which made a few-hundred-card download take 10+ minutes (network
  latency, not local work). Now runs `AI_CONCURRENCY = 5` in flight via a `mapLimit` helper in
  `lib/offline/download.ts` (persist-back writes at `DB_CONCURRENCY = 10`). Deliberately not higher: a
  provider 429 silently falls back to deck-sibling distractors, so extra speed costs distractor quality.
  Also fixed an O(n²) — `siblings` was re-filtering the whole card list per card; now grouped by pair
  once up front, which mattered most on phone CPUs. Confirmed much faster on device.
- **Toggle gating**: the Online/Offline switch is disabled unless the download is up to date (no pending
  outbox + no server card/state edits since download); "Update" (renamed from Re-download) syncs then
  re-downloads. Nav "Analytics" links to Overview; hover dropdown = Connections/Logs only (no arrow).

### PWA — installable + offline app shell (Stage 7 done, 2026-07-18)

Lexify is now an installable PWA that boots offline from the home-screen icon.

- **`app/manifest.ts`** → served at `/manifest.webmanifest`: name/short_name Lexify, `start_url:'/study'`,
  `display:'standalone'`, portrait, theme/background `#12121a`, icons (192, 512, maskable-512).
- **Icons**: generated by `scripts/generate-icons.mjs` (a one-off Node script using the already-present
  `sharp`) into `public/icons/` (icon-192, icon-512, icon-maskable-512, apple-touch-icon-180) plus
  `app/icon.svg` (auto-served favicon). The mark is a white ladder on the indigo brand gradient. Re-run
  `node scripts/generate-icons.mjs` to regenerate.
- **`public/sw.js`** — hand-written service worker (no Workbox). Cache `lexify-shell-v1`: `/_next/static`
  + `/icons` + fonts/images = cache-first; navigations = network-first → cache → `/study` fallback;
  other same-origin GET = network-first → cache. **Cross-origin (Supabase) and `/api/` are never
  touched** (they hit network and fail-as-designed offline; the app handles that via offline mode).
  Registered by **`components/pwa/ServiceWorkerRegister.tsx`** (production only, after load) mounted in
  `app/layout.tsx`.
- **`app/layout.tsx`** metadata: `manifest`, `appleWebApp` (capable + black-translucent status bar +
  title), `apple-touch-icon`, plus an explicit `apple-mobile-web-app-capable: yes` (Next's own tag is
  `mobile-web-app-capable`; iOS wants the `apple-` one too). New `viewport` export: theme-color
  `#12121a`, `viewportFit:'cover'` (notch-safe).
- **To install**: iOS Safari → Share → Add to Home Screen; Android Chrome → install prompt / menu.
  (SW registers in production only, so test against the Vercel deploy, not `npm run dev`.)
- **VERIFIED ON DEVICE 2026-07-20** (iPhone, PWA from the home screen): install, offline download,
  toggle to Offline, **force-quit + relaunch → still offline and fully usable**. That proves the SW
  really is serving the shell from cache (not just an in-memory page), IndexedDB survives app kill, and
  the offline flag persists across launches. **Still unverified on device: the sync-back leg** — study
  offline, reconnect, confirm the outbox drains and counts reconcile. That's the leg where data loss
  would actually show up, so treat it as untested until someone does it.
- Bumping the SW cache: change the `CACHE` name in `public/sw.js` to force old shells out. Bumped
  v1→v2 2026-08-13 (user's device kept a stale shell; home-screen icon had degraded to a bookmark).
  iOS decides bookmark-vs-standalone at ADD time, so a broken icon must be deleted and re-added —
  and the installed web app has its OWN storage container, so offline downloads must be re-done
  INSIDE the reinstalled app, not in Safari.

### Native app: query-param routes + static export + Capacitor (Stage 8 in progress, 2026-07-18)

The bundled native app requires a fully static web export, which Next can't do with dynamic route
SEGMENTS (arbitrary `/study/[deckId]` ids hard-404 in export; `dynamicParams:true` is forbidden with
`output:export`; iOS Capacitor WKWebView can't run a service-worker SPA fallback). **Solution: all
data-driven routes were converted from path segments to QUERY PARAMS** — this works identically
server-rendered on Vercel AND as a static export, and client navigation to any id works (verified in a
served `out/`: `/study/deck?deck=<anyid>` renders, no 404).

- **`lib/routes.ts`** — the single source of truth for these URLs. ALWAYS build them via `routes.*`
  (`routes.deck(id)`, `routes.deckSession`, `routes.deckAdd`, `routes.deckEdit`, `routes.folderSession`,
  `routes.ladderDeck`, `routes.ladderFolder`, `routes.library`, `routes.agentsReview`), never hand-write
  the path. Extra query params go in the 2nd arg: `routes.deck(id, { filter, card })`.
- **Route moves** (old dynamic → new query-param):
  `/study/[deckId]`→`/study/deck?deck=`, `.../session|add|edit` similar; `/study/folder/[folderId]/session`
  →`/study/folder/session?folder=`; `/study/ladder/[deckId]`→`/study/ladder/deck?deck=`;
  `/study/ladder/folder/[folderId]`→`/study/ladder/folder?folder=`; `/library/[folderId]`→`/library/folder?folder=`;
  `/agents/review/[changeSetId]`→`/agents/review?cs=`. Each page reads its id via `useSearchParams()`
  (agents/review wrapped in `<Suspense>` for it). **No dynamic route segments remain** in `app/`.
- **`next.config.ts`** — `output:'export'` + `images.unoptimized` gated on `CAPACITOR_BUILD=1`; the normal
  Vercel build is unaffected (routes render server-side).
- **`scripts/cap-build.mjs`** (`npm run build:cap`) — stashes `app/api` + `app/manifest.ts` (can't be
  statically exported), runs the export with `CAPACITOR_BUILD=1` and `NEXT_PUBLIC_API_ORIGIN`
  (default `https://lexify-flax.vercel.app`), then restores. Output → `out/` (gitignored, + `.cap-stash/`).
- **`lib/apiBase.ts`** — `apiUrl(path)` prefixes `NEXT_PUBLIC_API_ORIGIN` (empty on web = relative; the
  deployed origin in the native bundle). ALL `fetch('/api/...')` call sites now use `fetch(apiUrl('/api/...'))`
  so the native app's online-only AI features (card gen, distractors, TTS, IPA, sync, agents) reach Vercel.
- **Capacitor** — `@capacitor/core`+`cli`+`ios` installed; `capacitor.config.ts` (appId `com.lexify.app`
  — CHANGE before `cap add ios`; `webDir:'out'`). npm scripts: `build:cap`, `cap:sync`, `cap:ios`.

- **REMAINING (user must run locally — needs their machine + account):**
  1. Install **Xcode** (full app) and **CocoaPods** (`brew install cocoapods`).
  2. Change `appId` in `capacitor.config.ts` to your own reverse-DNS id.
  3. `npx cap add ios` (generates `ios/` — commit it), then `npm run cap:ios` (builds export, syncs, opens
     Xcode). In Xcode: set the signing Team (needs an **Apple Developer account** — free tier runs on
     device 7 days; $99/yr paid tier for App Store + longer). Run on a simulator/device.
  4. Test offline study + reconnect sync ON DEVICE (can't be verified here).
  Optional polish later: splash screen / app icons for iOS (`@capacitor/assets`), Android platform,
  status-bar plugin.

## Retention auto-calibration — feed measured retention back into intervals (2026-07-19)

The stock FSRS weights aim every interval at the pair's TARGET retention (`request_retention`, the slider),
but a learner who consistently recalls *better* than target has intervals shorter than they need — the model
underestimates their memory. Now the calibrate route measures this per track and the scheduler stretches
(or shrinks) intervals to actually land near target, at NO change to target retention.

- **Migration `096_retention_calibration.sql`** (must apply): adds
  `user_scheduler_params.retention_calibration REAL NOT NULL DEFAULT 1.0` — **per answer_field** (each track
  has its own measured retention). `SchedulerParams.retentionCalibration` + `DEFAULT_SCHEDULER_PARAMS` (1.0) +
  both repo `rowToParams` mappings updated.
- **Calibrate route** (`app/api/calibrate/route.ts`): `calibrateBucket` now also stores
  `retention_calibration = clamp(ln(target)/ln(measured), 0.5, 2.5)` (`retentionCalibrationFactor`), where
  `target` = the pair's forward_typed `requestRetention` (passed down from `calibratePair`). measured > target
  → >1 (stretch); < target → <1 (shrink). Only set once a bucket has ≥ its minSample of reviews (same gate as
  `recent_retention_rate`); `measured` clamped to [0.5, 0.995] to avoid ln(1)=0 blow-ups.
- **Recency weighting (2026-07-20)**: `measured` retention is a **recency-weighted** mean, NOT a flat average
  — a review's weight halves every 7 days (`RETENTION_HALF_LIFE_DAYS`), so the past week dominates an earlier
  rough patch (80%→95% over a week measures ≈95%, and intervals stretch to match). The pure math lives in
  `lib/retentionCalibration.ts` (`recencyWeightedMean`, `recencyWeight`, `retentionCalibrationFactor`, moved
  out of the route; tested in `lib/__tests__/retentionCalibration.test.ts`). The route now pulls a BROADER
  pool (`poolSize = min(600, max(minSample·4, 200))`) than the calibrate gate (`minSample`, the old dynamic
  20–150) so the weighting has old-vs-recent reviews to discriminate; the half-life makes the stale tail
  contribute negligibly, so the larger pool never lets old data dominate. This also changes the displayed
  "Measured retention" (library SRS modal reads `recent_retention_rate`) to the recency-weighted value.
- **Engine** (`engine/fsrs.ts` + `engine/dueNow.ts`): `FsrsConfig.retentionCalibration?` (default 1). New
  `scheduledIntervalDays(stability, cfg)` = `max(1, cal · intervalForRetention(S, requestRetention))`, used by
  `scheduled()` and `scheduleGraduatedFsrs`. It multiplies the *scheduled interval only* — stored stability/
  difficulty are untouched (FSRS state stays pristine; the correction is re-applied fresh each schedule, a
  proportional controller that converges as `measured → target`).
- **Session pages (all 3)**: build a per-(pair,track) calibration map from `listForUser()` rows
  (`lib/sessionLimits.ts: buildCalibrationMap` / `calibrationFor`) and pass `retentionCalibration` into every
  `scheduleGraduatedFsrs` cfg — keyed by the reviewed track's answer_field (typed→forward_typed,
  smart→forward_smart, recall→forward_recall, reverse→reverse_recall). Deck session stores the 4 values in a
  ref (single pair); all/folder key by `${src}|${tgt}:${field}`.
- **Forecast reflects it**: `lib/forecastFsrs.ts` `fsrsScheduleSampled`/`monteCarloSteps` (analytics chart) and
  `fsrsScheduleMix` (dashboard "Coming up") take an optional `calibration` multiplier on the scheduled interval.
  `DueForecastProjection` (`PairCfg.{typed,selfg,smart,reverse}Cal`) and `app/study/page.tsx`
  (`PairForecastCfg` + `emit(...calibration)`) read `retentionCalibration` per track and pass it, so projected
  load drops to match the real schedule.
- **Transparency**: the per-pair SRS modal (`app/library/page.tsx`) "Measured retention" table gained an
  **Interval ×** column showing each track's calibration (green >1, amber <1, "—" at ~1).
- Tests: `engine/__tests__/dueNow.test.ts` (calibration scales interval, not stability) +
  `lib/__tests__/forecastFsrs.test.ts` (calibration>1 → fewer reviews in horizon). All green.
- Note: this is the fix for "does the system take my high retention into account?" — before this it did NOT
  (measured retention only fed the forecast/display, never scheduling).

## Per-track target retention (2026-07-19)

`request_retention` is now set + read **per answer_field** instead of only canonically on forward_typed —
so production, self-graded, and reverse recall can each aim for their own retention. No migration
(`request_retention` already exists on every row, migration 076; default 0.90).

- **Settings** (`app/library/page.tsx`): the single "Target retention" slider became **three** — "Typed /
  production", "Self-graded", "Reverse recall". `handleSrsRetention(fields: string[], value)` writes to the
  listed answer_field rows; the production slider writes **both** `forward_typed` + `forward_smart` (so
  whichever production lane is active picks it up).
- **Scheduling** (`lib/sessionLimits.ts` + 3 session pages): `buildRetentionMap(rows)` / `retentionFor(map,
  src,tgt,field)` (parallel to the calibration map). Each `scheduleGraduatedFsrs` cfg now uses the reviewed
  track's own target (`retRef`/`retMapRef`, keyed by answer_field: typed→forward_typed, smart→forward_smart,
  recall→forward_recall, reverse→reverse_recall) instead of the shared `schedulerParams.requestRetention`.
- **Calibration** (`app/api/calibrate/route.ts`): each bucket now calibrates toward its OWN
  `params.requestRetention` (dropped the forward_typed `target` passed from `calibratePair`).
- **Forecast** (`DueForecastProjection` + `app/study/page.tsx`): the projection's retention basis switched
  from **measured** (`recent_retention_rate`) to each track's **target** (`request_retention`) + calibration —
  which is exactly `interval = calibration · intervalForRetention(S, target)`, i.e. it now matches the live
  scheduler (the old measured+calibration basis double-corrected and under-counted the stretch). So the
  per-track sliders visibly move the chart. `PairCfg.{typed,selfg,smart,reverse}P` now hold target retention.

## Performance findings — NOT yet fixed (diagnosed 2026-07-20)

The app feels slow and shows "Loading…" often. Measured causes, worst first. Nothing here is
implemented; this is a work plan.

**The Analytics → Present tab is the worst offender.** Three components mount and fetch independently:
`PresentSnapshot` (2 queries PER DECK + 3 paged), `AccuracyTrend` (1 paged over 30d `review_events`),
`LearningEfficiency` (3 paged, incl. the SAME 30d `review_events` again). `fetchAllRows` pages
**sequentially**, so ~13,700 reviews = ~14 serial round-trips — done twice, because the two charts each
fetch the same window separately. Net: **~28 serial requests, ~27,000 rows shipped to the browser, to
draw lines with ~30 points.**

Ranked by impact per unit of effort:

1. **Aggregate in Postgres (biggest win).** Add RPCs that `GROUP BY day, language` for the accuracy,
   efficiency, and calendar charts. Returns ~180 rows in ONE request instead of ~13,700 in ~14, and
   deletes the client-side bucketing loops. This also removes the paging latency that the 1000-row-cap
   fixes introduced (those fixed real correctness bugs — see below — but cost round-trips).
2. **Lazy-load off-screen charts.** Only `PresentSnapshot` is above the fold; gate the other two behind
   an IntersectionObserver so they don't fetch until scrolled to. ~20 lines, no migration, biggest
   *perceived* win.
3. ~~**Kill the per-deck N+1.**~~ **DONE 2026-07-20 for Study + Library + card search.** Added
   `cardRepo.listAllForUser` / `cardRepo.deckIdsByCard` / `stateRepo.listAllForUser` /
   `climbRepo.listAllForUser` (all paged, all offline-guarded) plus `loadLibraryBulk()` in
   `lib/folderStats.ts`, which loads the whole library in FOUR queries and groups it by deck.
   `computeDeckCounts` takes an optional `bulk` and then does zero queries.
   - `app/study/page.tsx` was **3 requests per deck with a serial dependency** (climb waited on the
     cards response) → now 4 total.
   - `app/library/page.tsx` called `computeDeckCounts` once per root folder (each fanning out per
     deck) AND repeated a 2-per-deck fetch for the pairing totals → both now read from one bulk.
   - Library card search fired `listByDeck` per deck on the first keystroke → now one query.
   - STILL per-deck (not yet done): `LadderStudy`, `DueForecastProjection`, `VocabGrowthProjection`,
     `PresentSnapshot`, and the 3 session pages. Same fix applies — pass `loadLibraryBulk` output in.
4. **No cache across navigations.** Every page mount refetches from scratch, so Study → Analytics →
   Study pays full cost three times. A module-level cache with a short TTL would make tab-switching
   feel instant.

### Study dashboard load — serial chain + payload fixed (2026-07-27)

The dashboard sat on "Loading…" for many seconds. (The *two* loaders users see are different components:
the small faint one is `AuthWall`'s `<Loader />` waiting on `getSession()`; the larger one is
`app/study/page.tsx:902`. Only the second is slow.) Three causes, all fixed — no migration:

1. **The dependency graph was serial for no reason.** `load()` ran four stages back to back —
   profile+decks → scheduler params → whole-library bulk read → language pairs + recent graduations —
   each awaiting the previous despite needing nothing from it. Now every query that needs only the user
   id is fired at once as un-awaited promises and awaited in dependency order; only `deckIdsByCard`
   (needs `decks`) and the full-debt scan (needs the profile flags) come later, and the full-debt scan
   now overlaps the library read instead of following it. ~3 round-trips off the critical path.
2. **The bulk read shipped the whole library to count integers.** `BULK_CARD_COLUMNS` included
   `choices` — the cached AI distractor pools + synonym lists, a JSONB blob per card — plus `hints`,
   `accepted_*_alternatives`, `synced_from_language(s)`, `origin_word(s)`. No whole-library consumer
   (study dashboard, `loadLibraryBulk`, library page) reads any of them; only the session pages do, and
   they load per-deck via `listByDeck` (still `*`). All removed. `rowToCard` already null-safed every
   one, so bulk cards now have `choices: null` and those arrays empty — **do NOT use a bulk card to
   decide whether distractors exist**, same rule as the pre-existing `audioData` caveat.
3. **The page waited on a below-the-fold chart.** `buildForecastDays` — a synchronous FSRS simulation
   of every graduated card — ran before `setLoading(false)`. Now it runs after, behind a
   `setTimeout(0)` yield so React paints the counters/goals first. New `forecastReady` state gates the
   chart's empty-state branch, otherwise `forecast.every(...)` on `[]` flashes the wrong
   "Nothing scheduled yet" message while it computes.

**Investigated and deliberately NOT changed:** `load()` calls `getSession()` even though `AuthWall`
already did. In supabase-js v2 `__loadSession()` returns from local storage unless the token is
expired, so it is not a round-trip — threading a session through context would touch every page for
no gain.

Still open from the list above: #1 (Postgres GROUP BY RPCs), #2 (lazy-load off-screen analytics
charts), and the per-deck fan-out in `DueForecastProjection`, `VocabGrowthProjection`,
`PresentSnapshot`. (#4 cross-navigation cache: DONE 2026-07-28, below. LadderStudy and the 3 session
pages were fixed — below.)

### Cross-navigation read cache (2026-07-28) — `lib/readCache.ts`

Every study surface refetched the same whole-library reads on mount, so dashboard → session →
dashboard paid the full load three times in a minute — worst on the phone where each round trip is
100–300 ms. Now the repo layer memoizes its heavy/shared reads for **60 s** via
`cachedRead(key, fetcher)` with in-flight de-dupe; `invalidateReads(prefix)` busts by family.

- **Cached reads** (key prefixes): `cards:` (listAllForUser, listForDecks, deckIdsByCard), `states:`
  (listAllForUser, listByDeck), `climb:` (listAllForUser, listForCards), `params:` (listForUser),
  `overrides:`, `conflinks:`, `pairs:`, `decks:` (list), `folders:` (list), `prefs:` (get,
  listForDecks), `pipeline:default`. Id-list keys go through `idsKey()` (order-insensitive djb2).
- **Every write method in those repos busts its family** — answering a card (states.upsert), editing
  a card / caching choices or audio (cards.update), settings toggles (params.update), etc.
  Cross-family cases: `decks.resetProgress` busts states+cards+climb; `prefs.resetDeckBacklog`/
  `resetAllBacklogs` bust `states:` (they write card_states, not prefs); `folders.softDelete` busts
  decks too; `params.getOrCreate` busts params (it can insert).
- **Offline bypasses the cache entirely** (checked inside `cachedRead` and short-circuited by the
  repos' own offline guards) — outbox flows must always see their own writes.
- **Cached results are shared objects — treat as IMMUTABLE.** Copy before sorting/patching (all
  current consumers do; there's a test asserting identity).
- **Known bounded staleness (60 s, accepted):** server-side writes the client can't see — the
  `/api/calibrate` route's params updates, and another device's edits. The damped calibration makes
  the former negligible.
- Note the dashboard (BULK_CARD_COLUMNS) and sessions (SESSION_CARD_COLUMNS) read cards via
  DIFFERENT queries/keys, so the dashboard→session hop does NOT share the cards payload — it shares
  states/decks/params/overrides/links/prefs. Back-to-back session starts (the "Study all due"
  per-language buckets) share everything.
- Tests: `lib/__tests__/readCache.test.ts` (TTL, dedupe, prefix invalidation, error eviction, idsKey).
- If you add a repo WRITE to a cached family, add its `invalidateReads(...)` — a missed bust shows up
  as "answered cards still counted due for up to a minute".

### Session start latency — sessions + ladder fixed (2026-07-27)

Starting any study session (Due Now via the 3 session pages, or the learning pipeline via
`LadderStudy`) sat on "Loading…" for seconds. Three causes, all fixed; no migration:

1. **Serial uid-only stages.** Each loader ran 4–6 sequential awaits (overrides → decks/profile →
   scheduler params → confusion links → …) with no data dependencies. All four loaders now fire
   everything keyed on the user id in ONE `Promise.all` wave and await later results in dependency
   order. The `getOrCreate` scheduler-params call (2 serial RTTs: upsert + select) is now derived
   from the bulk `listForUser` rows, falling back to `getOrCreate` only for a genuinely new pair.
2. **Per-deck N+1.** all/folder sessions looped decks with `listByDeck` + the 2-query
   `stateRepo.listByDeck` (2 serial RTTs × N decks); LadderStudy fan-out was 3 requests × N. Replaced
   by `cardRepo.listForDecks(deckIds)` (ONE paged query for the whole scope, chunked `.in()`),
   `stateRepo.listAllForUser` grouped client-side, and `prefRepo.listForDecks`.
   `ladderClimb.listForCards` chunks now run in parallel (chunking bounds the query string, it never
   needed to serialize).
3. **Audio payload.** `listByDeck` selects `cards(*)` including `audio_data`/`audio_sources` — base64
   MP3s, tens of KB per card, shipped for EVERY card in scope. `listForDecks` uses
   **SESSION_CARD_COLUMNS** (`lib/data/cards.ts`): everything a session needs (`choices`, `hints`,
   alternatives) minus the blobs. Stored clips are then hydrated for QUEUED cards only via
   `cardRepo.audioForCards` + **`lib/sessionAudio.ts`** (`hydrateSessionAudio` / `needsAudioHydration`
   / `applyAudioPatch`): the FIRST card's clip is awaited when it has one (it autoplays on mount),
   the rest patch in from the background.

**Traps for future work here:**
- Without hydration, a missing `audioData` is NOT harmless: every play path self-heals by
  REGENERATING via `/api/tts`, and `LadderStudyCard`'s fetch-on-miss then `cardRepo.update`s the
  regenerated clip over the stored one — a Forvo native recording would be permanently replaced.
  Patch `audioSources` too, not just `audioData`: `CardEditModal`'s "Use this" writes
  `{...card.audioSources, [src]: …}` back, so a null `audioSources` clobbers other providers' clips.
- LadderStudy's two profiles selects were merged into one first-wave select WITH the
  core-columns fallback — this also hardened the stop-at-goal cap against the
  not-yet-migrated-profile-column landmine (open thread #3 in HANDOFF, ladder part now done;
  PresentSnapshot is still un-hardened).
- The deck page's `finalizeQueue` is the single queue-commit point (load + Study ahead + elective
  picker) — hydration lives there; keep it that way if you add queue sources.

Counts (Unlearned/Learning/Graduated/Due/Dormant) are a special case of #1 — they pull every card and
state to display five integers. `count: 'exact', head: true` queries would do it without shipping rows.

### The 1000-row cap (fixed, but read this before adding queries)

PostgREST enforces `db-max-rows` (1000 on Supabase) and a client `.limit(n)` does **not** lift it — it
silently truncates. This caused four separate bugs before being caught: analytics charts starved to ~2
days of data, the offline download losing deck links AND conflict baselines, the ladder hanging on a
whole-pair scope, and the review calendar undercounting every day. Use `fetchAllRows`
(`lib/supabasePaged.ts`) for anything that can exceed 1000 rows, always with a deterministic `.order()`.
Also chunk large `.in()` lists (~400 ids) — a 1000+ element `.in()` builds a query string big enough to
be rejected outright.

## Goal carryover (2026-07-20)

Two opt-in toggles let yesterday's shortfall or surplus adjust today's per-language goal.

- **Migration `097_goal_carryover.sql`** (must apply): `profiles.goal_carry_shortfall` +
  `goal_carry_surplus`, both `BOOLEAN NOT NULL DEFAULT FALSE`.
- **`lib/goalCarryover.ts: carriedGoal({baseGoal, yesterdayGoal, yesterdayCount, carryShortfall,
  carrySurplus})`** → `{goal, delta}`. Pure, tested in `lib/__tests__/goalCarryover.test.ts`.
  Rules: a **rest day** (yesterdayGoal null or ≤0) yields neither credit nor debt; the goal **floors
  at 0** and the returned `delta` reports only the adjustment that actually landed (so a 50-card
  surplus against a goal of 20 reports −20, not −50).
- **Scope: yesterday only, deliberately.** Time off leaves you owing one day, never a spiral. This was
  an explicit user decision, as was **the goal NUMBER only** — the serving cap (`daily_new_cards`,
  per-deck) is untouched, so a raised goal is a target, not permission to be served more new cards.
  Do not "helpfully" wire this into the ladder's new-card budget without asking.
- **`app/study/page.tsx`**: the graduation query widened 48h→**72h** (with a 4am turnover the logical
  "yesterday" can start nearly 48h back, leaving no margin) and now buckets into both
  `todayGradCounts` and `yesterdayGradCounts`. `pairsWithGoalsToday` returns
  `{pair, key, goal, delta}` with carryover applied; the row shows a "+N missed yesterday" /
  "N carried over" note, and `pct` guards `goal <= 0`.
- **Settings**: two checkboxes at the foot of the Daily Goals panel (`app/settings/page.tsx`),
  wired through the same profile read/update as `spilloverDue`.
- Applied in two places: the Study page's "Today's goals", and `components/analytics/PresentSnapshot.tsx`
  (both the "Today's goals" list AND the "~N min to learn M new words" tile, whose `remainingNew`/`projNewMs`
  derive from the carried goal). Both read the two profile flags + yesterday's per-pair graduations.
  `ReviewCalendar` intentionally keeps raw per-day goals — a past day's target is a historical record.
- **The two "Today's goals" lists show DIFFERENT slices (2026-07-20, per user):**
  - **Study page** — only pairs that STILL need work (`todayCount < carriedGoal`), just name + `count/goal`.
    No delta note, no green. Met / surplus-auto-fulfilled pairs drop off. It's the "what do I still owe" list.
  - **Analytics → Present** — the FULL picture: every pair with a base goal today (filter on `baseGoal > 0`,
    NOT the carried goal), incl. surplus-auto-fulfilled pairs rendered `0/0 ✓` green, plus the
    "+N missed yesterday" / "N carried over" delta note. `PresentSnapshot`'s `goals` now carries `baseGoal`
    + `delta`. Don't "unify" these — the split is intentional.

## Two-stage Undo in Due Now sessions (2026-07-20)

Pressing Undo after rating a graduated card now has two stages, in all 3 session pages
(`study/all`, `study/deck`, `study/folder`):

1. **First press** — reverts the rating in the DB (restores `prevState`, deletes the review event,
   same as before) AND re-shows the just-rated card **answered** so a different rating can be picked
   without redoing the card. Implemented via a `reRate` state `{queueIndex, userAnswer, wasCorrect,
   selfGraded}`; the render, when `reRate.queueIndex === index`, swaps in `FlashcardMode` with a new
   `resumeAnswered` prop (mounts `revealed=true` → shows the answer + Again/Hard/Good/Easy),
   `autoPlayAudio={false}`. Re-rating calls `handleAnswer(rating, selfGraded ? rating!=='again' :
   wasCorrect, userAnswer)` from the reverted state — so a typed card re-logs a typed event with the
   original typed answer, a self-graded card recomputes correctness from the new rating.
2. **Second press** (while the answered view is up) — `handleUndo` early-returns `setReRate(null)`,
   which remounts the real card component **blank** for a full redo. No DB write (already reverted).

**Undo fully erases the rating's relearn re-show (2026-07-27).** Rating Again (or Hard inside the
relearn loop) adds a COPY of the card to `relearnPool`; after ~5 min the resurface effect splices that
copy into the QUEUE. `handleUndo` used to clear only the pool, so a copy that had already been spliced
survived the undo — it re-showed later carrying the undone rating's relearning state, and answering it
upserted that stale state (resurrecting the erased rating). Now `handleUndo` (all 3 pages) also drops
queue items past `entry.queueIndex` matching the rated item's `card.id` + `reviewTrack` + `isReverse`
with `relearnLapsedAt` set (the relearn-copy marker — see the relearn section). Only later items are
removed, so `entry.queueIndex` stays valid for the prevState map. Known asymmetry, deliberate: REDO
does not re-add the removed relearn copy (it re-upserts `newState` only) — same as redo's pre-existing
behavior of not restoring pool entries.

Wiring notes: the 3 `setUndoStack` record sites now also store `userAnswer, wasCorrect, selfGraded:
productionMode === 'self-graded'` on the `UndoEntry`. `handleAnswer` clears `reRate` at the top (a
fresh rating supersedes the view). `UndoFab show` is `undoStack.length > 0 || reRate !== null` so the
second press stays reachable when the first press emptied the stack. Not applied to the ladder
(`LadderStudy`) — its rung-outcome undo is a separate model; extend there only if asked.

## Due Now counts unified across all surfaces (2026-07-20)

The "Due Now" count differed by surface (deck detail showed 7, Library aggregate + dashboard showed 0)
because each surface re-implemented the due check inline and they'd drifted. Now there is ONE shared
helper and every surface routes through it.

- **`lib/dueStatus.ts`** (new, tested in `lib/__tests__/dueStatus.test.ts`): `isCardStateDueNow(state,
  {tracks, tz, today, forwardState})` + `isDueByLocalDate(dateStr, tz, today)`. The canonical
  definition, matching the session queue + dashboard: **date-level** (turnover-aware, not `dueAt <= now`
  wall-clock), reads the **real per-track columns** (`smart_due_at ?? typed_due_at ?? due_at` for
  production, `recall_due_at` for recall/reverse), **track-filtered** (a ghosted/disabled track never
  counts), dormancy- and reverse-aware (reverse rows need the forward counterpart graduated + not dormant).
- **The three legacy surfaces were fixed** to use it: `app/study/deck/page.tsx` (was `due_at`-only,
  date-level, NO track filter → over-counted 7), `lib/folderStats.ts: computeDeckCounts` and
  `app/library/page.tsx` pair box (were `due_at <= now` timestamp, forward-only), and
  `app/library/folder/page.tsx: countDeck` + card-list `'due'` filter. The dashboard (`app/study/page.tsx`)
  was already correct and is the reference the helper was extracted from (left as-is to avoid touching the
  forecast; its `prodDueOn`/`recallDueOn`/`reverseDueOn` are equivalent to the helper by construction).
- **Plumbing**: `LibraryBulk` (folderStats) now also carries `enabledByPair`, `pairByDeck`, `tz`, `today`;
  `loadLibraryBulk` loads scheduler-track flags + profile tz to build them. Its signature changed from
  `(userId, deckIds, ...)` to `(userId, decks, ...)`. Deck detail + folder view load the track flags +
  tz themselves (small extra fetches). The card-list `'due'` filters (library + folder) use a per-card
  "any row due" check so the list matches the stat box (which counts due ROWS).

## "Stop at daily goal" new-card cap (2026-07-21)

A per-deck toggle that caps new-card intake so a deck never introduces enough to graduate PAST the
language's daily goal (`language_pairs.goals` for today). Keeps topping the pipeline up toward the goal
but no further: goal 20 with 5 graduated-today + 5 in-pipeline → adds 10; goal 10 with 10 in-pipeline →
adds 0 (so you graduate exactly 10, not 11).

- **Migration `098_cap_new_to_goal.sql`** (must apply): `user_deck_preferences.cap_new_to_goal BOOLEAN
  DEFAULT FALSE`. `DeckPreferences.capNewToGoal` + repo mapping (`lib/data/deckPreferences.ts`).
- **UI**: "Stop at daily goal" checkbox in `DeckSettingsPanel` (`app/study/deck/page.tsx`), below the
  "Limit cards in learning" block. Independent of the pipeline cap.
- **Enforcement — `components/ladder/LadderStudy.tsx`**: on the DEFAULT queue for a single-deck ladder
  (`scope.kind === 'deck'`, category not new/learning, online only), it loads the pair's goal + counts
  graduated-today for the pair (72h window, turnover-bucketed, excludes accelerated), then caps the
  fresh POOL: `eligibleFresh = fresh.slice(0, max(0, goalToday − gradTodayPair − learning.length))`.
  Capping the pool (not the queue) makes the existing batch/rolling/refill logic respect it for free —
  the rolling `pendingFresh` refill draws from the same pool, so intake stops once the budget is spent.
  `goalToday === 0` (no goal today) → no cap. Composes with `cardsPerSession`/daily limit (extra ceiling,
  whichever binds first). `hasMore` uses `eligibleFresh.length`.
- **Known limitation**: `gradTodayPair` is pair-wide but `learning.length` is this deck's pipeline. Exact
  for one-deck-per-pair (the common case); a multi-deck pair could under-count other decks' in-flight
  pipelines. Offline is excluded (goal data isn't bundled).

## Due Now session width — full content column (2026-07-27)

The study-session views were `max-w-2xl mx-auto` inside a `max-w-5xl` `<main>`, leaving a wide empty
gutter either side of the card. They're now unconstrained (`space-y-8` only), so they fill `<main>` —
which uses the SAME `max-w-5xl mx-auto px-4` as the navbar container (`components/nav/Navbar.tsx`), so
the card edges line up exactly with the Lexify logo and the profile bubble. Changed in **all three**
session pages (`app/study/{all,deck,folder}/session/page.tsx`), **two spots each**: the main card view
AND the A-vs-B confusion drill view — both are mid-session, so widening only one would make the layout
jump when a drill appears.

Left narrow on purpose: the `max-w-md` "session complete" / error screens (a centered short column is
right for those), and the ladder (`components/ladder/LadderStudy.tsx`) — that's the pre-graduation
pipeline, not Due Now. If the ladder should match, it needs the same change separately.

## Greek articles added to the grading/hint article table (2026-07-27)

`ARTICLES_BY_LANG` in `engine/grading.ts` only knew `es/fr/it/pt/de`, so for Greek
`stripLeadingArticle` was a no-op. Consequence in Due Now: `lib/hints.ts: hintPlan` counts its reveal
from the CONTENT word (article kept visible, letters counted after it) — with no Greek entry it treated
"το απόγευμα" as one word, so the two hint levels just spelled out the article ("τ", then "το") and the
learner spent both hints learning nothing. Added `el:` with all three cases of the definite article
(ο/η/το/οι/τα, του/της/των, τον/την/τους/τις) plus indefinites.

Two things to know if you extend this table:
- **List accented AND bare indefinite forms** ('ένα' and 'ενα'). `normalizeFlexible` runs
  `stripAccents` BEFORE `stripLeadingArticle` when `ignoreAccents` is on, so only the bare form ever
  reaches the lookup in that path — while the hint path passes raw text and needs the accented one.
- The table feeds BOTH grading (`ignoreDefiniteArticles`) and hints, and its values are unioned into
  `ALL_ARTICLES`, the fallback for an unknown answer language. Greek is safe there because its
  characters don't collide with the Latin sets.

Tests: `engine/__tests__/hints.test.ts` (Greek reveal levels, single-word article left alone) and
`engine/__tests__/grading.test.ts` (definite + accent-stripped indefinite).

## Card ℹ panel: every enabled track's own schedule (2026-07-27)

The ℹ stats panel showed ONE schedule group (the active production lane) plus a recall group only when
its columns happened to be populated — so a card's reverse/recognition due date was invisible even
though it's independently scheduled. `components/CardEditModal.tsx` now renders a group per track:

- **Production** (typed / smart / self-graded forward) — unchanged, reads
  `smart_* ?? typed_* ?? due_at`/`interval_days`.
- **Self-graded recall** — `recall_due_at` / `recall_interval_days` on the FORWARD row. Now also shown
  when the pair's `recall` track is merely ENABLED (values render "—" until first reviewed), not only
  when the columns are non-null.
- **Recognition (reverse)** — read off `reverseCardState` (the separate `reviewDirection='reverse'`
  row the modal already loads for the pause control), with its own interval, due date and last-reviewed.

Each group carries a Status row when relevant: `Paused` (dormant) or **"Track disabled — due date
ghosted"**, since a disabled track keeps its scheduling data but is never queued (see the disabled-track
ghosting section). Enabled-ness comes from `buildEnabledTracksMap(listForUser)` keyed by the card's
pair — one extra query added to the modal's existing stats `Promise.all`, `.catch(() => [])` so a
failure just falls back to no status labels rather than breaking the panel.

## IPA toggle on every target-language prompt (2026-07-28)

The IPA button was missing on Due Now self-graded cards (the reverse-recall / "Show answer" flashcard),
which is exactly where it's most wanted — the prompt IS the target-language word. Cause: all three
session pages passed `ipaText`/`onToggleIPA` to `MultipleChoiceMode` and `TypingMode` but **never to
`FlashcardMode`**, even though FlashcardMode has supported both props all along (it renders the faint
"IPA" corner button). The all-session page also passed `ipaText` to its two TypingMode renders without
`onToggleIPA`, so IPA could display there but never be switched on.

Now every mode render in all 3 pages gets `ipaText={currentIpaText} onToggleIPA={ipaToggle}` (5 sites
per page: MC, pre-grad Typing, graduated Typing, the graduated FlashcardMode, and the undo re-rate
FlashcardMode).

`ipaToggle` is gated on `promptShowsSource` — the button only appears when the prompt is the
target-language word (`card.front`), which is the text `/api/ipa` transcribes. Previously the button
also rendered on native-language prompts, where `currentIpaText` is undefined by construction, so
clicking it flipped the stored preference and appeared to do nothing. Forward production reviews
(English shown → produce Spanish) therefore have no IPA button by design; reverse recall does.

`SynonymDueNowMode` still has no IPA support (it accepts no such props) — a separate change if wanted.

## Graduation intervals: Good = next day, Easy = by lifetime errors (2026-07-28)

Rewrote how a card's FIRST post-graduation interval is chosen on an interval-setting rung
(`engine/ladderEngine.ts`). No migration — climb state is opaque JSONB in `ladder_climb.state`.

- **Good (twice in a row) → exactly 1 day**, always. Unchanged behavior, now covered by a test that
  pins it regardless of how many errors preceded it. `graduate()` already snaps to the start of the
  study day using the profile tz + `day_turnover_hour`, so "next day" respects turnover.
- **Easy → `easyInterval(totalErrors)`**, keyed ONLY on the climb's lifetime error SCORE:
  **≤2 → 3-4 days, (2, 3] → 2-3 days, >3 → 2 days (fixed).** The old table keyed off the final rung's
  `messUps` and had an extra "Easy right after a Good" branch — both removed, and the signature
  dropped from `(messUps, lastRating)` to `(totalErrors)`.
- **Errors are WEIGHTED, not counted** (`outcomeErrorWeight`): getting it **wrong** (`again`
  self-rated / `miss` auto-checked) = **1**; a **slip** (`hard` self-rated / `almost` auto-checked)
  = **0.5**; any success = 0. `almost` is the auto-checked counterpart of `hard`, so it takes the
  same half weight — that pairing is an inference, not something the spec spelled out. Halves are
  exact in binary floating point, so the score never drifts. The bands use `<=` rather than `===` so
  a 2.5 lands in the middle band and 3.5 in the bottom one; whole numbers behave exactly as the plain
  "1-2 / 3 / 4+ errors" reading. Practical consequence: four Hards (2.0) still graduate at 3-4 days,
  the same as two outright wrongs.

**`ClimbState.totalMessUps` — the lifetime tally (new, optional).** `messUps` is wiped by
`resetPerRung` on every advance/drop-back, so it only ever meant "errors on the current rung".
`totalMessUps` survives everything. Three subtleties, each with a test:
- It is incremented **ONCE, centrally**, where the outcome is folded into `s` at the top of
  `reviewRung` — so drop-backs and skip-aheads (which `return` early) can't forgive the error that
  triggered them. Do NOT add per-branch increments; they'd double-count.
- It counts **failed auto-checks** (`almost`/`miss` on MCQ/typing/dictation) as errors, which
  `messUps` never did. Most rungs are auto-checked, so without this the tally would miss nearly all
  real mistakes. Error outcomes = `again | hard | almost | miss`.
- `climbTotalMessUps(s)` reads it with a `?? s.messUps` fallback, so a climb saved before this
  shipped still graduates sanely — **undercounted for that one pass** (in-flight cards only).

**`RouteState.lifetimeErrors`** is the pathway-engine equivalent: its `totalAgain` is ALSO per-state
(reset by `enterState`, despite the name), so `stepPathway` now passes `lifetimeErrors ?? totalAgain`
to `easyInterval`. It uses the SAME `outcomeErrorWeight` as the ladder, accumulated OUTSIDE the
streak branches in `bumpCounters` — so `hard` contributes its 0.5 to the score even though it stays
streak-neutral for transitions (pathway's `totalAgain`/`consecutiveAgain` semantics are unchanged).

## Learning pipeline feeds cards in LIST ORDER (2026-07-28)

`LadderStudy` shuffled every queue it built, so pressing Study served a random sample of the deck.
All shuffling is gone — cards now enter the pipeline and are served **front to back in list order**.

- **Order source**: `allCards` is assembled deck-by-deck (deck `position`) and card-by-card (card
  `position`, sorted in `cardRepo.listForDecks`), so `fresh` / `learning` are already in list order;
  the queue builders just stopped reordering them. `pickNextCard` serves unseen cards
  (`readyAt === 0`) in queue order, so the ordering survives into the session, and the rolling-mode
  refill `.shift()`s `pendingFreshRef` — also front of list.
- **Caps limit COUNT, never selection.** Stop-at-goal (`fresh.slice(0, budget)`), batch size
  (`eligibleFresh.slice(0, cap)`) and the daily new-card limit all now take the FIRST N off the top
  of the list instead of sampling. Same for `?category=new` / `?category=learning`.
- The removed helper was `const shuffle = (a) => a.sort(() => Math.random() - 0.5)` — note it sorted
  IN PLACE, so `shuffle(fresh)` also mutated the array it was handed. Don't reintroduce it.
- **Scope**: the learning pipeline (ladder) only. The 3 Due Now session pages still shuffle their
  due queues deliberately — that's review, and `interleaveConfusablePairs` depends on reordering
  there. If you want Due Now ordered too, that's a separate change.

## Dictation rung: editable "Correct answer" (2026-07-28)

The dictation rung is the one screen `LadderStudyCard` renders itself (the `Dictation` sub-component)
rather than delegating to TypingMode/MultipleChoiceMode/FlashcardMode — so it was the only place a
revealed answer could NOT be double-click-edited. Fixed: the "Correct answer: …" text is now an
`EditableAnswerText` (double-click to edit, Enter saves, Esc cancels, empty = delete the card).

Wiring: `Dictation` gained an `onAnswerEdit?: (newText: string) => void` prop, bound at the call site
to `onCardEdit(card.id, answerSide, …)` — the same pre-bound pattern as its `onOverrideAnswer`. It
falls back to a plain span when no editor is supplied. `LadderStudy`'s `onCardEdit` already handles
persistence, deletion on empty text, and clearing audio/choices when the front changes.

**All three revealed texts are editable**: the big green answer panel (correct case), the smaller
line showing the card's OTHER side, and "Correct answer: …" (wrong case). `Dictation` takes
`onAnswerEdit` / `onPromptEdit`, bound at the call site to `onCardEdit(card.id, answerSide|promptSide, …)`.

**Deliberately NOT editable: the red panel on a wrong answer.** That shows what the LEARNER typed,
not a card field — making it editable would write the typo back onto the card.

`EditableAnswerText` gained an optional `className` (default `'font-mono text-ink'`) so it can sit
inside panels with other type styling — the dictation reveal needs `text-lg text-success` for the
green answer and a non-mono `text-sm text-ink-muted` for the other-side line. Existing call sites are
unaffected by the default.

Note: editing does NOT re-grade the attempt just shown. Use "Override as correct" for that. Same
behavior as TypingMode's inline editor.

**Quoted-literal display bug fixed here too**: the other-side line rendered `card.back` RAW, so a back
stored as a quoted literal (`"to extract/draw (from)"` — quotes are kept in the DB on purpose to
suppress comma/slash splitting in grading) leaked its quotes into the reveal. Both sides now go
through `displayText`, per the convention documented at the top of `lib/cardText.ts`.

## Daily goals capped at 2.5x the configured goal (2026-07-28)

Full-debt carryover could pile an unclearable target onto one day (an 8/day Bulgarian pair showing
**33**). `lib/goalCarryover.ts` now clamps every carryover-adjusted goal to
**`MAX_GOAL_MULTIPLE = 2.5` × that day's CONFIGURED goal** via `capGoal(goal, baseGoal)`, applied
inside BOTH `carriedGoal` and `fullDebtGoal` — so all four consumers (study dashboard,
`PresentSnapshot`, `ReviewCalendar`, and the ladder's stop-at-goal intake cap) get it for free.

**The overflow is deferred, not forgiven — and that falls out of the existing model for free.** Debt
is derived from history, not stored: `plannedGoalSum` sums the CONFIGURED goals and the deficit is
recomputed as `grads - planned` every day. Capping only the DISPLAYED goal therefore leaves the
withheld amount in the running deficit, where it reappears tomorrow and is capped again. An 8/day
pair owing 25 drains **20 → 20 → 9 → 8** (unit-tested, including that the totals reconcile).

**Do NOT cap `plannedGoalSum`.** Capping the planned side too would delete the debt instead of
deferring it, and the cascade above would collapse to a single capped day.

Details: floors rather than rounds, so a base of 5 caps at 12 (not 13) and the result is never
strictly above the multiple. A rest day (base 0) caps at 0 — it stays a rest day and pushes its share
forward. The cap is a CEILING only: a surplus still lowers the goal below base. `delta` continues to
report what actually landed (+12 against a base of 8, not the raw +25), matching the existing
"never claim a credit that couldn't fit" behavior.

## Analytics Present + Future load (2026-07-28)

Both tabs were slow for different reasons; all fixed without a migration.

**Present — the same windows were fetched three times.** `PresentSnapshot`, `AccuracyTrend` and
`LearningEfficiency` each independently pulled the SAME 30-day `review_events` (plus `ladder_events`
and graduations, and `profiles` three ways). `fetchAllRows` pages sequentially, so ~14k reviews meant
~14 serial round trips PER component — and because the two charts render inside PresentSnapshot's
`if (!data)` gate they don't even mount until its chain resolves, so those fetches were serial with
each other, not concurrent. New **`lib/analyticsData.ts`** routes all of them through `cachedRead`:
identical requests now collapse to one (in-flight de-dupe covers the same-tick mount, the 60s TTL
covers tab switches). Two invariants to preserve there:
- `windowStartIso` floors to **UTC midnight**. The old per-component `Date.now() - N*DAY` produced a
  different ISO string in each caller (milliseconds apart), so cache keys would never match.
- The column lists are the **UNION** of all three consumers' needs. Trimming one to suit a single
  component silently breaks the others, which read fields off the shared rows.

**Present — per-deck fan-out shipping audio blobs.** Its loop ran ~4 requests per deck in 3 dependent
waves, via `cardRepo.listByDeck` → `cards(*)`, which includes `audio_data`/`audio_sources`. It was
shipping the whole library's base64 MP3s to render a card list and five counters. Now four cached
bulk reads (`listAllForUser` + `listAllForUser` states + `listAllForUser` climb + `deckIdsByCard`)
grouped client-side. Also fixed there: `states.some(...)` inside the per-graduated-card loop
(O(cards × states)) is now a prebuilt reverse-row Map, and `isDue` formats through one hoisted
formatter. `fetchAnalyticsProfile` is hardened with the core-columns fallback, which closes the
PresentSnapshot half of the long-standing not-yet-migrated-profile-column landmine.

**Future — the Monte Carlo pinned the main thread.** `DueForecastProjection` runs K FSRS trajectories
per track per graduated card (millions of iterations) synchronously in the same tick the fetch
resolved, so the tab froze rather than showing "Building projection…". Now `await setTimeout(0)`
before the simulation (same treatment the study dashboard's forecast already had). Both Future
components also swapped their per-deck `listByDeck` fan-out for one cached `listAllForUser` +
`deckIdsByCard`, regrouped per deck so the downstream logic is untouched.

**`lib/dates.ts` caches its `Intl.DateTimeFormat` instances** (keyed by timezone) instead of building
one per call. `localDateWithTurnover` runs once per review event, so a 30-day window was constructing
~30k formatters — hundreds of ms of pure formatting. New `localDate(date, tz)` export is the cached
path for callers that were reaching for `toLocaleDateString` in a loop. `localDateWithTurnover` also
short-circuits the hour lookup entirely when `turnoverHour <= 0`.

**`cardRepo.listByDeck` is now cached too** — it was the only read in `lib/data/cards.ts` without it.
It remains the only card read that ships the audio blobs, which is intentional for callers that need
audio; it is the WRONG method for whole-library work (use `listForDecks` or `listAllForUser`).

Still open: Postgres GROUP BY RPCs would replace the paged row shipping entirely (~30 chart points
instead of ~14k rows), and off-screen charts still fetch eagerly rather than on scroll.

## AuthWall: the small "Loading…" that could hang forever (2026-07-28)

The FIRST loader on every page — small/faint, `components/AuthWall.tsx` — gates the whole app. Three
defects, all fixed:

1. **It could hang indefinitely.** `check()` awaited a `profiles` query with **no `.catch()`
   anywhere**: `getSession().then(check)` was a floating promise, so any rejection meant `setStatus`
   never ran and the gate sat on "Loading…" forever with no error and no recovery. Both the
   `getSession()` chain and the profile lookup are now guarded, and `setStatus('authed')` runs
   whenever a session exists regardless of what the profile lookup did.
2. **It cost a second blocking round trip on EVERY load.** `getSession()` may itself refresh an
   expired token (network), and the onboarding lookup ran serially after it. `onboarding_completed`
   is a **one-way** flag, so it's now memoized per user in `localStorage`
   (`lexify-onboarded:<uid>`) and the query is skipped entirely on every subsequent load. Only `true`
   is ever cached — a user mid-setup must keep being redirected.
3. **It queried twice on mount.** `onAuthStateChange` fires `INITIAL_SESSION` on subscribe, so
   `check()` ran once from `getSession()` and once from the subscription. The lookup now goes through
   `cachedRead`, whose in-flight de-dupe collapses them.

Also: `single()` → `maybeSingle()` (a user with no profiles row yet is normal, not an error), and an
absent/unknown flag is treated as onboarded — never trap someone outside the app on bad data.

**If you add another place that completes onboarding, call `markOnboardingComplete(uid)`** (exported
from `AuthWall`). It writes the localStorage memo AND invalidates the cached read; without it the
gate keeps serving its cached "not onboarded" answer for up to 60s and bounces the user straight back
into setup. Both call sites in `app/onboarding/page.tsx` do this.

## Calibration ceiling LOWERED 2.0 → 1.3 (2026-08-11) — 2.0 failed in the field

The 2.0 ceiling (raised 2026-07-28, below) let every track's multiplier climb until intervals
genuinely outran the user's memory ("I am really forgetting way too much"). Recovery was: user
raised target retention to 0.88, a one-off SQL divided every calibrated interval by its track's
multiplier (onboarded/import-known rows and relearning rows excluded; due dates shifted earlier by
the days removed so the review anchor stayed put) and reset stored multipliers > 1.0 back to 1.0.
`CAL_MAX` is now **1.3** — the stretch is a correction, not a regime. `CAL_MIN` stays 0.7 (the
shrink direction is the one that helps a struggling learner). If stretching ever feels too weak, the
lever is LOWER TARGET RETENTION per track, not a higher ceiling; do not raise it again without
evidence measured retention held at 1.3.

## Calibration ceiling raised 1.5 → 2.0 (2026-07-28) — superseded above

`CAL_MAX` in `lib/retentionCalibration.ts` went from 1.5 to **2.0** (band is now 0.7–2.0). Reason:
every track on the user's account had pinned at exactly ×1.50 — the damped controller wanted to
stretch intervals further than the clamp allowed, so the CLAMP was setting the schedule rather than
the measurement. (Reverse recall was measuring 93% against a 90% target.)

Raising it is safe-ish only because `CAL_MAX_STEP_PER_DAY = 0.08` still applies: 1.0 → 2.0 takes ~13
sustained days of measured retention above target, so a hot streak still can't jump the schedule —
it can only creep. That slew limit is the real anti-whipsaw mechanism; the band is a backstop.

**If intervals start overshooting** (measured retention drifting BELOW target across tracks), lower
`CAL_MAX` before touching `CAL_MAX_STEP_PER_DAY` — shrinking the step just makes the controller
slower to correct, which is the opposite of what an overshoot needs.

Note the alternative we did NOT take: lowering per-track TARGET retention. That reaches the same
longer intervals through the FSRS math instead of a correction factor, and is arguably the more
principled lever if the pinning returns at 2.0 — a calibration factor sitting at its ceiling is a
symptom that the target is mis-set.

## Catch up on a backlog — Settings → Data, beside Redistribute (2026-08-22, migration 122)

Pick a language (or one card type in it) and a date to be level by; the overdue cards are dealt out
across the days between. **Read `features/Catch Up.md` before touching it.**

- **It rewrites real due dates**, like Redistribute. The first attempt stored a target date and only
  capped the session queue — the chart, the counts and the Study-all-due button were all unchanged,
  so the plan was invisible. That version is deleted (its migration 121 too; if you applied it,
  `profiles.catchup_plans` is now an unused column).
- **Safe because only PAST-due dates move.** FSRS derives `elapsedDays` from `lastReviewedAt`, never
  from `dueAt` (`engine/dueNow.ts` + the three session call sites), so difficulty/stability are
  untouched and the review scores identically whenever it lands. `rescheduleOverdueTracks` refuses
  anything due today or later — a future due date encodes an interval the scheduler chose.
- **The due dates ARE the plan.** `profiles.catchup_plans` (migration 122) stores only
  `{targetDate, startedOn, total}` per scope — three HISTORICAL FACTS that never change, so they
  can't drift. How many are LEFT is recomputed from the live cards every load. Never add a
  `remaining`/`done` field.
- **Progress and Reassign need no marker column.** `scheduledIntervalDays` is the recorded gap
  between `lastReviewedAt` and `dueAt`, so a card pushed out without a review has a strictly larger
  gap — `isCarryingDebt()`. Tolerance is `× 1.05 + 1 day` because Redistribute nudges due dates
  within the FSRS fuzz window without updating that field. Reassign passes `replanThrough`, letting
  in-window tracks move ONLY for debt-carrying rows; that check is inside `rescheduleOverdueTracks`
  deliberately, so "unplanned cards stay unchanged" can't be forgotten by a caller. BOTH write paths
  (spread and reassign) re-read the rows immediately before writing — `upsertBatch` writes whole
  rows, so a snapshot row would revert reviews made since load. An "All" spread records one plan per
  language claimed. Pools hold `overdue` + `dueToday` + `plannedDebt` (dueToday is deferrable — an
  overloaded today is what the feature relieves; plannedDebt is rows an earlier spread placed, still
  carrying debt, superseded via `replanThrough`); a normally-scheduled FUTURE card is never
  spreadable, and mid-relearn rows never move at all. The levelling load includes TODAY and excludes only
  strictly-overdue rows — excluding today was the pile-on-today bug (see the feature doc's error
  log).
- **Layout rules** (`assignBacklogDays`, pure): level against the days' EXISTING arrivals so the
  backlog fills the gaps rather than piling on the already-heavy days; highest deferral damage
  earliest (`loss = R·(1 − 0.9^(d/S))` peaks mid-band, so neither rock-solid nor long-gone cards go
  first — "most overdue first" is the wrong instinct); deeply lapsed cards (R < 0.30) spread evenly
  across every day, capped at 25% of any one. Sanity-checked against the real reported backlog in
  `lib/__tests__/catchUpRealistic.test.ts` — 1,500 overdue flattens to under 400/day.
- **One catch-up per card, enforced twice.** Structurally, spreading moves a card out of "overdue"
  and `rescheduleOverdueTracks` refuses anything not strictly overdue, so an overlapping later plan
  can't re-deal it — which is also why ALL of a row's overdue tracks move together (leave one behind
  and the row reads as overdue forever, uncleanable). Plus a liveness re-check at write time: the
  panel re-reads the rows before writing and skips any already claimed, same as `planDedupeDeletions`.
- **Write the lane column AND `due_at`** (queue building reads the lane, counts read `due_at`);
  reverse rows use their own `recall_due_at`; time-of-day is preserved because it carries the
  turnover offset. The write is chunked at 200 in the panel — `upsertBatch` sends one request.

**`lib/dueStatus.ts` gained `cardStateDueBucket` / `daysOverdue`, and all three readers now share one
`activeDueDates()` gate.** That file exists because surfaces drifted apart; keep new readers on it.

**`lib/reviewPace.ts` is extracted from `PresentSnapshot.tsx`** (recency-weighted median response time
per language × direction × typed); both import it now. The panel's own query is a capped
`limit(1000)` single request, NOT a 30-day window — 30 days of review_events is ~14k rows over several
serial pages, the exact regression the 2026-07-27 perf pass removed.

## Goal "modes" are per-language and derived (2026-08-22)

A language is **schedule-driven when it has a live schedule, weekday-goal-driven otherwise** — that
per-pair precedence (already in `pairsWithGoalsToday`) is the whole model. The Daily / Per weekday /
Schedule tabs in Settings are VIEWS: switching never retires a schedule and never rewrites goals
(`profiles.goal_mode` stores only the last-open tab). The retire-to-switch dialog and the
switch-to-Daily collapse are gone; in fixed-goal tabs a scheduled pair shows a "driven by its
schedule" badge instead of inert inputs.

Two dead ends, documented so they stay dead (`features/Goal Scheduler.md` §6):
- A GLOBAL goal mode (briefly: `listActive` gated on `goal_mode`) forces retiring every schedule to
  use daily goals anywhere — which is exactly how stale weekday values on unscheduled pairs became
  invisible ghost goals. Do not reintroduce a global gate.
- Daily view's single input binds Sunday while the dashboard reads today's weekday; it warns about
  and can collapse hidden non-uniform values.

## Known backlog / open issues

- **#55**: "Merge" action for duplicate cards creates a new duplicate instead
  of reusing the existing card.
- **#59**: Exact-duplicate cards can still get duplicated on save (separate
  from #55).

#55 and #59 have not been actioned yet as of 2026-06-15. (The
"confusions aren't fed back into distractors" item was addressed this
session — see migration 026 above.)

- **Partial (2026-06-15)**: `study/all/session` and `study/folder/[folderId]/session`
  now have `?category=` support and "Study ahead" (page reload), but still use
  the old auto-elective behavior (silently load not-yet-due graduated cards) when
  no `?category=` is given, and have no ElectivePicker. The ElectivePicker + in-memory
  remainingElective tracking + deck-prefs-driven batch limit are only in `study/[deckId]/session`.

## Vocabulary onboarding (2026-07-30, migration 107 — APPLIED)

Bulk intake for words the learner already knows: paste a list, rate confidence 1–4, and bands 2–4
graduate straight into Due Now instead of climbing the ladder. **Read
`features/Vocabulary Onboarding.md` in full before touching this.** Entry point: Create → "Onboard
vocabulary" (beside *Preview deck*). Highlights and the things easy to get wrong:

- **Bands** (`engine/onboarding.ts`): 1 = don't know → **no CardState at all** (stays Unlearned, the
  ladder takes it); 2/3/4 centre on **7 / 30 / 180 days**, windows **3–11 / 15–45 / 126–234**, which
  are non-overlapping on purpose. Difficulty = `initialDifficulty(['hard'|'good'|'easy'])`; stability
  = `stabilityForInterval(assignedDay, pairTargetRetention)` — from the day the card ACTUALLY landed
  on, not the band centre, so the stored state explains its own due date.
- **`stabilityForInterval` moved from `lib/forecastFsrs.ts` into `engine/fsrs.ts`** (the engine can't
  import lib). Still re-exported from its old home, so existing importers are unaffected.
- **Spreading** (`engine/density.ts`): `seedOnboardLoad` once at mount (ONE `countDueByDateRange` over
  the 1–234 day horizon), then `claimSpreadDay` mutates that map per rating — batch-quality spreading
  with zero queries per keystroke. Each direction claims its own day.
- **Writes BOTH rows**, mirroring `LadderStudy.graduate()`: forward (smart *or* typed columns per
  `activeProductionTrack`) and reverse (`recall_*`). `acceleratedMode: 'bulk_known'` → normal FSRS
  scheduling, excluded from daily goals. `reps` stays 0 / `lastReviewedAt` null — a self-rating is not
  a review and must not enter analytics.
- **Duplicates are dropped on the FRONT alone** (`normalizeFrontKey` / `partitionExistingFronts` in
  `lib/duplicates.ts`: whitespace, grammatical tags, one leading article, case). The gloss is ignored,
  the scope is the whole language pair, and skipped words are NOT added to the new deck. Rating a word
  you already have would create a second card with a competing self-assessed schedule.
- **`card_onboarding` exists because band 1 writes no card_states row** — identical to an un-rated
  card. `band IS NULL` = still queued; it's the only way a half-finished session can be resumed
  ("Finish onboarding" on the deck page). Don't try to infer the queue from missing states.
- **Online only** — `OfflineUnavailable`, no local-store path, nothing enqueues to the outbox.
- **Rating screen card actions**: a **trash** button (top-right of the card) soft-deletes the card AND
  calls `cardOnboarding.remove` — the row must go explicitly, because `softDelete` only sets
  `deleted_at` so the FK cascade never fires and the deck would keep offering "Finish onboarding".
  No confirm, no undo. **Double-click either side** to edit (`EditableAnswerText`), persisted with the
  same rules as `LadderStudy`'s `onCardEdit` (front edit clears audio + choices, back edit clears
  choices; empty submission deletes).

### `INPUT_WORD_CAP` 1000 → 5000, and why generation is now chunked

The cap was raised so a whole frequency list can be pasted. That exposed a latent bug:
`/api/cards/generate` answers in ONE model call and slices at `MAX_CANDIDATE_CARDS` (150), so a
1000-word list would have returned 150 cards and **silently dropped the other 850**. All generation now
goes through **`lib/generateCards.ts`** (75 lines per wordlist request, ~600 words per extraction
request, 3 in flight, exact repeats dropped, `failedChunks` reported instead of losing the run). Both
call sites use it. **Any new caller of `/api/cards/generate` must go through `generateCards`** — hitting
the route directly with a big input truncates without an error.

New shared helper `lib/mapLimit.ts` (bounded-concurrency map + `chunk`); `lib/offline/download.ts`'s
private copy was removed in favour of it. `buildFolderOptions` moved out of `app/create/page.tsx` into
`lib/folderOptions.ts` so the preview and onboarding destination pickers share it.

## Batch deck import — Word doc → folders + decks (2026-07-30, no migration)

Create now has a **"Single deck / Batch of decks"** toggle at the very top. Batch mode reads a `.docx`
locally and builds the folder/deck tree its headings describe, then saves the decks ONE AT A TIME
through the normal two-step duplicate check. **No AI anywhere.** Read
`features/Batch Deck Import.md` before touching it. Things easy to get wrong:

- **`lib/docx.ts` adds no dependency** — a `.docx` is a ZIP, read with the platform's
  `DecompressionStream('deflate-raw')` (Chrome 80+/Safari 16.4+; iOS 16.4+ WKWebView). Three layers:
  `unzipEntry` → `extractDocxParagraphs` (pure) → `parseDeckPlan` (pure). 24 tests, including a ZIP
  round-trip built with `CompressionStream` — no binary fixture in the repo.
- **Heading detection has two paths.** Real Word heading styles (`Heading1`/`Title`/`outlineLvl`) win
  outright, and when present bold is ignored as mere emphasis. Otherwise bold lines are headings,
  ranked by font size (largest = shallowest, document-default size sorts deepest). The second path is
  the important one: assistant-generated docs often use direct bold formatting and NO `w:pStyle` — the
  user's `Spanish_First_200.docx` has none at all.
- **A bold line that parses as a word line is vocabulary, not a heading** — losing a heading merges
  decks, losing a line loses data.
- **Duplicate checks accumulate across the import**: the in-memory library is appended after each deck
  saves, so deck 7 sees the words deck 2 created. Folders are reused by name per level, so a re-import
  doesn't fork the tree.
- **`prefetchChoices` and language sync are deliberately NOT run** in batch mode — both are AI, and 198
  cards would be 198 model calls. `autoGroupByGloss` IS kept (deterministic).

## New-word time estimate is pipeline-aware (2026-07-31, no migration)

The Present tab's "~N min to learn M new words" used to be `recent ladder time ÷ recent words
graduated` per language. Measured, but **blind to the shape of the pipeline**: shorten a ladder from
six rungs to two and it kept quoting the old figure until a month of history washed through, and a
language with no history borrowed a global average describing a completely different pipeline.

Now, per language (`lib/pipelineCost.ts`, pure, 30 tests):

```
time per new word = minimum answers to graduate   (STRUCTURE — read from the live config)
                  × struggle factor               (MEASURED — extra attempts actually taken)
                  × ms per answer                 (MEASURED — that language's pace)
```

- **`ladderMinAnswers`** sums the cheapest advance rule per rung (rules are OR-ed). **`pathwayMinAnswers`**
  is a BFS shortest path to the terminal state — a pathway has no fixed length, so the shortest route
  is the only structural number that means anything (the adaptive preset scores 3, matching its
  documented fast route). Drop-backs and skip-aheads are ignored: this is the FLOOR, and struggle is
  what accounts for the messy real path.
- **`struggleFactor` is pooled ACROSS languages, deliberately.** Per-language it would be circular —
  dividing a language's measured answers by its own structural minimum and multiplying straight back
  returns the measurement, so a pipeline edit would have no effect, which is the whole bug. Pooling
  means one language's edit moves only that language, while "people make about this many mistakes"
  stays steady. Clamped to [1, 4]: you can't beat the minimum, and a thin unlucky window shouldn't
  quote an absurd figure.
- `PresentSnapshot` loads each pair's ladder/pathway in the existing first query wave (pathways only
  for pairs actually in pathway mode — there's no list API, so it's one read per such pair).
- Falls back to the old measured per-word figure only when the pipeline can't be read at all.

## Elided articles: two apostrophe bugs (2026-07-31, no migration)

Both surfaced on Italian `l'…` and affect every language with an elided article (fr `l'`, it `l'`/`un'`).

**1. A misspelling was reported as an ARTICLE error.** `l'attezzo` vs `l'attrezzo` said "missing or has
a different definite article". `gradeTyping`'s article branch extracted the article with
`split(/\s+/)[0]` and tested it against the article set — which works for `il cane` but never for an
elided article, since there's no space. So `userArticle` was always `''`, the "same article ⇒ it's just
a typo" guard at the top of the loop could never fire, and any 1-char slip inside such a word fell into
the article branch. Fixed with **`leadingArticle(s, lang)`**, the exact counterpart of
`stripLeadingArticle` (it recognises the same two forms, space-separated and elided). **Keep the two in
step** — that mismatch was the whole bug.

**2. "Card says: …" appeared on a correct answer.** Typing `l'agnello` against a card storing
`l’agnello` (curly) is graded correct — `unifyApostrophes` handles it — but `TypingMode` gated the note
on a RAW string comparison, so it fired on essentially every elided article. Now gated on
**`sameWording(a, b)`**, which ignores apostrophe style, Unicode composition and spacing. Case is
deliberately still significant (it carries meaning for German nouns), so a capitalisation difference
still shows the note.

## Per-language full-debt reset (2026-07-31, migration 109 — APPLIED)

Settings → Daily goals → Full debt now has **Reset all** plus one button per language, which put that
language's goal straight back to the configured number.

**There is no stored counter to zero.** The debt is derived — `grads − planned` summed since the
enable date — so a reset can only mean "start the sum from today". Migration 109 adds
`profiles.goal_full_debt_resets` (JSONB, `{"es|en": "2026-07-31"}`); the effective start for a pair is
`effectiveDebtSince(globalSince, resets, key)` = **the LATER of the two**, so a global reset overrides
a stale per-pair entry and neither can resurrect a balance the other cleared. Keeping it stateless is
load-bearing — see the 2.5x cap note, which only works because the total is recomputed each day.

**Every consumer must use the per-pair date**, not the global one: `app/study/page.tsx` (goal + the
graduation bucketing loop), `components/analytics/PresentSnapshot.tsx` (goals, standings, and its own
bucketing loop), and `LadderStudy`'s stop-at-goal cap. Missing one means a language shows a reset goal
on one surface and the old debt on another. The graduation queries already fetch from the GLOBAL since
date, which is a superset of any per-pair date, so no query changed — only the per-row day filter.

Turning full debt off clears the resets: they only mean something relative to a running balance, and a
stale one would silently re-apply if it were switched back on.

## "Current standing" — the running full-debt balance (2026-07-31, no migration)

A panel in **Analytics → Present** (`components/analytics/PresentSnapshot.tsx`, below Today's goals),
shown **only in full-debt mode** — the only mode with a cumulative balance to report. Per language:
how many cards you'd need to have finished by now to be level. **Red + signed** when behind
(`-30` = thirty owed), **green** when ahead, **blue** when exactly level.

It belongs here rather than on the study dashboard for the same reason the two goal lists differ (see
the 2026-07-20 note): the dashboard answers "what do I still owe *today*", Analytics → Present carries
the full carryover picture. Don't move it back.

`goalStanding` in `lib/goalCarryover.ts` (pure, 8 tests):
`grads since enable − (planned since enable + today's goal) + exemptionAdjustment`.

- **Counts TODAY on both sides, deliberately.** A balance through yesterday alone would sit at a
  flattering number all day and lurch at turnover; including today means it starts each morning down
  by today's goal and climbs to zero as you study — which is what "on track" means.
- **Uses each day's CONFIGURED goal via `owedGoalForDate`, never the displayed one.** The displayed
  goal is clamped to 2.5× base; reading the balance off that would forgive the withheld remainder that
  is supposed to roll forward. Same reason `plannedGoalSum` must never be capped.
- Includes pairs with **no goal today** — a language you owe 30 cards on must not vanish from the
  standing because today is a rest day.
- Bar widths are relative to the largest imbalance on screen, so languages compare against each other.

## `listOwned` was capped at 1000 rows — THE duplicate-leak root cause (2026-07-31)

`cardRepo.listOwned` was a bare `select('*')` with no paging, so PostgREST silently truncated it at
**1000 rows**. It backs *every* duplicate check in the app, the merge picker, and `bulkCreate`'s reuse
backstop — so on any language pair past 1000 cards, duplicate detection was simply **blind to the
rest of the library**, and the ℹ merge picker reported "No cards found" for words plainly present.
That, more than the front-vs-back matching, is why a mass import filled the library with duplicates.

Now `fetchAllRows` + `.order('id')` + `cachedRead`, and it selects **BULK_CARD_COLUMNS** rather than
`*` — it was shipping every card's base64 audio to compare two strings. Same caveat as the other bulk
reads: **do NOT use a card from `listOwned` to decide whether distractors or audio exist.**

`bulkCreate` now busts `cards:` **again at the end**: its own `listOwned` call repopulates the cache
mid-method with the pre-insert library, so the up-front invalidation alone left a stale answer behind
for the very next duplicate check.

## Synonym linking is two-way and transitive (2026-07-31)

`addMember` moves ONE card, so "link B to A" pulled B out of its own group and stranded B's other
synonyms. New `linkAsSynonyms(a, b)` in `lib/data/synonymGroups.ts` handles all three cases —
neither grouped (create), one grouped (join), **both grouped (merge)** — via a new `mergeGroups`.
`autoGroupByGloss` and both split-into-synonyms call sites route through it. This is the fix for the
bug recorded in `features/Card Connection Agent (proposal).md` §1.

## Named ladders + pathways, and presets (2026-07-31, migration 108 — APPLIED)

`saved_learning_configs` (`user_id, kind, name, config jsonb`, unique on user+kind+name) is a
**library**, deliberately separate from `learning_ladders`/`learning_pathways`, which hold what a pair
is actively studying — saving a shape can't disturb a language mid-study. Re-using a name updates that
entry. UI: `components/settings/ConfigLibrary.tsx`, above the editor on the ladders settings page.
**Loading only fills the editor**; the editor's own Save is what persists, so trying a preset is never
destructive.

Three presets each in `lib/learningPresets.ts` (pure, 15 tests). The pathway one worth knowing is
**Adaptive (advanced)**: the diagnostic and the interval-setter are the SAME stage, so a transparent
cognate graduates in three questions and two minutes; support stages exist only after a failure.
Success is one Easy or two Goods in a row — not two Easies, which would slow down exactly the words
it exists to accelerate.

**No progress bar in pathway mode** (`LadderStudy`). Only a ladder has a fixed length; a pathway can
branch backwards indefinitely, so any percentage is a guess dressed up as a measurement and the bar
stalls or slides. The graduated COUNT (`1/8 graduated`) still shows in both modes — that's a fact, not
a projection. The `pct` computation is left intact and simply unused in pathway mode.

**`ratedCount` predicate (2026-08-10)** — "rated [Good] [2] times [in a row | in total]", the readable
way to express "advance after two Goods". EXACT outcome match: an Easy does NOT count toward a Good
streak, unlike the old `counter` kind whose success/failure aggregates lump pass/good/easy together
(`consecutiveGood` really means "successes in a row"). Engine: `RouteState.outcomeTotals`/
`outcomeStreaks` (optional — legacy routes evaluate as zero), bumped in `bumpCounters`, reset by
`enterState` like every counter, evaluated in `conditionMatches`. Editor: the "rated N times" row in
the predicate kind select; `rating: 'pass'` covers auto-checked states. It exists because the
natural-looking alternative — "rating is Easy AND rating is Good" — can never fire (one answer has one
rating), which is exactly what the user had built. 6 tests in pathwayEngine.test.ts.

**"Learning" classification reads BOTH climb shapes (2026-08-10)** — `lib/climbProgress.ts:
climbInProgress` (pure, 7 tests), used by the deck page's `statusOf` AND `lib/folderStats.ts:
computeDeckCounts`. The old inline check was `cl.rungIndex >= 1`, which (1) never matched a PATHWAY
route (`RouteState` has `stateId`/`history`, no `rungIndex` — so an advanced pathway card stayed
"New" forever, since pre-graduation there's no card_state row either), and (2) called a ladder card
dropped back to rung 0 "New" again. The rule now: **a card that has EVER left its first state is
Learning** — read from `rungHistory`/`history`, which survive drop-backs; live `rungIndex` is only
the fallback for climbs saved before rungHistory existed. If you add another surface that classifies
Learning-vs-New from a climb row, use this helper — do not re-inline the rungIndex check.

**Bulk card reset now busts the read cache (2026-08-10).** `handleBulkReset` on the deck page deletes
`card_states` + `ladder_climb` with DIRECT supabase writes, which the 60s repo cache never sees — so
reset-then-Study loaded the cached pre-reset rows and the ladder resumed cards mid-pipeline ("I reset
these words and they didn't start over"). All six direct-write sites in `app/study/deck/page.tsx` now
call `invalidateReads('states:'/'climb:'/'cards:')`. Standing rule: a DIRECT supabase write to a
cached family must bust the cache, same as repo writes.

**The trap that shaped it: a pathway self-transition RESETS the per-state counters.** `stepPathway`
runs `enterState` on any taken transition, including one pointing back at the same state — so a
"repeat this stage" self-loop wipes `consecutiveGood` and "two Goods in a row" can never be reached.
Express "repeat" by matching NO transition: the engine keeps the card in place, preserves counters,
and re-shows after the state's `minReshowSeconds`. Also note `consecutiveAgain` is streak-neutral for
Hard, so "2 Hard in a row" has no direct expression — `attemptsInState >= 3` covers it.

## Front-only duplicate detection — the non-AI layer (2026-07-31, no migration)

A mass import leaked duplicates because **nothing in the app matched on the front alone**: `tier1` is
exact front AND back, `tier2` is front and back after article-stripping and lowercasing. So a library
holding "cielo = sky" plus an imported "cielo = heaven" was flagged by *nothing*. Two cards for one
word means two competing schedules — that's a duplicate whatever the glosses say.

- **`lib/duplicates.ts` gained a third tier, `'front'`** (same word, different gloss), plus
  `findFrontMatch`, `analyzeDuplicateWithFront` (exact/near/front) and `analyzeFrontDuplicate`
  (front-only, gloss ignored entirely). All build on the existing `normalizeFrontKey` — NFC, grammatical
  tags stripped, one leading article stripped, lowercased.
- **`normalizeTier1` now applies NFC.** It was the missing piece everywhere: iOS keyboards and web
  paste emit DECOMPOSED accents, which compared unequal to precomposed ones, so the same visible word
  sailed through every gate. Tested with explicit `\u` escapes (a decomposed literal is invisible in
  source and an editor would silently normalize it into a tautology).
- **Batch import is FRONT-ONLY** (`analyzeFrontDuplicate`) — the user's explicit call. Default action
  on a hit is `merge` (reuse the existing card); a repeat *within* the same deck gets the new `'skip'`
  action, because neither copy is saved yet so there is nothing to merge with. "Ignore all" became
  **"Add all anyway"** and clears the flags, so the banner and the two-step gate stop re-asserting a
  decision already made.
- **Create + deck-add use `analyzeDuplicateWithFront`** — exact/near still win; `'front'` is an extra
  flag with the same resolve-per-card UI. The deck-add page also gained the in-batch scan it never had
  (the AI can emit the same word twice across chunks and neither copy is in the library yet).
- **`bulkCreate`'s silent reuse is deliberately still exact front+back.** It has no UI; silently
  merging "vino = wine" into "vino = he came" would be invisible data loss.
- **Homographs land in this tier by design** (vino, banco, cielo). It flags, never blocks — the
  per-card "Add anyway" is the escape hatch.

## Card-editor agent: side visibility + group de-dupe (2026-07-31)

- **Sides (`front` / `back` / `both`)** — the agent can be blinded to one side so it isn't swayed by
  it ("find cards with the same word" shouldn't read the glosses). The hidden side is stripped at
  `analyzeBatch` (`lib/agents/cardEditor.ts`), the ONLY point where card text leaves the browser, and
  **a blinded agent may not edit that side** — it can't know the current text, so anything it produced
  would be invented. Enforced in three places: the prompt is built per-side, the route filters
  hidden-side edits and strips stray values, and the client drops them again.
  **`split` requires backs** (it's defined purely in `primaryBack`/`extraBacks`) and is removed from
  the schema in front-only mode. The REVIEW UI always shows the whole card — proposals are rebuilt
  from the local `ScopedCard`, never from the model response.
  This fixed a latent crash: the route's no-op filter did `e.back.trim() !== src.back.trim()` with no
  guard, so a missing side threw a `TypeError` inside `.filter()` and surfaced as an unhandled 500.
- **De-dupe emits ONE proposal per GROUP**, not one per extra copy. `EditProposal` gained
  `action: 'dedupe'` with `group` (every copy) + `keepCardId` + a stable `id`; **on a dedupe proposal
  the inherited `cardId`/`deckId` are meaningless — never read them.** Two modes: *same word*
  (front-only) and *exact copies* (front+back).
- **The default keeper is the copy with the most review progress** (graduated > learning > untouched,
  then reps). Approving used to keep whichever copy came first, which could delete months of study in
  favour of a fresh import. Every copy is rendered in full — keeper in normal ink, the rest red — and
  clicking any card makes it the keeper.
- **De-dupe now requires a scope.** It used to fall back to "all decks if none selected"; that is not
  a safe implicit answer for something that proposes deletions.
- A group can **span decks**, so each delete gets a grant for its own deck; a partial failure throws
  and the proposal stays on screen instead of being advanced past half-applied. `approved`/`denied`
  count CARDS, not proposals.
- **Undo now covers deletes too** (2026-07-31). A visible **Undo** button (⌘Z still works, one shared
  code path) reverses the last approval and re-queues the proposal. `applyProposal` returns an
  `AppliedUndo`; for a dedupe it **snapshots each doomed card's `card_states` BEFORE deleting**,
  because `soft_delete_card` DELETES those rows — un-deleting alone would resurrect the card stripped
  of every review (reps, lapses, difficulty, stability, due dates). Typed-answer overrides are not
  restored (the RPC drops them; not worth a snapshot).
- **`planDedupeDeletions` is the never-delete-the-last-copy guard** — pure, 6 tests. A group is built
  from a scan that may be minutes old, so at APPLY time each member's liveness is re-checked
  (`deps.getCard` returns null for a soft-deleted card) and the plan **refuses** if the chosen keeper
  is already gone or fewer than two copies remain. Without it, approving two groups that overlap — or
  re-approving after an undo — could delete every copy of a word. The pure split exists because the
  old test asserted through `applyProposal`, which can't construct a Supabase client under jest and
  was therefore only ever testing that it threw *something*.
- **"Accept all N remaining"** applies the whole queue behind a confirmation. Each proposal still goes
  through `applyProposal`, so the liveness guard runs per group. Failures are counted and reported
  rather than aborting the run. Deliberately **not** undoable as a unit — `lastApplied` holds one
  proposal, and pretending otherwise would be a lie; that's what the confirmation is for.
- The review panel shows **`N left`** (`+ more to scan` when batches remain unanalyzed, since on the
  AI path the true total isn't known until they're scanned).

## JSX whitespace: a space after `{expr}` is eaten on a wrapped line

Hit twice this session ("14 wordsrated", "library.Remove it above"). JSX trims leading/trailing
whitespace from **every line** of a text node, including the first — so
`{count} word{s} rated.` wrapping onto the next source line renders `wordsrated`. It only bites when
the text node spans more than one line, which is why some strings look fine and their neighbours don't.

**Fix: put any interpolated sentence in a single template literal inside one `{...}`.** JSX cannot
alter characters inside a JS template literal, so the whole class of bug disappears rather than being
patched. To audit: grep for `}` followed by a space and a letter, then check whether that text node
reaches a closing tag on the same line.

## Goal Scheduler — deadline-driven goals (2026-08-08, migration 114 — APPLIED)

A fourth goal mode beside Daily / Per weekday, chosen per language in Settings → Daily Goals.
Instead of "8 words a day" you say "200 new words by Dec 1" and the daily number is worked out.
**Read `features/Goal Scheduler.md` in full before touching any of it.**

**The one rule:** today's goal is RE-DERIVED every morning from `words left ÷ capacity left`, never
stored and never accumulated. 100 in 20 days = 5/day; miss a day and it's 100 in 19 = 6/day. That IS
the make-up mechanism — there is no debt ledger. Same statelessness `lib/goalCarryover.ts` depends
on, and load-bearing for the same reason. The user chose this over debt-style catch-up explicitly.

**A live schedule SUPERSEDES that pair's weekday goals AND its carryover mode.** Never stack them:
the re-derived goal has already absorbed the miss, so full debt on top charges for it twice. The
weekday goals stay stored underneath and come back when the schedule is retired.

Model (all in the pure, 52-test `lib/goalSchedule.ts`):
- **`dayCapacity`** — `dateExceptions[date]` (wins outright, INCLUDING over the ceiling) > that
  weekday's `weekdayLimits` clamped by the ceiling > `dailyCeiling`. `null` ceiling → `Infinity`
  (not 0 — "unset" must not read as "can't study"). Outside `[start, deadline]` → 0.
- **`waterFill`** spreads the load; per-day limits are **CAPS, NOT WEIGHTS**. Proportional spreading
  (`remaining × cap/Σcap`) looks equivalent and isn't — it hands a Friday capped at 3 a proportional
  share when the even split is only 2. There's a test named after this.
- **Checkpoints**: `activeSegments` = future checkpoints + the deadline, each its own window;
  **today's number is the largest demand among them**. Counts are CUMULATIVE, which is what makes a
  missed checkpoint self-correcting — it drops out and its words stay in the next window's remaining.
- **`scheduleRemedies`** — raise ceiling / reduce target / move deadline. `minimumCeiling` is a
  BINARY SEARCH, not `remaining / daysLeft`, because weekday limits also cap each day; it returns
  **null when no ceiling helps** (the limits are what bind).
- **`schedulePace`** counts TODAY on both sides (matching `goalStanding`) and measures against
  capacity consumed, not calendar days, so a scheduled day off isn't "behind". Falls back to equal
  per-day weights when capacity is Infinity — otherwise it's Infinity/Infinity and always reads 0.
- **`plannedForDate`** is the stable historical target for a PAST day, deliberately independent of
  progress. ReviewCalendar must use this, not `scheduleStatus`.
- `new_words` excludes auto-graduated cards; `total_words` includes them. `baselineCount` is the one
  stored number and it's a SNAPSHOT (value at creation), not a counter.

**Wired into all four goal consumers**, each a short branch on "does this pair have a live
schedule": `app/study/page.tsx`, `PresentSnapshot` (goals AND the standing panel, which now shows
scheduled pairs via `status.pace` in every mode), `ReviewCalendar` (via `plannedForDate`), and
`LadderStudy`'s stop-at-goal cap. `progressForSchedules` is the shared `doneSoFar` loader — one paged
read for all `new_words` schedules plus a head-count per `total_words` one, deliberately NOT cached
since it must move the moment you graduate a card. Every schedule read is `.catch`-wrapped so an
unapplied migration 114 falls through to the old carryover behaviour instead of blanking a page.

**`card_states` HAS NO `id` COLUMN** — it is keyed on (user_id, card_id, review_direction). A
`select('id', {count:'exact', head:true})` against it 400s, and if the caller swallows the error you
get a confident wrong number (this shipped once as "you have 0 words" on a 1000-word library).
Project `card_id`. Related rule: never `.catch(() => 0)` a count the user reads as data — an
unreadable value and a real zero are different facts and must look different.

**A schedule needs a target OR just numbers (migration 116).** `targetCount`/`deadline` are
NULLABLE: a "pattern" schedule ("8 a day, none Sundays") is open-ended, its goal each day is simply
`dayCapacity`, drawn over a rolling `PATTERN_HORIZON_DAYS` (180) window. Pattern measures report
NEUTRAL values (`feasible: true`, `pace: 0`) rather than zeroes that read as no-progress. A target
without a deadline is an error in both the validator and the DB. **The editor's calendar now appears
as soon as the schedule states anything** — it used to be gated behind `targetCount > 0`, which made
it impossible to block out travel before committing to a target. **`profiles.daily_word_ceiling` is a real CAP across ALL languages, in EVERY goal mode** —
`lib/dailyCeiling.ts` (pure, 13 tests). It DEFERS rather than discards: what doesn't fit rolls to the
next day and is capped again (same contract as `capGoal`; there's a conservation test). A crowded day
is WATER-FILLED between languages so a small ask isn't shaved for a big one. `applyDailyCeiling` is
the forward projection (combined calendar); `shareDayAcrossLanguages` caps a single day and is what
the dashboard + PresentSnapshot use for today — carry-in never applies to today because a schedule
re-derives from what's left. The banner flags what spilled PAST the horizon (work with nowhere to go),
not "days over the limit", which no longer exist by construction. In Daily/Per weekday mode the
withheld words only return if carryover is on — schedule mode re-derives them for free.

**The Daily/Per weekday/Schedule toggle is GLOBAL** (`profiles.goal_mode`, migration 115),
one choice for all languages. It is a UI mode: NO consumer reads it, so leaving Schedule mode prompts
to retire the live schedules rather than letting them drive goals invisibly, and a page load with any
live schedule opens in Schedule mode regardless. The column is read behind a full-then-core select
fallback (the not-yet-migrated-profile-column landmine). Schedule mode leads with
`GoalScheduleOverview` — all languages on one calendar, each day a `conic-gradient` pie split by
language in its `assignLanguageColors` colour, hover for exact percentages; dragging there marks time
off across EVERY schedule, and rest-day chips set a weekday to 0 on all of them.

**Goal progress panel (Analytics → Present)** — a card per LANGUAGE, in one of two shapes.
`kind:'recurring'` (a pattern schedule, or plain weekday goals with no schedule) states the number
itself — "8 a day" / "56 a week" — because it has no finish line to be a percentage of; rendering
those as targets gave a bar stuck at 0% and a row of zeroes. A language stating no number anywhere is
omitted. `kind:'target'` is the full progress card: progress bar, words learned
SINCE the schedule started, still to go, today's number, calendar days left (study days called out
when days off make them differ), pace, next checkpoint. `learnedSince` differs by kind on purpose:
`new_words` progress IS `doneSoFar`, `total_words` is `doneSoFar − baselineCount` — showing the raw
total there would credit you for words you already knew. Sits below Today's goals and answers a
different question ("is this on track" vs "what do I owe now"), the same split the two goal lists have.

**The Future forecast follows the goal system** (`DueForecastProjection`): new-card intake is a
per-day series — schedule plans (ZERO after the deadline), pattern capacity, weekday goals, then
`applyDailyCeiling` across languages — via the superposition `load(d) = Σ_c intake[c]·reviews(d−c)`
(reduces to the old `dailyGoal·cum(t)` when intake is flat; computed sparsely off the MC steps, never
an O(H²) dense convolution). Dashed **deadline markers** in the language's colour explain the load
taper after a goal is met; they respect the language filter. **`VocabGrowthProjection` uses the same
intake series** (summed per source language): each curve is `base + cumulative intake`, so it
FLATTENS at a deadline instead of quoting `avgGoal · 730` vocabulary sizes no goal asks for — the
straight `<line>` became a sampled `<path>` because the curve now bends.

**Daily Goals is its own page now: `/settings/goals`** (linked from Language configuration, same
pattern as `/settings/ladders`). It owns the mode toggle, the schedule editor, the **drag-select
calendar** (`GoalScheduleCalendar` — drag days to mark time off or cap them, click one to add a
checkpoint; past days render `plannedForDate`, future days the live plan), and the carryover block,
which now saves itself with a TARGETED profile update — the settings page's omnibus `handleSave` no
longer writes the `goal_*` columns, so don't put them back.


## Sequential goals (2026-08-13, migration 120)

A pair may now hold a QUEUE of live schedules: finish one, the next takes over by DATE, automatically.
Migration `120_sequential_goal_schedules.sql` drops the one-live-schedule-per-pair unique index
(replaced by a plain partial index). The rules:

- **Activation is derived, never stored** (`pickCurrentSchedule` in lib/goalSchedule.ts, tested):
  earliest-starting live schedule whose deadline hasn't passed owns the pair; the day after its
  deadline the next in line takes over. When EVERYTHING has expired the most recent one is still
  returned so the "deadline passed — retire it" warning can't vanish. Open-ended patterns never
  expire, so they never hand over on their own.
- **Every goal surface maps `listActive` rows through `currentSchedulesByPair(rows, today)`** —
  dashboard, PresentSnapshot, ReviewCalendar, both Future charts, LadderStudy's cap. A bare
  `new Map(rows.map(...))` silently keeps whichever row came last now that pairs can hold several.
- **`repo.save(userId, input, id?)`** — id updates that row, no id INSERTS. The upsert-by-pair is
  GONE; a caller that doesn't say which schedule it's editing creates a duplicate. `getForPair` now
  takes `today` and returns the date-active one; `listForPair` returns the queue.
- **Editor** (GoalScheduleEditor): a chip strip of the pair's queue ("● now" / "↦ next" / "ended")
  + a "+ and then…" chip that drafts a follow-up starting the day after the queue's last deadline.
  Retiring the active schedule promotes the next in line.
- The Future charts project only each pair's CURRENT schedule — an upcoming successor becomes
  visible when it takes over (documented, deliberate v1).
- Checkpoints (click a calendar day) already existed and are unchanged — they're the
  "one long goal with interim targets" answer; queues are the "goal after goal" answer.

## Plan kinds + pattern debt (2026-08-10, migration 117)

The study-plan editor now leads with **Long-term goal / Daily goal / Weekly goal**. The kind is
DERIVED, never stored: `targetCount != null` → long-term, `weeklyTarget != null` → weekly, else
daily; the candidate builder nulls the fields the chosen kind doesn't own so a stale target in the
form can't round-trip a daily goal back into a long-term one. Migration `117_pattern_debt.sql` adds
`weekly_target`, `debt_carry_missed`, `debt_carry_extra`, `debt_reset_at` to `goal_schedules`.

- **`patternPlanForDate(schedule, date)`** (lib/goalSchedule.ts) is the ONE way to ask what a
  pattern day plans: daily = `dayCapacity`; weekly = the `weeklyTarget` water-filled across that
  Monday-week's capacities + `distributeIntegers` (per-week deterministic, always sums to the
  target). `schedulePlan`/`assignedPlan` and BOTH Future charts go through it — raw `dayCapacity`
  would project a weekly pattern at its cap every day.
- **Pattern debt is derived, never stored**: balance = planned-since-`progressStart` minus
  done-through-YESTERDAY; `carryMissed` keeps the deficit side, `carryExtra` the surplus, either
  alone clips the other to 0. goal = clamp(base + balance, 0, cap) where cap = `dailyCeiling` else
  `floor(base × 2.5)`. The cap DEFERS by construction — nothing is stored, so the withheld words
  regrow from history tomorrow. Debt is pattern-only: a long-term goal re-spreads, debt on top
  double-charges.
- **Pattern pace is ALWAYS computed (2026-08-12), debt or not**: `pace = doneSoFar − (planned since
  `progressStart` through yesterday + today's base plan)` — today counts on BOTH sides, matching
  `schedulePace`/`goalStanding`, and it is UNCLIPPED (the carry flags clip only what adjusts the
  GOAL, via `debtBalance`). The Goal progress panel shows the Pace metric on recurring cards whenever
  a schedule supplies a start date; schedule-less weekday goals have no start to measure from and
  show none. Debt-mode pace changed with this (it used to be `-debtBalance`, through-yesterday and
  clipped) — that was an inconsistency, not a feature.
- **`scheduleStatus` takes optional `doneToday`** — without it, today's work both fills the goal and
  shrinks the balance. Dashboard passes `todayGradCounts`, PresentSnapshot `gradToday`, LadderStudy
  `gradTodayPair`; the editor preview omits it (accepted deflation).
- **Reset button** = `debtResetAt: today`, persisted immediately FROM THE SAVED CONFIG (not the
  candidate) so it can't commit unsaved form edits. `progressStart(schedule)` returns the reset
  date when debt is on and it's later than `startDate`; `progressForSchedules` and the editor's
  progress fetch both count from it. A reset is a DATE, not a zeroed counter.
- `-debtBalance` for a zero balance is `-0` — `pace: -debtBalance || 0` normalizes it (a test
  caught `expect(0).toBe(-0)` failing).

## "→ tomorrow" deferral works under schedules too (2026-08-12, no migration)

The dashboard's "→ tomorrow" button (shown when a language's remaining goal is **≤ 5** — was < 5)
now also appears for pairs driven by a goal SCHEDULE. It does NOT use `goal_deferrals` there —
no schedule consumer reads that list. `deferScheduleToTomorrow` (app/study/page.tsx) speaks the
schedule's own vocabulary: `dateExceptions[today] = 0`.

- **Long-term target**: zeroing today is all it takes — the goal re-derives from what's left, so the
  remainder spreads over every remaining day by construction. Don't force it onto tomorrow.
- **Weekly pattern**: the week's target re-water-fills across the remaining days. (Deferring the
  week's LAST day drops the remainder unless debt carry is on — known, accepted.)
- **Daily pattern**: nothing conserves it, so tomorrow's exception is explicitly set to
  `patternPlanForDate(tomorrow) + remaining`. Exceptions ARE the plan in daily framing.

Guard: an existing `dateExceptions[today] === 0` makes it a no-op (no double-defer). The row drops
off "Today's goals" immediately because `pairsWithGoalsToday` depends on `schedules` state.

## Organizer planner: truncation salvage (2026-08-12)

First real run failed with "did not return a usable plan" — a big plan hit the output-token ceiling
and the JSON died mid-stream. `app/api/agents/organizer-plan/route.ts` now: MAX_TOKENS 16k→**32k**;
`extractJson` salvages a TRUNCATED response by keeping every complete step (a `}` closing back to
depth 2 ends a step — steps are the only depth-3 objects in the shape) and closing the JSON, so the
client's existing `stopReason === 'max_tokens'` warning shows a usable partial plan instead of an
error; when nothing is salvageable the error distinguishes "too large — narrow the scope" from
"unusable — rephrase", and the raw head/tail is `console.error`ed server-side for diagnosis.

## Organizer scales to thousands of cards (2026-08-12) — short ids + staged planning

The user then hit **"Failed to fetch"** on a big scope + long docs: the function died mid-generation
(no `maxDuration`, non-streamed call) and one giant model call is structurally wrong at that size
anyway. The rebuild, all behind `planMigration`:

- **SHORT IDS everywhere** (`lib/agents/modelExport.ts`, pure, 19 tests). The model-facing export
  labels folders `[f1]`, decks `[d2]`, cards `17: front = back`; the client maps them back to UUIDs.
  This also fixed a REAL bug: the old export contained NO ids at all, so every moveDeck/moveFolder/
  moveCard the model proposed referenced ids it invented and was silently dropped by `validatePlan`.
  A card's short id names the (card, deck) LINK — a shared card gets one id per deck, so a move is
  unambiguous — and `translateSteps` fills front/back/fromDeck from OUR data, never the model's echo.
- **Two paths by size** (`SINGLE_SHOT_MAX_CHARS = 60_000` of library+doc text): small scopes keep the
  one-call plan; big scopes run **structure → deterministic doc moves → optional leftover batches**:
  1. `mode: 'structure'` — tree WITHOUT card lines + document OUTLINES (section paths, counts, 8
     samples) → container steps + `sectionRoutes` (every doc section → destination deck path) + a
     `leftovers` policy (`leave` / `route` / `judge`).
  2. `resolveDocMoves` — CLIENT-SIDE, no model: every doc word matched by `normalizeFrontKey` to a
     scope card (or pull-in candidate) and moved to its routed destination. This is what makes
     "thousands of doc-listed cards" free. Section with no route → its own path (docs-literal default).
  3. Leftovers (cards no doc names) only touch a model again if the structure stage said `judge`:
     batches of 250 through `mode: 'assign'` (numbered destination menu, index answers), 2 in flight
     via `mapLimit`; a failed batch loses its assignments, not the plan. `route` sends them all to one
     deck; no instruction → always `leave`.
- **Transport**: `export const maxDuration = 300` + the Anthropic call now STREAMS (SSE accumulated
  server-side) — a long non-streamed generation is what produced the connection drops. Per-mode
  output ceilings: plan 32k / structure 8k / assign 8k.
- NOTES lists are capped at 60 entries (`capList`) — a thousand-line pull-in list was its own blowup.
- The page shows staged progress via `onProgress` ("Assigning cards (3/12 batches)…").
- `OutOfScopeCard` gained `back` + `deckId` (pull-in moves need a source deck without a lookup).

## Practice: known-words steering GUTTED, cloze is interactive (2026-08-12)

At the user's direction ("takes a million years… incredibly awkward… gut it completely"). Deleted:
the score → repair → verify loop (`scoreSentence`, `sampleHelperWords`, `repairCandidates`,
`vocabularyCoverage`, `lib/practiceVerify.ts`, the repair + verify routes), the "Prefer words I
already know" checkbox + slider, and the `practiceGraduatedPct` domain field/repo method (the DB
column remains, unread). Generation is ONE Haiku call: natural sentences, full translation, a gloss
for EVERY word incl. function words. The bank no longer re-scores — `pickBankExercises(stored,
targets, plan)`. The player (`ClozePlayer`) shows the translation under the sentence AT ALL TIMES
(replaced the Hint button) and every word is tappable → in-context gloss + the learner's own card
via the page's `findCard` (token lemma → card lemma, else `normalizeFrontKey`). `segmentFlagged` →
`segmentWords` in lib/practiceRender.ts. Old banked sentences predate the change and may read
stiffly — `DELETE FROM practice_sentences` lets the bank refill naturally. More exercise types on
this page are the declared next step. `features/Practice Mode.md` carries the retirement banner.

## Practice: matching game (2026-08-12; reworked same day per user)

Second exercise type on `/practice`, chosen by the "Exercise" toggle in Session settings ("Fill the
blank" | "Matching pairs"). `components/practice/MatchingGame.tsx`: pair target word ↔ native
meaning, in ROUNDS of 8 (two independently-shuffled columns). **No word cap** — rounds make any
selection just more boards. A "Word side" toggle picks which column holds the target words
(`targetSide` prop). Needs NO generation — starts instantly. Matching is by pair id, so duplicate
glosses can't cross-match. Tracks time + mistakes; the cloze-only sections hide in matching mode.
Matching draws from `chosen` (labeled, drillable targets) — an unlabeled card can't be picked.

## Practice: audio toggle + attempt log (2026-08-12, migration 119)

- **Audio**: 🔊 toggle in BOTH players' headers (`usePracticeAudio.tsx`, localStorage
  `lexify-practice-audio`, device-level on purpose). Cloze speaks the ANSWER (the inflected surface
  form, via plain `speak`) after a naturally-correct check; matching speaks the word on EVERY tap of
  a target-language tile, through `speakCard` (stored clip → TTS → device voice) with a `speak`
  fallback for unresolvable ids.
- **Attempt log**: `practice_attempts` (migration **119 — MUST BE RUN**; owner-RLS, write-only for
  now) records every answer: exercise kind, card id, prompt, expected, the learner's RESPONSE, and
  for matching the `confused_card_id` they wrongly paired. Cloze logs at ADVANCE (not at check) so
  the verdict reflects any override; each redo of a re-queued item logs as its own attempt.
  `PreparedExercise.targetCardId` exists for this link. Repo:
  `lib/data/practiceAttempts.ts` — callers fire-and-forget with `.catch(() => {})`; a failed log
  line must never interrupt a session. Nothing reads the table yet — it exists so future features
  (confusion mining, weak-word surfacing) start with history.

## Organizer: delete empty decks/folders (2026-08-12)

Two new step kinds, `deleteDeck` / `deleteFolder` — the "no deletions" rule is now "EMPTY containers
only". The invariants:
- **A deletion may only ever remove a container, never contents.** The executor re-checks emptiness
  at RUN TIME and throws instead of cascading: decks against the SERVER (`listByDeck` length), and
  folders against the live ctx (which every earlier move/delete mutated). A refused deletion lands
  in `failed` with "not deleted — N cards still inside".
- **Ordering**: deletions run LAST (`RANK` deleteDeck:4, deleteFolder:5), deck-before-folder, and
  deleteFolder DEEPEST-FIRST via a `depth` field that `translateSteps` computes from the REAL tree
  (never trusted from the model — there's a test where the model lies about it).
- **Undo**: new `restore()` on the deck/folder repos (`deleted_at = null`) — a full reversal ONLY
  because the container was empty by invariant (the deck RPC's card-side effects never fired). Undo
  runs newest-first, so restores happen before cards move back in.
- `validatePlan` drops unknown ids and repeat deletions of the same container; `groupPlan` shows
  them as a "Cleanup" group at the end, mirroring execution order.
- **"🧹 Delete empty folders & decks" chip** (same day): deterministic — whole-library scan, folder
  emptiness cascaded to a fixpoint, straight into the review/apply/undo flow with NO model call.
  Deck emptiness via `listForDecks`, never `deckIdsByCard` (first-deck-only → shared-card decks
  would misread as empty). `libraryText: ''` marks a plannerless plan and hides "What the planner
  read".

## Deck page filter is LOCAL STATE, not useSearchParams (2026-08-12)

**Bug (user report)**: the ★ filter worked at folder level but did nothing at deck level. The folder
and library pages hold `activeFilter` in React state; the deck page read it from `useSearchParams()`
and toggled via `router.push` to the same route with `?filter=` — the SAME same-route-param
re-render landmine the "← Library back button" fix documented (Next 16 + React 19): the URL changed,
searchParams didn't propagate, nothing rendered. Fix mirrors LibraryPageBody: `activeFilter` is
state seeded from the URL; the star button/stat boxes/"Show all ✕" set state directly and push/Link
the URL only for deep links + back/forward (a `useEffect` on searchParams re-syncs when the
re-render DOES fire). Rule: on the query-param routes, never let rendering depend on
`useSearchParams()` updating after a same-route navigation — drive it from state.

## Library lists: folders and decks are ONE ordered list (2026-08-12)

**Bug (user report)**: dragging a deck ABOVE a folder dropped it INSIDE the folder. Two causes:
`commitDrop` on both library pages treated ANY deck-on-folder drop as "move into" (ignoring the
before/into/after zones `getDropPos` already computed), and rendering was "all folders, then all
decks", so a deck above a folder couldn't even display. Now `lib/libraryOrder.ts` (pure, 6 tests):

- `interleaveLibrary(folders, decks)` — one list sorted by `position` across both types; equal
  positions keep FOLDERS FIRST so never-reordered libraries look exactly as before.
- `planMixedReorder(rows, dragging, targetId, pos)` — splice + reinsert, then write a SHARED 0..n
  index back to BOTH tables (each table only needs its own relative order preserved; a shared index
  does that and fixes the interleave). Null on no-op/unknown id — write nothing then.
- Both `app/library/page.tsx` (root) and `app/library/folder/page.tsx` render ONE map over the
  interleaved rows and route all before/after drops (any type on any type) through the plan.
  **"Into" is now ONLY the middle third of a folder row** — that's the entire fix for the user's bug.
- The folder page's private `reorder` helper was deleted as orphaned; the root page keeps its copy
  for the language-pair GRID (a separate, unrelated drag system).

## Folder counts blind to climbing cards (2026-08-10)

**Bug (user screenshot)**: decks showed cards in Learning while the parent folder showed 0 —
"impossible". `app/library/folder/page.tsx` had its own inline `countDeck` that classified purely
from `card_states` rows, but a card mid-climb (ladder OR pathway) has **no card_states row until
graduation** — only a climb row — so the folder counted it Unlearned. The deck page and
`lib/folderStats.ts` already used `climbInProgress`. Fix: the folder page loads
`SupabaseLadderClimbRepository.listAllForUser` alongside its per-deck fetches and mirrors the shared
`statusOf` rule in its counts, its stat-box card filter, and the card status labels. **Any surface
that classifies cards New/Learning must consult `climbInProgress(climb.get(cardId))` — card_states
alone cannot see pre-graduation progress.** Same pass fixed the two remaining stale
`rungIndex >= 1` checks (`app/study/page.tsx` dashboard rollup, `PresentSnapshot` card lists) and
the deck page's **"Rung NaN"** badge — a pathway `RouteState` has no `rungIndex`, so pathway
learning cards now read "Learning" while ladder cards keep "Rung N".

## Shared bulk-action panel + Make dormant (2026-08-10)

The deck page's "N cards selected" bar was extracted into **`components/CardBulkPanel.tsx`** and now
also appears on the stat-box filtered card lists of the **Library root, folder view, and Study
dashboard** — select cards anywhere you can see them, without entering the deck. The panel OWNS the
writes (reset/star/move-to-learning/dormant/delete/graduate, plus the accelerated-track checkbox);
pages react through `onApplied(change)`: the deck page patches its local copies (the old inline
logic, moved into `applyBulkChange`), the three list pages just clear selection and refetch (their
repo reads are invalidated by the operations themselves).

- **New: "Make dormant"** — pauses BOTH directions via `setDormancy(userId, cardId, {dormant}, 'all')`,
  matching the card editor's "Make dormant now". Adaptive like the star button (any non-dormant
  selected → pause all, else wake all). Cards with **no state row are skipped** — dormancy lives on
  card_states — and the button's tooltip says how many will be skipped.
- **Checkbox placement on the list pages**: rows there are `<Link>`s. The checkbox sits OUTSIDE the
  Link in a wrapping div — inside it, `stopPropagation` suppresses Next's client-side handler but
  leaves the anchor's NATIVE navigation intact, and `preventDefault` would stop the checkbox from
  toggling. Don't move it back inside.
- Ghost-selection safety, 14-day due-date spread on graduate, bulk_known vs import_known, and the
  cache-busting on reset (direct `card_states`/`ladder_climb` deletes + `invalidateReads`) all moved
  into the panel unchanged — one implementation now.
- Same pass made the Library-root and Study-dashboard filtered lists **climb-aware**
  (`climbInProgress`), closing the last two lists where a mid-climb card filtered as New.

## Study Starred (2026-08-10)

Every starred filter list (deck page, Library pair view, folder view) got study buttons, SPLIT BY
PHASE: **"Study Starred (n)"** sends non-graduated starred cards through `LadderStudy`
(`category=starred` on the ladder pages) — the pair's CURRENT ladder/pathway — and **"Review
Starred (m)"** sends graduated ones through the elective review sessions (`category=starred`,
graduated-matching only). The first cut ran everything through the review pages' elective branches,
which build LEGACY step-pipeline queues (`initialCardState` + steps) and ignore the configured
ladder — the user hit it immediately ("Step 1 · recognition" on a pathway pair). Rule: the review
session pages must never build queues for non-graduated cards' learning; that's the ladder's job.
Neither starred session is capped (starring is explicit). Also fixed the deck page's starred filter
showing a "Study Due Now" button with the due count — starred fell through the count/label
ternaries.

## Legacy step-pipeline study flow eradicated (2026-08-10)

The "old old ladder" — session pages walking non-graduated cards through `pipeline_steps`
("Step 1 · recognition") — is gone as a study flow. Learning happens ONLY via the pair's configured
ladder/pathway (`LadderStudy`).

- The three session pages (`/study/deck/session`, `/study/folder/session`, `/study/all/session`)
  accept only `category=graduated|due|dormant|starred`. Bare URLs (the old "new + due" sessions) and
  `category=new|learning` **redirect** to the matching ladder page (`routes.ladderDeck` /
  `routes.ladderFolder` / `/study/ladder/all`, carrying the category through; pairless
  `/study/all/session` falls back to `/study`).
- Deleted with it: the new/learning elective branches, every no-category queue-builder (new-card
  budgets, in-pipeline buckets, `limitedLearningSet`), the deck session's elective picker
  (unlearned + early-review), `computeActiveLearningSet` in lib/sessionLimits.ts, the spillover
  toggles (deck gear + settings; the `spillover_due` columns stay, values preserved), and the
  backlog-reset buttons + `resetDeckBacklog`/`resetAllBacklogs` (nothing read `introducedDate` for
  budgeting anymore).
- "Step N" status labels on the Study/Library/folder card lists became "Learning" — step order is a
  legacy concept no session surfaces.
- KEPT (still current behavior): `engine/pipeline.ts` — `initialCardState` for boot-backs and
  "Move to learning", the graduated branch of `progressAfterReview` (scheduling + relearn loop),
  `fastTrackCardState` for bulk graduation. `features/Learning Pipeline.md` carries the retirement
  banner. Sanity check when touching sessions: `grep "productionMode: null" app/` must stay empty —
  that was the marker of a step-learning queue item.

## Ladder logs frozen + pathway replays (2026-08-10, migration 118)

**Bug (user report: "the learning pipeline logs no longer work")** — two independent failures:

1. **The list was frozen at the OLDEST 1000 events.** `SupabaseLadderEventRepository.listForUser`
   ordered ascending with `.limit(8000)` — but PostgREST's 1000-row cap is NOT lifted by a
   client-side limit (documented landmine), so once lifetime attempts passed 1000 (~Jul 20) every
   newer session was invisible. Fixed with `fetchAllRows` paging. `lib/analyticsData.ts` already
   paged correctly; only the Logs list had the bad query.
2. **Pathway attempts logged no position.** `onOutcomePathway` wrote `fromRung: 0, toRung: 0`
   (a RouteState has no rung index), so pathway sessions had nothing to animate. Events now log the
   STATE INDEX in `pathway.states` (graduated = one past the end), `pathway: true`, and the landed
   state's display name (`state_name` — lane labels stay historically accurate after pathway edits).
   Migration `118_ladder_event_pathway.sql` adds the two columns.

**Pathway replay animations** — `components/analytics/PathwayReplay.tsx`, used by `LadderLogs` when
`session.isPathway` (any event has `pathway: true`; `SessionSummary` gained `isPathway` +
`stateNames`). Three switchable styles, persisted in localStorage (`pathway_replay_style`):
`map` (state nodes on a track, cards cluster/hop between them), `climb` (the ladder lanes metaphor
with named state lanes), `trails` (per-card step-trail over session time with outcome ticks + a
playhead). All share one playback clock and the same `cardLevelAt` data. Pathway sessions logged
BEFORE 118 render with an explanatory note (all events at 0→0 — nothing can move). Ladder sessions
keep the original `LadderReplay` unchanged.

## Settings pages reformatted (2026-08-10)

Both variants of `SettingsScreen` (`/settings` general + `/settings/language`) moved from one
`max-w-lg` column of skinny panels to a `max-w-5xl` page with a two-column grid (`md:grid-cols-2`,
two manual `space-y-5` column stacks so tall panels don't leave holes; stacks vertically on mobile).
**Daily goals is now the FEATURED CARD at the top of Language configuration** (full-width, primary
button) — the user asked for it first. Language variant columns: left = Study defaults +
Redistribute; right = Learning ladders, Language colors, Language Sync, Vocabulary labels; Danger
zone full-width at the bottom. General variant: left = Profile + Time zone; right = Appearance,
Replay tutorial, Offline. Section markup unchanged (data-tour attributes intact) — only reflowed.

## Pathway "Revert to default" (2026-08-10)

Two defects on `/settings/ladders?source=..&target=..` in pathway mode:
1. The button only rendered when `pathwayCustom` — a pair following the default (or with a stale
   flag) had no button at all. Now `onReset` is passed whenever `isPair`; pressing it on a
   default-following pair just reloads the default, harmless.
2. `resetPathway` loaded `ladderToPathway(ladder)` into the editor — a conversion of the LADDER,
   not the saved default pathway — so "revert" showed a pathway the pair would never study. It now
   deletes the pair row and loads `pathRepo.getDefault()` (falling back to the ladder conversion
   only when no default pathway exists). Semantics unchanged otherwise: reverting DELETES the pair
   row, so the pair follows the live default from then on.
Also: the pair-page subtitle now says custom-vs-default for pathways like it always did for ladders.
Note the standing trap: `persistPathwayLayout` auto-saves on node drag, silently forking a
default-following pair into a custom one — the always-visible revert button is the recovery path.

**Per-language chips (same day, user-reported):** the default page's pair list labeled pairs
custom/default from LADDER rows alone, so a pathway-mode pair with a dormant custom ladder read
"custom" even when its pathway followed the default. The chip now resolves the pair's ACTIVE mode
(`language_pairs.learningMode`, falling back to the profile default) and checks that mode's own
rows — `SupabasePathwayRepository.listCustomPairKeys` (default ''/'' row and empty `{}` rows
excluded) for pathway pairs, ladder rows for ladder pairs — and reads "pathway · default" /
"ladder · custom" so the mode is visible at a glance.

## Card organizer agent — rebuilt as a MIGRATION PLANNER (2026-08-11, no migration)

The organizer no longer answers "where does this card go?" one batch at a time. It exports the scope,
diagnoses deterministically, writes a whole migration PLAN, previews it, and runs it end to end on
one approval — reversibly. **Read `features/Card Organizer Agent.md` before touching it.** The points
that bite:

- **The instruction is GROUND TRUTH; documents are supporting evidence.** The instruction says how
  literally to read the documents. They are separate fields in the planner request for that reason —
  don't concatenate them.
- **The model plans; it never audits and is never trusted with ids.** Duplicates / missing words /
  out-of-scope cards are computed in `lib/agents/migrationPlan.ts` and handed in as facts;
  `validatePlan` then drops every step whose id isn't in the client's own library copy. Dropped steps
  are SHOWN, not hidden.
- **Sonnet 5** (`app/api/agents/organizer-plan/route.ts`), not Haiku — this is global planning over a
  full library export, and a weak plan approved in one click is the worst failure mode.
- **`orderSteps`**: createFolder → moveFolder → moveDeck → moveCard, parents before children, so a
  destination always exists. The prompt prefers ONE `moveDeck` over fifty `moveCard`s.
- **Undo is a journal replayed backwards** (`migrationApply.ts`), and it DOES delete folders the
  migration created — safe only because undo runs in reverse, so their contents have already moved
  out. The link-destination-first / unlink-source-second rule is unchanged and non-negotiable.
- Out-of-scope cards can be pulled IN when the user allows it; that permission is enforced in
  `validatePlan`, not just in the prompt.
- **Deleted as orphaned**: `lib/agents/cardOrganizer.ts`, `lib/agents/organizerApply.ts`,
  `app/api/agents/card-organizer/` and their test — the per-batch flow they implemented is gone.

## Editing a ladder/pathway mid-climb bricked the deck (2026-08-10)

**Bug (user report)**: editing the pathway/ladder while cards were climbing it made Study say
"Nothing to study — all done" forever. `LadderStudy`'s reconcile only checked climb SHAPE
(`rungIndex` vs `stateId`), not whether the stored position still EXISTS — so a RouteState pointing
at a deleted state id, or a `rungIndex` past the end of a shortened ladder, passed the shape check,
was pushed to `learning`, and then rendered nothing: the card was in the queue but had no state to
present, so every queue came out empty.

Fix: `validPosition` extends `rightShape` with an existence check (`effPathway.states.some(id)` /
`rungIndex < effLadder.rungs.length`). A dead climb is restarted from the start of the CURRENT
shape — **only those cards**; every healthy climb keeps its place. The repair is also PERSISTED
(`climbRepo.save` for the repaired ids only), because otherwise the broken row survives until the
card is next answered and every other surface keeps reading the dead position.

Rule for future edits here: any check on a stored climb must validate the POSITION, not just the
shape — a config edit can invalidate a position without changing its type.

## Practice moved under Study in the nav (2026-08-11)

`/practice` left the top-level nav row and became a **hover sub-item of Study** (`StudyMenu` in
`components/nav/Navbar.tsx`), the same pattern Analytics and Settings already used — drilling your own
vocabulary is a mode of studying, not a separate destination. Three details:

- **The parent lights up for its children.** `active = pathname === '/study' || subs.some(s =>
  pathname.startsWith(s.href))`, so being on /practice still shows Study highlighted. Without that,
  nothing in the top bar indicates where you are on the Practice page.
- **Offline hiding moved.** Practice is online-only and used to be hidden via the `OFFLINE_HIDDEN`
  top-level filter; it's no longer in `NAV_LINKS`, so that filter can't reach it. It's now hidden by
  passing an EMPTY `studySubs` array offline — and `StudyMenu` renders no dropdown when `subs` is
  empty, so Study behaves as a plain link. If you add another Study child, filter it the same way.
- **The mobile drawer got the matching parent + indented children block**, mirroring Analytics and
  Settings, so the two layouts don't drift.

Migration 118 was applied and archived this session; nothing is pending.

## Settings rebuilt as one page with a section rail (2026-08-11)

Replaced the two-page, stacked-panel settings with a single `/settings` in the Google-Drive-settings
shape the user asked for: back arrow + title, a left rail of grouped sections, and a FLAT content
pane — headings, generous spacing, hairline dividers, no cards. `components/settings/SettingsShell.tsx`
owns the frame and exports its building blocks (`SettingsPane` / `SettingsSection` / `SettingsRow`);
`SETTINGS_GROUPS` is the single source of truth for the rail.

- **Sections are a QUERY PARAM (`?section=…`), never a route segment.** Hard constraint: the
  Capacitor build is a static export and cannot serve dynamic segments (see the routes note).
  `parseSection` falls back to `profile` on anything unknown, so a stale link can't render an empty
  pane.
- **The old routes still work.** `/settings/language`, `/settings/goals` and `/settings/ladders` are
  now thin redirects into the matching section — the ladders one forwards `?source=&target=` so
  per-language deep links survive. Keep them; the native app ships a cached shell with old URLs in it.
- **Daily goals and Learning ladders render IN the pane** (`components/settings/GoalsSettings.tsx`,
  `LaddersSettings.tsx`, moved out of their page files). They keep their own data loading, mode
  toggles and Suspense; what was stripped is only page chrome (outer padding, back link, `<h1>` →
  `<h2>`). The page renders one or the other INSTEAD of `SettingsScreen`, so viewing goals doesn't
  load the whole settings profile state.
- **`SettingsScreen` takes `section`, not `variant`**, and renders exactly one section. The Save
  button appears only on the four sections whose controls feed `handleSave`'s single profile write
  (profile / time / study / colors) — everywhere else saves itself, and a Save button there would be
  a lie.
- **Offline hiding moved into the rail**: `SectionDef.online` marks the sections needing a
  connection, and `SettingsShell` filters them, so a hidden section is unreachable rather than
  reachable-but-empty.
- **The product tour was made resolution-agnostic.** Its anchors now sit on rail items, which exist
  TWICE (desktop list + mobile chip strip, one always `display:none`) — and a hidden element measures
  0×0, which would have parked the spotlight in the corner. `visibleAnchor()` in `components/Tour.tsx`
  picks the first anchor with a real box. Incidentally this FIXED two long-broken steps: `settings-ladder`
  and `settings-sync` were anchored on `/settings/language` while the tour navigated to `/settings`,
  so they never resolved.
- `.no-scrollbar` was added to `globals.css` for the mobile chip strip (the global 6px bar rendered
  as a stray pill under it).
- **Settings is FULL-BLEED** (2026-08-11, follow-up): the rail is pinned to the left edge of the
  viewport — left of the Lexify logo — and the pane takes all remaining width, because a centred
  column put the rail mid-screen and squeezed the wide editors (the combined goal calendar renders
  three months side by side). `<main>`'s `max-w-5xl` is applied by **`components/MainContainer.tsx`**,
  which drops it for the paths in `FULL_BLEED`. That is a component and NOT the CSS breakout trick
  (`w-screen; margin-left:-50vw`) on purpose: `100vw` includes the scrollbar, so the trick overflows
  ~15px and adds a horizontal scrollbar. To make another route full-bleed, add its prefix there.
- **Use AMERICAN spellings in UI copy** — "Language colors", not "colours". The app was consistently
  American before; a redesign pass introduced British ones and the user corrected it.
- **The nav's Settings dropdown is GONE** (2026-08-11): `SettingsMenu`/`SETTINGS_SUBS` were deleted
  and Settings is a plain link again. Once inside, the rail navigates everything, so a dropdown was a
  second, partial copy of it that could drift. Do not re-add one. `StudyMenu` (Practice) and
  `AnalyticsMenu` remain — those genuinely point at separate pages.

## Pathway/rung `distractorSource: 'deck'` was ignored once AI distractors existed (2026-08-11)

**Bug (user report)**: a state configured "Other cards in the deck" still showed AI distractors. Two
gaps, both silent: `LadderStudyCard` never passed `rung.distractorSource` to `MultipleChoiceMode`,
and `buildOptions` had no such parameter — it ALWAYS led with `card.choices[side]` (the cached AI
pool) and only used deck siblings to top up a short pool. Distractor GENERATION is independent of
this setting (the background prefetch caches AI options for every upcoming recognition card), so the
setting appeared to work until the AI pass finished and then silently reverted.

`buildOptions(card, side, deckCards, excludeTexts, source)` now takes the source: `'deck'` leads with
deck siblings and borrows cached AI options ONLY when the deck can't fill the option set (fewer than
three other cards) — an unanswerable two-option question is worse than a distractor from the wrong
pool. `'smart'` (the default) is unchanged, so Due Now and every existing caller behave exactly as
before. **The top-up keeps every lead item and takes only what's missing** — merging both pools and
shuffling the result could drop a real deck sibling in favour of a generated distractor on a 'deck'
rung, which is the exact thing the setting exists to prevent (a flaky test caught this). Generation is deliberately left running: the user said "they can still generate, but should
not be used", and other rungs / Due Now may want them. 4 tests in
`lib/__tests__/buildOptionsSource.test.ts`.

## Widths: the top bar is full-bleed, PAGES ARE NOT (2026-08-12, RE-settled)

**This went back and forth — read the whole note before changing any width.** The bar was widened,
then pages were widened to match, then a shared 80px gutter was applied to both; the user tried all
of it and reverted everything except the bar: *"I hate the resizing in everything… I love the new bar
after we enlarged it and made it end-to-end the first time, but I want everything else to be like it
was."* The settled state:

- **Navbar: CONTENTS end-to-end too — `w-full px-5 md:px-8 h-16 flex items-center`.** A 2026-08-11
  screenshot comment ("line up a bit more cleanly") was over-read as "align the bar contents to the
  page column" (`max-w-5xl mx-auto px-4`); the user rejected that the next day — *"I liked it when it
  went end-to-end… it is the right size but does not go end-to-end, fix this."* The logo hugs the
  left window edge and the avatar the right one, ON PURPOSE, and they will NOT line up with page
  content below. Do not re-align the bar contents to the page column.
- **Pages**: `max-w-5xl mx-auto px-4 py-8` — a centred 1024px column, as before. `MainContainer`
  applies it to every route EXCEPT `/settings`, which stays full-bleed because its section rail needs
  the width (the user asked for that separately and kept it).
- **Per-page caps restored**: analytics `max-w-4xl`, agents `2xl`/`3xl` with their own `p-6`, create
  and the deck edit/add pages `3xl`, practice/onboarding `2xl`.
- **Library pair tiles restored**: `grid-cols-2 sm:grid-cols-3`, `py-6`, `text-2xl` flag.

The BAR's background is wider than the content on purpose; its CONTENTS are not — the user marked
the mismatch on a screenshot ("it needs to line up a bit more cleanly") and the fix was to pull the
bar's contents onto the page column, NOT to widen pages again.

## Top bar: full-bleed and larger (2026-08-11)

The navbar was `max-w-5xl mx-auto px-4 h-14`; it is now `w-full px-5 md:px-8 h-16` — edge to edge and
64px tall, with proportionally larger elements (logo mark 26→30, nav links `text-sm`/`px-3 py-1.5` →
`text-[15px]`/`px-4 py-2`, avatar 32→36, hamburger 22→26). **No element was added or removed** — the
ask was purely size and width.

- **`LexifyLogo`'s wordmark now scales WITH `markSize`** (`markSize × 17/26`) instead of being pinned
  at 17px, so the lockup keeps its proportions at every size. It was a latent bug: growing the mark
  used to leave the wordmark behind.
- **Two things must stay in sync with the bar height**: the mobile drawer's top offset
  (`mt-[calc(env(safe-area-inset-top)+4rem)]` — was 3.5rem for `h-14`) and the settings rail's
  `md:top-20` sticky offset.
- **Known consequence**: the Due Now session width was deliberately matched to the OLD navbar
  container so card edges lined up with the logo (2026-07-27 note). The navbar is full-bleed now and
  `<main>` is still `max-w-5xl`, so that alignment no longer holds. Left as-is — the user asked for
  the bar specifically — but if the sessions should follow, they need the same treatment via
  `MainContainer`'s `FULL_BLEED` list.

## Slash/comma/semicolon alternatives are decided by SIDE, not a setting (2026-08-11)

The per-deck `slashAlternativesMode` toggle ('accept_any' | 'require_all') is GONE — domain field,
default, deck-gear checkbox, all deleted (stored `grading_settings` JSONB rows keeping the old key
are harmless). The rule is now fixed, per the user:

- **NATIVE side** (typing the gloss): "to visit/tour" accepts either alternative — split on
  `/ , ;` — AND the whole string. **The whole string was never a candidate before**, which was the
  dictation bug the user screenshotted: typing "to visit/tour" VERBATIM graded incorrect, because
  splitting produced only the parts. `alternativeCandidates(expected, isNativeAnswer)` in
  `engine/grading.ts` is the one place this logic lives; typing everything must never grade worse
  than typing part of it.
- **TARGET side** (typing the word being learned): no splitting — the stored text must be produced
  in full, punctuation and all.

The side comes from `GradingSettings.isNativeAnswer`, which `TypingMode` already set
(`promptSide === 'front'`); the dictation rung (`LadderStudyCard.check`) now sets it too
(`isNativeAnswer: native`, and `false` for its transcription-echo check against `card.front`).
Callers that grade TARGET text with no flag (SynonymDueNowMode, practice cloze) get the correct
require-all behavior by default. Quoted-literal backs still just strip their quotes.
Tests: the "decided by SIDE" describe block in `engine/__tests__/grading.test.ts`.

**Trailing periods are never required (same day, user-reported):** typing "단어가 섞여요." against a
card storing "단어가 섞여요" graded incorrect. `stripTrailingPeriod` (engine/grading.ts) removes ONE
sentence-final `.` or `。` from BOTH sides at the `gradeTyping` entry (after grammatical tags, after
quote-stripping on the expected side), and `sameWording` applies it too so the "Card says:" note
doesn't nag about a period the grader just ignored. Deliberately narrow: ellipses are content and
stay; `!`/`?` are NOT stripped (they can carry meaning). Override-as-incorrect remains the per-card
escape hatch for anyone who wants the period enforced.

## Ladder: no graduation flash, no pause interstitials (2026-08-11)

Two user-reported behaviors in `components/ladder/LadderStudy.tsx`:

1. **The graduation flash.** When a card graduated, both outcome handlers ran
   `setStates(graduated)` … `await graduate(…)` (TWO card_states upserts) … `setQueue/setCurrentId`.
   The state update remounted `LadderStudyCard` (its key includes the climb position) while the
   awaits ran, so the just-graduated card flashed BLANK for two round trips before the next card
   appeared. Fix: `graduate()` now runs in the BACKGROUND (`gradP`, tracked on the undo entry), and
   states/queue/currentId/graduated are applied in ONE synchronous batch — React renders the next
   card directly. **Undo must `await gradP` before deleting card_states** — deleting first would let
   the still-landing upserts resurrect the graduation as ghost rows. Keep that ordering.
2. **Pause interstitials are GONE** ("Round complete", "Answer saved" + Continue). The session now
   runs until the group graduates — the whole deck, or the deck-settings batch. The 'lastcard' pause
   existed because `pickNextCard` falls back to re-showing the only remaining card immediately; that
   immediate re-show is now accepted behavior (continuous flow was the explicit ask). The main view's
   `UndoFab` still provides undo; `prevPaused` left the undo entries.

## Library gear menu + export (2026-08-11, no migration)

"+ New folder" at the language-pair level became a ⚙ gear, and the same gear now sits at all three
library levels with the same shape. **Read `features/Library Export.md` before changing it.** The
points that bite:

- **`components/library/LibraryGearMenu.tsx` is shared** by the pair / folder / deck headers; each
  passes its own `items` and gets Label + Export appended. The deck's old gear opened the study-
  settings modal directly — that modal is now just one of its items.
- **Both shared actions are SCOPED.** Export from a deck exports that deck; labeling from a folder
  only touches that folder's decks and skips cards that already have `pos`.
- **`lib/docxWrite.ts` writes a real .docx with NO dependency** (ZIP via `CompressionStream`
  ('deflate-raw') + a hand-rolled CRC32), mirroring `lib/docx.ts` which reads one.
- **PDF is a print window, not a generated file** — a hand-built PDF can only use base-14 Latin-1
  fonts, so Korean/Greek/Cyrillic/Chinese (i.e. most of this library) would render as garbage.
- **The export is written to re-import**: bold names with descending sizes are `parseDeckPlan`'s
  heading signal, cards are `front = back`. Card counts go on their OWN line — appending them to the
  deck name produced a re-imported deck called "School  [12 cards]" (caught by the round-trip test).

## Forward cloze reviews (2026-09-07; launch mode moved to settings 2026-09-09)

Due Now forward reviews can show a generated cloze sentence as the prompt — enabled in
**Settings → Study → Due Now** (`profiles.forward_cloze`, migration `124_due_review_modes.sql`,
which also adds `profiles.reverse_matching` for the express-matching launch). The
dashboard due-picker rows navigate STRAIGHT into the configured mode (📝/⚡ tag on the row; the
2026-09-07 per-row two-button chooser is gone), still carried as `?cloze=1` on the session URL —
the session pages only read that param. Grading untouched — the sentence is context only, and
`lib/reviewCloze.ts` rejects any sentence that doesn't use the word exactly as stored. Details at
the top of `features/Due Now.md`. Touches all three session pages (prefetch effect + `cloze` prop
on the two graduated render sites each). Both new columns load through targeted guarded selects
(settings page + dashboard) — the landmine rule. (History: the ORIGINAL 124_forward_cloze.sql was
deleted unapplied on 2026-09-07; today's 124 recreates the column with IF NOT EXISTS, so either
history is safe.)

Cloze is ALSO a per-rung option in learning ladders/pathways (2026-09-07, no migration):
`Rung.cloze` / `PathwayState.cloze` (optional booleans, old JSONB loads fine), a "Cloze" checkbox
in both editors shown for ANY rung where the learner produces the TARGET word — typing,
self-graded, and dictation (2026-09-10); the one gate is `clozeCapable` in `lib/ladder.ts`
(produce-native cloze would print the answer's gloss in the blank; switching type/direction away
clears the flag). Dictation renders the ClozePrompt under the audio panel and accepts the
sentence's inflected form + cloze article leniency.
`LadderStudy` resolves sentences via the same `resolveReviewCloze` (prefetches the current + next
few queued cards sitting at a cloze rung) and `LadderStudyCard` forwards the `cloze` prop into
TypingMode/FlashcardMode — same grading, storage, and tap-a-word behavior as Due Now.

## Journal — free-writing entries, v1 data-only (2026-09-21, migration 125)

`/study/journal` (Study nav sub-item, expected to move later): an entries LIST (the menu) plus a
FULL-SCREEN editor overlay (fixed inset-0, safe-area aware) for writing/editing; language chips
from the user's pairs (learned first), explicit Save, dirty-check on Back. REVISION HISTORY
(migration `126_journal_revisions.sql`, applied + archived): every save of an existing entry appends the prior text to
`journal_entries.revisions` (`[{content, editedAt}]`, oldest first) — snapshots stored, diffs
DERIVED at render by `lib/textDiff.ts` (word-level LCS, null above a size cap → show the version
instead). A second, shorter NOTES field per entry (new words / grammar spotted while writing —
`journal_entries.notes`, also migration 126) saves with the entry but keeps no revision trail;
functionality on top of it is planned. Table from migration 125 (applied + archived); repo `lib/data/journal.ts`; online-only
like practice. Schedule-neutral — touches no reviews or goals.
Prompts + AI feedback are PLANNED, not built: the `prompt` column and `JournalEntry.prompt` field
are reserved for them (null = free write) so shipping them needs no migration.

## Word Bank practice mode (2026-10-19, no migration)

Third Exercise pill on `/practice`: the chosen words become a BANK of chips (each the inflected
form its sentence uses, shuffled); each generated sentence shows ONE blank with deliberately NO
gloss and NO translation — the learner tap-places the right chip from context (translation reveals
after solving). Styles: 'sentences' (independent) / 'story' (`narrative: true` on the practice
generate route — the sentences read in order as one continuous narrative; >12 targets chunk into
sequential mini-stories). Generation bypasses the practice sentence bank on purpose (one FRESH
sentence per word; stories must be written in one piece) — `lib/wordBank.ts`; player
`components/practice/WordBankPlayer.tsx`; attempts log as exercise 'bank' (column is free text).
The WHOLE board shows at once (all sentences, all blanks, filled in any order — 2026-10-19);
chips place by tap (into the selected/first open blank) or HTML5 drag onto any blank (touch
stays tap-only). Wrong picks flash chip + blank and return; schedule-neutral like all practice.

## Story review — due reverse words woven into stories (2026-10-04, no migration)

`/study/story?passage=target|native&source=&target=` (launched from the Today page's reverse row;
📖 Story pill + passage sub-toggle, remembered in `lexify-today-modes`): the due reverse pool is
batched (deck-mates adjacent, `STORY_BATCH_SIZE=40`) and each batch becomes ONE Sonnet-written
story (route `app/api/story/generate`, model `claude-sonnet-5` — deliberately the powerful tier,
user decision) with targets HIGHLIGHTED. TWO-PHASE generation (2026-10-04, speed fix): the Sonnet
call writes prose + usages ONLY (max_tokens 4000); tap-a-word glosses come from a separate
`phase: 'gloss'` Haiku call fired in parallel after the story renders ("translating…" until it
lands) — folding tokens into the Sonnet call made the output ~5x longer and was why stories took
forever; do not fold them back. The first TWO batches generate in parallel on load. Credit contract = express matching, verbatim: untapped
located targets earn a reverse Good via `creditExpressMatch` behind the per-story Finish button;
TAPPING a target reveals its meaning and writes NOTHING (stays due); unwoven/unlocatable targets
stay due; relearning rows never enter. Pool = `buildStoryPool` in `lib/storyReview.ts` (express
pool minus FUNCTION WORDS — prepositions/pronouns/determiners/etc., untestable by reading). Spans
located client-side (`locateTargets`: model-reported surface else bare front, case-insensitive,
WHOLE-WORD growth, positions claimed once). 'target' passages carry per-word token glosses
(tap-a-word, like practice); 'native' passages are the learner's language with only targets in
the learned one. Wire types + `parseStory` live in lib/storyReview.ts (routes import from lib —
Capacitor trap). Stories generate progressively (next batch prefetches while reading).

## Today page — per-launch mode picking (2026-10-04, no migration)

`/study/today` (Study nav sub-item, v1 under critique): a day-progress bar (done = today's
`review_events` mode 'due', turnover-aware) plus ONE ROW PER POOL — typed / self-graded forward /
reverse recall / new words — each with a mode picker (seeded from Settings → Due Now, last pick
remembered in localStorage `lexify-today-modes`), a language scope, and Start buttons that launch
the EXISTING sessions (`?cloze=1`, `routes.express`, ladder pages). Pool counts come from
`deckDuePools` in `lib/todayPools.ts` — EXTRACTED from the dashboard's stats block, which now
calls it too, so the two pages share one due-presentation definition (typed vs self-graded vs
reverse; the smart-lane threshold split). Matching eligibility + the dashed "Normal review only"
bucket use `buildExpressPool`; story eligibility from `buildStoryPool`.

## Ladder drill mode — schedule-neutral re-runs (2026-09-21, no migration)

`category=drill` on the ladder pages re-runs the ladder/pathway over ANY cards — graduated
included. Contract: NOTHING is written — no `ladder_climb` rows (state is in-memory per session),
no `ladder_events`, no `card_states` graduation, no goal credit; undo is local-only (in drill it
must NEVER delete card_states — that would destroy a real graduated schedule). Entry points: the
deck page's "Drill" link (whole deck) and CardBulkPanel's "Drill" (selection → ids in
sessionStorage `DRILL_CARDS_KEY` from `lib/ladderSession.ts`, URL carries `sel=1`; mixed-pair
selections drill only the first card's pair). All gated on the `drill` flag inside
`components/ladder/LadderStudy.tsx`; the engines are untouched.

## Settings auto-save — the Save button is gone (2026-08-27)

The four profile-backed sections (Profile / Time zone / Study defaults / Colors) **auto-save**: any
edit debounces 800ms into the one omnibus profile write (`persistProfile`), with a status line
("Saving… / Saved ✓ / Couldn't save + Try again") where the button used to be. Rules that keep it
correct: the first effect run after load is the HYDRATION commit and must not save
(`hydratedRef`); the debounce timer is deliberately NOT cleared on unmount, so navigating away
mid-debounce still flushes the write — do not add a cleanup that clears it. Deliberately still
explicit-Save: the ladder/pathway editors and the goal-schedule editor (multi-field editors where a
half-finished config going live mid-edit is dangerous — the edit-mid-climb landmine), and the deck
settings modal. Everything else on the settings page already saved itself.

## Client code must NEVER import from `app/api/**` (2026-08-27)

`npm run build:cap` STASHES the whole `app/api` directory before the static export, so any
client-reachable import from it — **including type-only imports** — fails the Capacitor build while
`npm run build` stays green. This broke `build:cap` with four such imports (`GENERATE_CAP` in the two
practice libs, `AgentSides` in `lib/agents/cardEditor.ts`, `LabelResult` in `lib/labelCards.ts`,
`VerifyResult`/`VerifyIssue` in `lib/onboardVerify.ts`). All were moved: shared constants/types live
in the LIB module and the route imports them from there (routes may import lib freely — they're the
side that gets stashed). `GENERATE_CAP` now lives in `lib/practiceSchema.ts`. When adding a route
whose response shape the client needs, define the type in the client lib that calls the route.
**`npm run build` passing does not prove `build:cap` passes** — run both when touching imports near
`app/api`.

## Verifying changes

```
cd "/Users/alexanderpapazov/Code/alex_creates/lexify"
npm run build
npm test
```

Both should pass before committing. `npm test` runs the `engine/__tests__/`
suite (pipeline, scheduler, grading, productionMode) — these are pure-logic
tests with no Supabase dependency.
