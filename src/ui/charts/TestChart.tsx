import type { Alternative, TestResult } from '../../stats/hypothesis';
import { fmt } from '../format';
import { CurveChart } from './CurveChart';
import { testCurve } from './testCurve';

/** The test's null distribution with the rejection region and the observed statistic. */
export function TestChart({
  result,
  alternative = 'two-sided',
}: {
  result: TestResult;
  alternative?: Alternative;
}) {
  const spec = testCurve(result, alternative);
  return (
    <CurveChart
      title={`Your result on the ${spec.label}`}
      density={spec.density}
      range={spec.range}
      rejectRegions={spec.regions}
      markers={[{ x: spec.marker, label: `${result.statisticLabel} = ${fmt(spec.marker, 3)}` }]}
      caption={
        result.reject
          ? 'Your statistic lands in the shaded rejection region, so the result is significant.'
          : 'Your statistic is outside the shaded rejection region, so the result is not significant.'
      }
    />
  );
}
