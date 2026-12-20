import { useEffect, useState } from 'react';
import { CALCULATORS, CATEGORIES, findCalculator, searchCalculators } from './calculators/registry';
import { CATEGORY_CLASS, CategoryIcon, Logo } from './ui/icons';

function readHash(): string {
  return window.location.hash.replace(/^#\/?/, '');
}

export function App() {
  const [route, setRoute] = useState(readHash);
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onHash = () => {
      setRoute(readHash());
      setMenuOpen(false);
      window.scrollTo?.({ top: 0 });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const current = findCalculator(route);
  const matches = searchCalculators(query);

  useEffect(() => {
    document.title = current ? `${current.title} · Stats Toolkit` : 'Stats Toolkit';
  }, [current]);

  return (
    <div className={menuOpen || !current ? 'layout menu-open' : 'layout'}>
      <aside className="sidebar">
        <div className="sidebar-top">
          <a className="brand" href="#/">
            <Logo />
            Stats Toolkit
          </a>
          <button
            type="button"
            className="menu-toggle"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? 'Hide calculators' : 'All calculators'}
          </button>
        </div>
        <input
          className="search"
          type="search"
          placeholder="Search calculators…"
          aria-label="Search calculators"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <nav aria-label="Calculators">
          {CATEGORIES.map((category) => {
            const items = matches.filter((c) => c.category === category);
            if (items.length === 0) return null;
            return (
              <div key={category} className="nav-group">
                <h2>
                  <CategoryIcon category={category} size={13} />
                  {category}
                </h2>
                <ul>
                  {items.map((c) => (
                    <li key={c.id}>
                      <a href={`#/${c.id}`} aria-current={c.id === route ? 'page' : undefined}>
                        {c.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
          {matches.length === 0 && <p className="empty">No calculator matches “{query}”.</p>}
        </nav>
      </aside>
      <main className="content">
        {current ? (
          <article key={current.id} className="calculator">
            <header className="page-head">
              <a className={`chip ${CATEGORY_CLASS[current.category]}`} href="#/">
                <CategoryIcon category={current.category} size={14} />
                {current.category}
              </a>
              <h1>{current.title}</h1>
              <p className="lede">{current.description}</p>
            </header>
            <current.Component />
          </article>
        ) : (
          <Home />
        )}
      </main>
    </div>
  );
}

const FEATURES = [
  ['Live charts', 'Bell curves, histograms and plots that redraw as you type'],
  ['Excel in and out', 'Import data from a spreadsheet and download schedules as .xlsx'],
  ['Matches Excel', 'Same results as PMT, NPV, IRR, T.TEST and friends, with the formula to copy'],
  ['Private', 'All calculations run in your browser; nothing is uploaded'],
] as const;

function Home() {
  return (
    <article className="home">
      <section className="hero">
        <p className="hero-kicker">{CALCULATORS.length} free calculators</p>
        <h1>Statistics, finance & business maths, worked out instantly</h1>
        <p>
          Statistics, probability, hypothesis tests, loans, investments and everyday business
          numbers, with charts you can read and Excel formulas you can check.
        </p>
        <ul className="features">
          {FEATURES.map(([title, text]) => (
            <li key={title}>
              <strong>{title}</strong>
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </section>
      {CATEGORIES.map((category) => (
        <section key={category} className="home-group">
          <h2>
            <CategoryIcon category={category} />
            {category}
          </h2>
          <div className="cards">
            {CALCULATORS.filter((c) => c.category === category).map((c) => (
              <a key={c.id} className={`card ${CATEGORY_CLASS[category]}`} href={`#/${c.id}`}>
                <strong>{c.title}</strong>
                <span>{c.description}</span>
              </a>
            ))}
          </div>
        </section>
      ))}
    </article>
  );
}
