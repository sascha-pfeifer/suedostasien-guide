'use client'
import { useEffect, useRef, type ReactNode } from 'react'
import { motion, useScroll, useSpring } from 'framer-motion'

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 })
  return <motion.div style={{ scaleX }} className="fixed top-0 right-0 left-0 z-50 h-1 origin-left bg-gradient-to-r from-[#133A2A] via-[#D97706] to-[#F59E0B]" />
}

/**
 * Sanftes Einblenden beim Scrollen (IntersectionObserver + CSS in globals.css).
 *
 * Inhalte werden sichtbar ausgeliefert und erst im Browser versteckt – und nur,
 * wenn sie beim Laden noch unterhalb des Bildschirms liegen. Ohne JavaScript,
 * ohne IntersectionObserver oder bei „Bewegung reduzieren“ bleibt alles sichtbar.
 */
export function ScrollReveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (el.getBoundingClientRect().top < window.innerHeight) return

    el.dataset.reveal = 'hidden'
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        el.dataset.reveal = 'visible'
        observer.disconnect()
      },
      // Der große obere Rand zählt alles oberhalb des Bildschirms als sichtbar:
      // Auch bei Sprungmarken oder sehr schnellem Scrollen bleibt nichts versteckt.
      { rootMargin: '1000000px 0px -40px 0px', threshold: 0 },
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      delete el.dataset.reveal
    }
  }, [])

  return (
    <div ref={ref} className={className} style={delay ? { transitionDelay: `${delay}s` } : undefined}>
      {children}
    </div>
  )
}
