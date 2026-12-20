import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { CALCULATORS, findCalculator, searchCalculators } from '../src/calculators/registry';

/** The value cell of a row in the results table, found by its label. */
function cell(label: string | RegExp) {
  const table = document.querySelector('table.results') as HTMLElement;
  const header = within(table).getByRole('rowheader', { name: label });
  return header.nextElementSibling as HTMLElement;
}

function go(id: string) {
  act(() => {
    window.location.hash = `#/${id}`;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
}

beforeEach(() => {
  window.location.hash = '';
});
afterEach(cleanup);

describe('registry', () => {
  it('has unique ids and finds calculators', () => {
    const ids = CALCULATORS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(findCalculator('anova')?.title).toBe('One-way ANOVA');
    expect(findCalculator('missing')).toBeUndefined();
  });

  it('searches titles, descriptions and categories', () => {
    expect(searchCalculators('').length).toBe(CALCULATORS.length);
    expect(searchCalculators('bayes').map((c) => c.id)).toEqual(['bayes']);
    expect(searchCalculators('DISTRIBUTIONS').length).toBeGreaterThanOrEqual(10);
    expect(searchCalculators('nothing-matches-this')).toEqual([]);
  });
});

describe('every calculator', () => {
  it.each(CALCULATORS.map((c) => [c.id, c] as const))(
    '%s renders its example without an error',
    (_, c) => {
      render(<App />);
      go(c.id);
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(c.title);
      expect(screen.queryByRole('alert')).toBeNull();
      expect(document.querySelector('.results')).not.toBeNull();
    },
  );
});

describe('app shell', () => {
  it('shows the home page with every calculator as a card', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Statistics, finance & business maths, worked out instantly',
    );
    expect(document.querySelectorAll('.card').length).toBe(CALCULATORS.length);
  });

  it('filters the navigation by search', () => {
    render(<App />);
    const nav = screen.getByRole('navigation', { name: 'Calculators' });
    fireEvent.change(screen.getByLabelText('Search calculators'), { target: { value: 'poisson' } });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual(['Poisson distribution']);
    fireEvent.change(screen.getByLabelText('Search calculators'), { target: { value: 'zzz' } });
    expect(within(nav).getByText(/No calculator matches/)).toBeInTheDocument();
  });

  it('marks the current page and updates the document title', () => {
    render(<App />);
    go('bayes');
    expect(
      screen.getByRole('link', { name: "Bayes' theorem", current: 'page' }),
    ).toBeInTheDocument();
    expect(document.title).toBe("Bayes' theorem · Stats Toolkit");
  });
});

describe('calculator interactions', () => {
  it('recomputes as the user types and reports invalid input', () => {
    render(<App />);
    go('descriptive');
    const data = screen.getByLabelText('Data');
    fireEvent.change(data, { target: { value: '1 2 3 4' } });
    expect(cell('Mean')).toHaveTextContent('2.5');
    fireEvent.change(data, { target: { value: '1 two 3' } });
    expect(screen.getByRole('alert')).toHaveTextContent('"two" is not a number');
  });

  it('normal calculator gives the 97.5th percentile', () => {
    render(<App />);
    go('normal');
    expect(cell('x with P(X ≤ x) = 0.95')).toHaveTextContent('1.644854');
    fireEvent.change(screen.getByLabelText('Cumulative probability (inverse)'), {
      target: { value: '0.975' },
    });
    expect(cell('x with P(X ≤ x) = 0.975')).toHaveTextContent('1.959964');
    fireEvent.change(screen.getByLabelText('Upper bound (optional)'), { target: { value: '3' } });
    expect(cell('P(1.96 ≤ X ≤ 3)')).toHaveTextContent('0.023648');
  });

  it('binomial calculator shows exact and cumulative probabilities', () => {
    render(<App />);
    go('binomial');
    expect(cell('P(X = 3)')).toHaveTextContent('0.214991');
    fireEvent.change(screen.getByLabelText('Upper bound (optional)'), { target: { value: '5' } });
    expect(cell('P(3 ≤ X ≤ 5)')).toHaveTextContent('0.666472');
    fireEvent.change(screen.getByLabelText('Probability of success (p)'), {
      target: { value: '2' },
    });
    expect(screen.getByRole('alert')).toHaveTextContent('between 0 and 1');
  });

  it('two-sample t-test switches to the pooled test and one-tailed alternatives', () => {
    render(<App />);
    go('two-sample-t');
    expect(screen.getByText("Welch's two-sample t-test")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Variances'), { target: { value: 'pooled' } });
    expect(screen.getByText('Two-sample t-test (pooled)')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Alternative hypothesis'), {
      target: { value: 'less' },
    });
    expect(screen.getByText(/Do not reject/)).toBeInTheDocument();
  });

  it('proportion test falls back to one proportion when group 2 is blank', () => {
    render(<App />);
    go('proportion-test');
    expect(screen.getByText('Two-proportion z-test')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Successes, group 2'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Total, group 2'), { target: { value: '' } });
    expect(screen.getByText('One-proportion z-test')).toBeInTheDocument();
  });

  it('group comparison runs a test per column and validates tables', () => {
    render(<App />);
    go('group-comparison');
    expect(screen.getByRole('heading', { name: 'Service' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Study' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Group 2 table'), { target: { value: 'A\n1\n2' } });
    expect(screen.getByRole('alert')).toHaveTextContent('same columns');
    fireEvent.change(screen.getByLabelText('Group 2 table'), { target: { value: '' } });
    expect(screen.getByRole('alert')).toHaveTextContent('Paste data for both groups');
  });

  it('confidence interval accepts summary statistics with known sigma', () => {
    render(<App />);
    go('ci-mean');
    fireEvent.change(screen.getByLabelText('Input'), { target: { value: 'summary' } });
    fireEvent.change(screen.getByLabelText('Population σ known?'), { target: { value: 'yes' } });
    expect(cell('Margin of error')).toHaveTextContent('3.9199');
  });

  it('two-events and counting calculators handle optional and huge inputs', () => {
    render(<App />);
    go('two-events');
    fireEvent.change(screen.getByLabelText('P(A and B), optional'), { target: { value: '0.3' } });
    expect(cell('P(A or B)')).toHaveTextContent('0.6');
    go('counting');
    fireEvent.change(screen.getByLabelText('Total items (n)'), { target: { value: '200' } });
    expect(cell('n!')).toHaveTextContent('≈ 10^374.90');
  });

  it('goodness of fit accepts expected proportions, regression predicts', () => {
    render(<App />);
    go('chi-square-gof');
    fireEvent.change(screen.getByLabelText('Expected counts or proportions (optional)'), {
      target: { value: '0.2 0.2 0.3 0.3' },
    });
    expect(cell('Test statistic (χ²)')).toHaveTextContent('0.4');
    go('regression');
    expect(cell('Predicted Y at X = 6')).toHaveTextContent('5.8');
    fireEvent.change(screen.getByLabelText('Predict Y at X ='), { target: { value: '' } });
    expect(cell('Predicted Y at X =')).toHaveTextContent('—');
  });
});

describe('mobile menu', () => {
  it('toggles open and closes after navigating', () => {
    render(<App />);
    go('bayes');
    const toggle = screen.getByRole('button', { name: 'All calculators' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Hide calculators' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    go('anova');
    expect(screen.getByRole('button', { name: 'All calculators' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });
});
