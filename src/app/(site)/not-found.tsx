import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-bold">Seite nicht gefunden</h1>
      <p className="mt-4">
        Diese Seite gibt es nicht. Zur <Link href="/" className="text-teal-800 underline">Startseite</Link> oder zum{' '}
        <Link href="/blog/" className="text-teal-800 underline">Blog</Link>.
      </p>
    </div>
  )
}
