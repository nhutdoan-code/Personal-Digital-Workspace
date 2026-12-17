import { Languages } from 'lucide-react'
import { useLang } from '@/i18n'
import { cn } from '@/lib/cn'

/** VI/EN switch. The whole router subtree re-renders on change (see App.tsx). */
export function LangToggle({ className }: { className?: string }) {
  const { lang, toggleLang } = useLang()
  return (
    <button
      onClick={toggleLang}
      aria-label={lang === 'vi' ? 'Switch to English' : 'Chuyển sang tiếng Việt'}
      data-tip={lang === 'vi' ? 'English' : 'Tiếng Việt'}
      className={cn('flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-fg-2 transition-colors duration-150 hover:bg-surface-2 hover:text-fg', className)}
    >
      <Languages size={15} />
      <span className="font-mono">{lang === 'vi' ? 'VI' : 'EN'}</span>
    </button>
  )
}
