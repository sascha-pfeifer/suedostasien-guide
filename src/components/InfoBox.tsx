import { PortableTextBody } from './PortableTextBody'
import type { Body } from '@/lib/types'

const tones = {
  info: { cls: 'border-sky-200 bg-sky-50', label: 'Info' },
  tip: { cls: 'border-emerald-200 bg-emerald-50', label: 'Tipp' },
  warning: { cls: 'border-amber-300 bg-amber-50', label: 'Achtung' },
} as const

export function InfoBox({ value }: { value: { tone?: keyof typeof tones; title?: string; body?: Body } }) {
  const tone = tones[value.tone ?? 'info'] ?? tones.info
  return (
    <aside className={`my-8 rounded-xl border p-5 ${tone.cls}`}>
      <p className="!mt-0 font-semibold">{value.title || tone.label}</p>
      <div className="[&>*:last-child]:mb-0">
        <PortableTextBody value={value.body} />
      </div>
    </aside>
  )
}
