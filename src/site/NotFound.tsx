import Logo from '../site/Logo'

export default function NotFound() {
  return (
    <div className="site min-h-full bg-sand text-coal antialiased flex flex-col">
      <header className="border-b border-coal/10 bg-sand">
        <div className="mx-auto max-w-[1320px] px-5 md:px-10 h-[66px] md:h-[72px] flex items-center justify-between gap-6">
          <a href="/" className="flex items-center gap-3" aria-label="Dasagriva Hindi Institute home">
            <Logo size={36} />
            <span className="flex items-baseline gap-2">
              <span className="font-serif text-[24px] leading-none">Dasagriva</span>
              <span className="hidden sm:inline text-[13px] font-medium tracking-wide text-sindoor">Hindi Institute</span>
            </span>
          </a>
          <a href="/" className="inline-flex h-10 items-center rounded-full bg-coal text-sand px-5 text-[14px] font-medium hover:bg-sindoor hover:text-white transition-colors">
            Home
          </a>
        </div>
      </header>

      <main className="flex-1 grid place-items-center px-5 py-16">
        <div className="max-w-lg text-center">
          <p className="text-[12px] font-semibold uppercase tracking-[.22em] text-sindoor">Error 404</p>
          <h1 className="mt-3 font-serif text-[44px] sm:text-[56px] leading-[1.02] tracking-[-.02em] text-coal">
            Page not found
          </h1>
          <p className="mt-4 text-[16px] leading-relaxed text-coal-soft">
            The page you are looking for does not exist on DASAGRIVA HINDI INSTITUTE. Visit the homepage to view our Hindi tuition courses, DBHPS exam coaching, and contact details in Old Washermanpet, Chennai.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a href="/" className="inline-flex h-12 items-center rounded-full bg-sindoor px-6 text-white text-[15px] font-medium hover:bg-coal transition-colors">
              Back to homepage
            </a>
            <a href="/#learning" className="inline-flex h-12 items-center rounded-full border border-coal/25 px-6 text-coal text-[15px] font-medium hover:border-coal transition-colors">
              Courses offered
            </a>
            <a href="/#contact" className="inline-flex h-12 items-center rounded-full border border-coal/25 px-6 text-coal text-[15px] font-medium hover:border-coal transition-colors">
              Contact us
            </a>
          </div>
        </div>
      </main>
    </div>
  )
}
