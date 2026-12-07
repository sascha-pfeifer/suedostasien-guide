import Image from 'next/image'
import { urlForImage } from '@/sanity/image'

type FigureValue = {
  asset?: unknown
  alt?: string
  caption?: string
  credit?: { source?: string; author?: string; url?: string }
}

const sourceLabel: Record<string, string> = { pixabay: 'Pixabay', pexels: 'Pexels', unsplash: 'Unsplash' }

type FigureProps = {
  value: FigureValue | undefined
  priority?: boolean
  sizes?: string
  className?: string
  imageClassName?: string
  captionClassName?: string
}

export function Figure({
  value,
  priority = false,
  sizes = '(min-width: 768px) 720px, 100vw',
  className = 'my-8',
  imageClassName = 'h-auto w-full rounded-xl',
  captionClassName = 'mt-2 text-sm text-stone-500',
}: FigureProps) {
  if (!value?.asset) return null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const src = urlForImage(value as any).width(1600).url()
  const credit = value.credit
  const creditText =
    credit && credit.source && credit.source !== 'eigen'
      ? `Foto: ${credit.author ? `${credit.author} / ` : ''}${sourceLabel[credit.source] ?? credit.source}`
      : null
  return (
    <figure className={className}>
      <Image
        src={src}
        alt={value.alt ?? ''}
        width={1600}
        height={900}
        sizes={sizes}
        className={imageClassName}
        preload={priority}
        loading={priority ? 'eager' : undefined}
      />
      {(value.caption || creditText) && (
        <figcaption className={captionClassName}>
          {value.caption}
          {value.caption && creditText ? ' · ' : ''}
          {creditText &&
            (credit?.url ? (
              <a href={credit.url} rel="noopener noreferrer nofollow" target="_blank">
                {creditText}
              </a>
            ) : (
              creditText
            ))}
        </figcaption>
      )}
    </figure>
  )
}
