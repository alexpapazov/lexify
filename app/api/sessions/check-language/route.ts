/**
 * POST /api/sessions/check-language — sanity-check an external session's card languages.
 *
 * After the paste is matched (user request 2026-12-21), every card-to-be is checked: the
 * front should be the learned language, the back its translation in the basis language.
 * Haiku flags only CLEARLY wrong rows (swapped sides, a front in the wrong language, a back
 * that is not a translation) with a short reason; the rate screen shows the flag and the
 * learner makes the final call — nothing is blocked or changed automatically.
 *
 * Fails soft (`{ ok:false, reason }` with 200): no flags is always a safe answer.
 */

import { NextRequest, NextResponse } from 'next/server'
import { langName } from '@/lib/languages'

export const runtime = 'nodejs'

const MODEL = 'claude-haiku-4-5-20251001'
const MAX_ITEMS = 200

interface RequestBody {
  items:          { front: string; back: string }[]
  sourceLanguage: string
  targetLanguage: string
}

function extractJson(text: string): unknown {
  const match = /\{[\s\S]*\}/.exec(text)
  if (!match) return null
  try { return JSON.parse(match[0]) } catch { return null }
}

function responseText(data: unknown): string {
  const content = (data as { content?: Array<{ type?: string; text?: string }> } | null)?.content
  return content?.find(b => b?.type === 'text')?.text ?? ''
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) return NextResponse.json({ ok: false, reason: 'no-api-key' })

  let body: RequestBody
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, reason: 'bad-request' }, { status: 400 })
  }
  if (!body.sourceLanguage || !body.targetLanguage || !Array.isArray(body.items)
      || body.items.length === 0 || body.items.length > MAX_ITEMS
      || body.items.some(it => typeof it?.front !== 'string' || typeof it?.back !== 'string')) {
    return NextResponse.json({ ok: false, reason: 'bad-request' }, { status: 400 })
  }

  const srcLang = langName(body.sourceLanguage)
  const tgtLang = langName(body.targetLanguage)
  const prompt = `These are flashcards for learning ${srcLang}. On each card the FRONT must be a ${srcLang} word or phrase and the BACK its ${tgtLang} translation.

Flag ONLY cards that are clearly wrong:
- the front is not ${srcLang} (e.g. it is ${tgtLang} or another language)
- the back is not ${tgtLang}
- the sides are swapped
- the back is plainly not a translation of the front

Do NOT flag loanwords, cognates, proper nouns, brand names, or translations that are merely loose or informal — when in doubt, do not flag. Grammatical tags like (f), (m), (pl) and parenthetical notes are fine on either side.

${body.items.map((it, i) => `${i}. front: ${it.front} | back: ${it.back}`).join('\n')}

Respond with ONLY a JSON object, no other text, in exactly this shape (an empty list if nothing is wrong):
{ "flags": [ { "index": 0, "reason": "one short sentence" } ] }`

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: MODEL, max_tokens: 3000,
        messages: [{ role: 'user', content: prompt }],
      }),
    })
    if (!res.ok) {
      console.error('[check-language] upstream error', res.status, (await res.text()).slice(0, 300))
      return NextResponse.json({ ok: false, reason: `api-error-${res.status}` })
    }
    const data = await res.json()
    const parsed = extractJson(responseText(data)) as { flags?: unknown } | null
    const flags = (Array.isArray(parsed?.flags) ? parsed!.flags : [])
      .filter((f): f is { index: number; reason: string } =>
        typeof (f as { index?: unknown })?.index === 'number'
        && (f as { index: number }).index >= 0 && (f as { index: number }).index < body.items.length
        && typeof (f as { reason?: unknown })?.reason === 'string')
      .map(f => ({ index: f.index, reason: f.reason.slice(0, 200) }))
    return NextResponse.json({ ok: true, flags })
  } catch {
    return NextResponse.json({ ok: false, reason: 'exception' })
  }
}
