import { atom, read, update } from 'claude-code'
import type { EngineInterface, ModelUsage, Register } from 'claude-code'

import type { Tokens } from '../types'

const empty: Tokens = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, requests: 0 }

const sessionTotals = atom({ plugin: 'token-sayaci', key: 'session' } as const, empty)
const turnTotals = atom({ plugin: 'token-sayaci', key: 'turn' } as const, empty)
const isRunning = atom({ plugin: 'token-sayaci', key: 'isRunning' } as const, false)
const isHidden = atom({ plugin: 'token-sayaci', key: 'isHidden' } as const, false)

const add = (t: Tokens, u: ModelUsage): Tokens => ({
  input: t.input + u.input_tokens,
  output: t.output + u.output_tokens,
  cacheRead: t.cacheRead + u.cache_read_input_tokens,
  cacheWrite: t.cacheWrite + u.cache_creation_input_tokens,
  requests: t.requests + 1,
})

const total = (t: Tokens) => t.input + t.output + t.cacheRead + t.cacheWrite

const fmt = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M` : n >= 10_000 ? `${(n / 1000).toFixed(1)}k` : n.toLocaleString('tr-TR')

const statusLine = async ($: EngineInterface) => {
  const s = await read($, sessionTotals)
  $.ui.status(`Token: ${fmt(total(s))} (↑${fmt(s.input + s.cacheRead + s.cacheWrite)} ↓${fmt(s.output)})`)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const r = await next(e)
    $.command.register({ name: 'token', description: 'Token sayacını göster/gizle veya sıfırla (/token sifirla)' })
    await statusLine($)
    return r
  })

  on('command.run', { command: 'token' }, async ($, e, next) => {
    if (e.args.trim().toLowerCase().startsWith('sif')) {
      await update($, sessionTotals, () => empty)
      await update($, turnTotals, () => empty)
      await statusLine($)
      return { text: 'Token sayacı sıfırlandı.' }
    }
    const hidden = await update($, isHidden, h => !h)
    return { text: hidden ? 'Token şeridi gizlendi (/token ile geri açın).' : 'Token şeridi açıldı.' }
  })

  on('turn.start', async ($, e, next) => {
    if (!e.agentId) {
      await update($, turnTotals, () => empty)
      await update($, isRunning, () => true)
    }
    return next(e)
  })

  // Her model isteği bittiğinde (alt ajanlar dahil) sayaçları anında güncelle
  on('turn.step', async function* ($, e, next) {
    const r = yield* next(e)
    if (r.usage) {
      const u = r.usage
      await update($, sessionTotals, t => add(t, u))
      await update($, turnTotals, t => add(t, u))
      await statusLine($)
    }
    return r
  })

  on('turn.complete', async ($, e, next) => {
    if (!e.agentId) await update($, isRunning, () => false)
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || (await read($, isHidden))) return next(e)

    const s = await read($, sessionTotals)
    const t = await read($, turnTotals)
    const running = await read($, isRunning)
    const usage = await $.session.usage()
    const { Box, Text } = $.ui.resolve(e)

    const ctx = usage.context.percent !== undefined
      ? ` · Bağlam: %${usage.context.percent} (${fmt(usage.context.tokens ?? 0)}/${fmt(usage.context.window)})`
      : ''
    const labels: Record<string, string> = { five_hour: '5 saatlik', seven_day: 'Haftalık', spend_limit: 'Harcama limiti' }
    const resetText = (iso?: string) => {
      if (!iso) return ''
      // Türkiye saati: UTC+3, yaz saati uygulaması yok
      const d = new Date(Date.parse(iso) + 3 * 60 * 60 * 1000)
      const gun = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'][d.getUTCDay()]
      return ` · yenilenme ${gun} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} (TR)`
    }
    const limits = [...usage.rateLimits]
      .sort((a, b) => (a.kind === 'seven_day' ? -1 : b.kind === 'seven_day' ? 1 : 0))
      .map(l => {
        const left = Math.max(0, Math.round((100 - l.percentUsed) * 10) / 10)
        return `${labels[l.kind] ?? l.kind}: %${l.percentUsed} kullanıldı, %${left} kaldı${resetText(l.resetsAt)}`
      })
    const cost = usage.cost ? ` · ~$${usage.cost.usd.toFixed(2)} (tahmini)` : ''

    return (
      <Box flexDirection="column">
        <Text dimColor>
          {running ? '● ' : ''}Bu tur: {fmt(total(t))} token · {t.requests} istek
        </Text>
        <Text dimColor>
          Oturum: Girdi {fmt(s.input)} · Çıktı {fmt(s.output)} · Önbellek okuma {fmt(s.cacheRead)} · Önbellek yazma {fmt(s.cacheWrite)} · Toplam {fmt(total(s))}{ctx}{cost}
        </Text>
        {limits.length > 0
          ? <Text dimColor>Hak: {limits.join('  |  ')}</Text>
          : <Text dimColor>Hak: henüz okunmadı (ilk yanıttan sonra görünür; abonelik dışı kullanımda yoktur)</Text>}
      </Box>
    )
  })
}
