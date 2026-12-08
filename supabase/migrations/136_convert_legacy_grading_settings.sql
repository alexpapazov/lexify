-- 136: Convert legacy-shaped decks.grading_settings to the current GradingSettings shape.
--
-- Decks created before the GradingSettings redesign still store the legacy shape:
--   {allowOneTypo, articleOptional, caseInsensitive, accentInsensitive,
--    ignoreParentheticals, acceptSlashAlternatives}
-- The current reader (lib/data/decks.ts rowToDeck) casts the JSON blindly, so every
-- current-shape toggle reads as undefined on these rows — meaning, at review time:
--   gradingMode    → defaults to 'flexible' (gradeTyping's ?? fallback)
--   ignoreAccents  → false  (an accent-insensitive deck silently started ENFORCING accents)
--   ignoreMinorTypos / ignoreDefiniteArticles → false
--   requireParentheticalContent → false
-- (Found 2026-12-07 while investigating the Korean strictness report. Live census:
-- 636 pure-legacy rows, 38 legacy+autoPlayAudio, 3 hybrids where a partial patch wrote
-- gradingMode/some current keys onto a legacy row, 21 already current-shape.)
--
-- Mapping — prefer an already-written current key, fall back to its legacy twin,
-- then to the legacy default (preserves both deck intent and later partial edits):
--   gradingMode                 ← existing, else 'flexible' (what legacy rows resolve to today)
--   ignoreAccents               ← existing, else accentInsensitive, else false
--   ignoreCapitalization        ← existing, else caseInsensitive,   else true
--   ignoreMinorTypos            ← existing, else allowOneTypo,      else false
--   ignoreDefiniteArticles      ← existing, else articleOptional,   else false
--   requireParentheticalContent ← existing, else NOT ignoreParentheticals, else false
--   commaAlternativesMode       ← existing, else 'split_into_cards'
--   autoPlayAudio               ← existing, else true
--   acceptSlashAlternatives / slashAlternativesMode — dropped: the current grader always
--     accepts slash alternatives on the native side (alternativeCandidates).
--
-- Touches only rows carrying at least one legacy key, so current-shape rows and
-- re-runs are no-ops. NULL grading_settings stays NULL (reader falls back to
-- DEFAULT_GRADING_SETTINGS).

update decks
set grading_settings = jsonb_build_object(
  'gradingMode', coalesce(grading_settings->>'gradingMode', 'flexible'),
  'ignoreAccents', coalesce(
    (grading_settings->>'ignoreAccents')::boolean,
    (grading_settings->>'accentInsensitive')::boolean, false),
  'ignoreCapitalization', coalesce(
    (grading_settings->>'ignoreCapitalization')::boolean,
    (grading_settings->>'caseInsensitive')::boolean, true),
  'ignoreMinorTypos', coalesce(
    (grading_settings->>'ignoreMinorTypos')::boolean,
    (grading_settings->>'allowOneTypo')::boolean, false),
  'ignoreDefiniteArticles', coalesce(
    (grading_settings->>'ignoreDefiniteArticles')::boolean,
    (grading_settings->>'articleOptional')::boolean, false),
  'requireParentheticalContent', coalesce(
    (grading_settings->>'requireParentheticalContent')::boolean,
    not (grading_settings->>'ignoreParentheticals')::boolean, false),
  'commaAlternativesMode', coalesce(grading_settings->>'commaAlternativesMode', 'split_into_cards'),
  'autoPlayAudio', coalesce((grading_settings->>'autoPlayAudio')::boolean, true)
)
where grading_settings ?| array[
  'accentInsensitive', 'allowOneTypo', 'articleOptional',
  'caseInsensitive', 'ignoreParentheticals', 'acceptSlashAlternatives'
];
