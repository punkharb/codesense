import { Link } from '@tanstack/react-router';
import { QualityRadar } from '@/components/QualityRadar';
import { QualityBars } from '@/components/QualityBars';

const SAMPLE = {
  correctness: 92,
  complexity: 78,
  readability: 85,
  edgeCases: 80,
  idiomatic: 90,
};

const DIMENSIONS = [
  {
    key: 'Correctness',
    weight: 50,
    blurb:
      'Pure pass/fail ratio across all server-run tests, including hidden ones. No partial credit on a flat-wrong answer.',
  },
  {
    key: 'Complexity',
    weight: 15,
    blurb:
      'How appropriate the time/space complexity is for the size of the input space. Quadratic over a 10⁶ array gets dinged; quadratic over a 10² array does not.',
  },
  {
    key: 'Readability',
    weight: 10,
    blurb:
      'Variable naming, structure, control-flow clarity. Long lines, single-letter names outside short-lived loops, dead branches all penalize.',
  },
  {
    key: 'Edge cases',
    weight: 15,
    blurb:
      'Empty input, null, single-element, boundary values, integer overflow, off-by-one. Hidden tests live here.',
  },
  {
    key: 'Idiomatic',
    weight: 10,
    blurb:
      'Language-appropriate patterns: Map/Set when applicable, no `var`, no `any`, functional iteration when it clarifies, no debug `console.log` left in.',
  },
];

export function DocsScoring() {
  return (
    <div className="max-w-3xl mx-auto py-8 space-y-10">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">How scoring works</h1>
        <p className="text-muted-foreground">
          Every submission goes through two passes: a server-side sandbox that runs your code
          against the test suite, and an AI judge that grades quality across five dimensions and
          problem-specific rubric insights. The dimensions are weighted; correctness is dominant.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">The formula</h2>
        <pre className="bg-card border border-border rounded-md p-4 text-xs font-mono overflow-x-auto">{`weighted = (correctness*50 + complexity*15 + readability*10
            + edgeCases*15 + idiomatic*10) / 100
bonus    = matched_insight_weight / total_insight_weight * 10
score    = clamp(0..100, round(weighted * 0.9 + bonus))`}</pre>
        <p className="text-sm text-muted-foreground">
          The 0.9 multiplier leaves 10 points reserved for insight bonuses — code that implements
          the strong solution's specific patterns gets rewarded above mechanical quality.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">The five dimensions</h2>
        <div className="space-y-3">
          {DIMENSIONS.map((d) => (
            <div key={d.key} className="border border-border rounded-md p-4 bg-card">
              <div className="flex items-baseline justify-between mb-1">
                <h3 className="font-semibold">{d.key}</h3>
                <span className="text-xs font-mono text-muted-foreground">weight: {d.weight}%</span>
              </div>
              <p className="text-sm text-muted-foreground">{d.blurb}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">Sample breakdown</h2>
        <div className="grid sm:grid-cols-2 gap-6 items-center bg-card border border-border rounded-md p-6">
          <QualityRadar breakdown={SAMPLE} />
          <QualityBars breakdown={SAMPLE} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold tracking-tight">Rubric insights</h2>
        <p className="text-sm text-muted-foreground">
          Each problem ships with 3-6 problem-specific insights — patterns the strong solution
          should reflect. Examples:{' '}
          <em>
            "Checks the map for the complement BEFORE inserting the current value, otherwise [3,3]
            would match itself."
          </em>{' '}
          The AI judges each insight as matched or not based on what your code actually does, then
          weights the bonus by the insight weights.
        </p>
        <p className="text-sm text-muted-foreground">
          Generic insights ("idiomatic", "readable", "well-typed") are filtered out — they duplicate
          the dimension scores and don't reward problem-specific thinking.
        </p>
      </section>

      <section className="border-t border-border pt-6 text-sm">
        <Link to="/dashboard" className="text-accent hover:underline">
          Back to the arena →
        </Link>
      </section>
    </div>
  );
}
