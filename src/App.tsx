import { useEffect, useState } from 'react';
import { CATEGORIES, findCalculator, searchCalculators } from './calculators/registry';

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
        <a className="brand" href="#/">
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
                <h2>{category}</h2>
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
          <article key={current.id}>
            <p className="eyebrow">{current.category}</p>
            <h1>{current.title}</h1>
            <p className="lede">{current.description}</p>
            <current.Component />
          </article>
        ) : (
          <Home />
        )}
      </main>
    </div>
  );
}

function Home() {
  const all = searchCalculators('');
  return (
    <article>
      <h1>Statistics & probability calculators</h1>
      <p className="lede">
        {all.length} free calculators in one place. Results update as you type, and every
        calculation runs in your browser.
      </p>
      {CATEGORIES.map((category) => (
        <section key={category} className="home-group">
          <h2>{category}</h2>
          <div className="cards">
            {all
              .filter((c) => c.category === category)
              .map((c) => (
                <a key={c.id} className="card" href={`#/${c.id}`}>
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
