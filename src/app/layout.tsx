<header className="bg-gradient-to-b from-[#D4EEE7] to-sable border-b border-line text-ink">
          <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3.5 min-w-0">
              <a
                href="https://toutpres.org/"
                aria-label="Portail Tout près !"
                className={`min-h-11 min-w-11 shrink-0 flex items-center justify-center rounded-control ${focusClass}`}
              >
                <img
                  src="/logo-toutpres.svg"
                  alt="Tout près !"
                  className="w-11 h-11 object-contain"
                />
              </a>

              <div className="min-w-0">
                <a
                  href="https://toutpres.org/"
                  className={`font-display font-extrabold text-ink text-h2 leading-tight hover:text-primary transition rounded-control ${focusClass}`}
                >
                  Tout près !
                </a>
                <p className="text-small text-ink-soft truncate">
                  Toutes les idées de sorties dans la Somme, au même endroit !
                </p>
              </div>
            </div>

            <a
              href="https://toutpres.org/"
              className={`min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-control bg-surface hover:bg-agenda-tint border border-line text-small font-display font-bold text-ink transition shrink-0 ${focusClass}`}
            >
              <ArrowLeft className="w-4 h-4 text-agenda" aria-hidden />
              <span>Portail Tout près !</span>
            </a>
          </div>
        </header>
