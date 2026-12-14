import airisMainDashboardLogo from '../assets/Airis main dashboard logo.svg'

interface AirisLogoProps {
  size?: 'sm' | 'md'
  onClick?: () => void
}

export function AirisLogo({ size = 'md', onClick }: AirisLogoProps) {
  const heightClass =
    size === 'sm' ? 'h-[22px] sm:h-[26px]' : 'h-[22px] sm:h-7 lg:h-[30px]'

  const logoElement = (
    <img
      src={airisMainDashboardLogo}
      alt={onClick ? '' : 'Airis Air Quality'}
      aria-hidden={onClick ? true : undefined}
      className={`${heightClass} block w-auto shrink-0 select-none object-contain`}
      draggable={false}
    />
  )

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="Kembali ke beranda dan lokasi awal Airis"
        className="inline-flex h-10 shrink-0 cursor-pointer items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F766E]"
      >
        {logoElement}
      </button>
    )
  }

  return (
    <div className="inline-flex h-10 shrink-0 items-center">{logoElement}</div>
  )
}
