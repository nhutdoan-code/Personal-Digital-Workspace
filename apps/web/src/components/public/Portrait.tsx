import { useRef } from 'react'
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import portrait from '@/assets/portrait.webp'
import { cn } from '@/lib/cn'

/**
 * NHUTDOAN's portrait. The photo is a long-exposure shot (motion blur on white), so the entrance
 * animation plays on that idea: three offset "exposures" slide in and merge into the sharp frame.
 * After that the image follows the pointer slightly (tilt) and drifts with scroll (parallax).
 */
export function Portrait({ className, caption, style }: { className?: string; caption?: React.ReactNode; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const rx = useSpring(useTransform(py, [-0.5, 0.5], [5, -5]), { stiffness: 120, damping: 14 })
  const ry = useSpring(useTransform(px, [-0.5, 0.5], [-6, 6]), { stiffness: 120, damping: 14 })
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const drift = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-8, 8])

  const ghosts = reduce ? [] : [{ x: -70, o: 0.35, d: 0 }, { x: 46, o: 0.3, d: 0.08 }, { x: -24, o: 0.45, d: 0.16 }]

  return (
    <div ref={ref} className={cn('portrait relative h-full min-h-[280px] overflow-hidden rounded-[18px] border border-line [perspective:900px]', className)} style={style}
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); px.set((e.clientX - r.left) / r.width - 0.5); py.set((e.clientY - r.top) / r.height - 0.5) }}
      onPointerLeave={() => { px.set(0); py.set(0) }}>
      <motion.div className="absolute inset-[-10px]" style={{ y: drift, rotateX: reduce ? 0 : rx, rotateY: reduce ? 0 : ry }}>
        {ghosts.map((g, i) => (
          <motion.img key={i} src={portrait} alt="" aria-hidden draggable={false}
            className="absolute inset-0 size-full object-cover object-[50%_0%] mix-blend-multiply"
            initial={{ x: g.x, opacity: g.o, filter: 'blur(6px)' }} animate={{ x: 0, opacity: 0, filter: 'blur(0px)' }}
            transition={{ duration: 1.4, delay: 0.25 + g.d, ease: [0.16, 1, 0.3, 1] }} />
        ))}
        <motion.img src={portrait} alt="Nguyễn Nhựt Đoàn" draggable={false}
          className="absolute inset-0 size-full object-cover object-[50%_0%]"
          initial={reduce ? false : { opacity: 0, scale: 1.08, filter: 'blur(10px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} />
      </motion.div>
      {/* light sweep */}
      {!reduce && <motion.div aria-hidden className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent"
        initial={{ x: '-120%' }} animate={{ x: '420%' }} transition={{ duration: 1.6, delay: 1.1, ease: 'easeInOut' }} />}
      {caption && <div className="absolute inset-x-3 bottom-3">{caption}</div>}
    </div>
  )
}
