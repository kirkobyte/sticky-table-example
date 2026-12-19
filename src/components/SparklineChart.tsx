import { createMemo } from 'solid-js';
import { Chart } from '@tanstack/charts/solid';
import { createSparklineDefinition } from '../charts/sparklineChart';
import { indicatorMeta, type IndicatorId } from '../data/indicatorMeta';
import type { ChangeSummary, IndicatorObservation } from '../data/riverEcology';

interface SparklineChartProps {
  locationName: string;
  indicatorId: IndicatorId;
  observations: IndicatorObservation[];
  change: ChangeSummary;
}

export default function SparklineChart(props: SparklineChartProps) {
  const definition = createMemo(() => createSparklineDefinition(props.indicatorId, props.observations, props.change));
  const label = () => `${indicatorMeta[props.indicatorId].shortName} trend at ${props.locationName}`;
  return (
    <Chart
      definition={definition()}
      class="sparkline-chart"
      width={160}
      height={48}
      tabIndex={-1}
      ariaLabel={label()}
      ariaDescription={`${props.observations.length} raw observations from ${props.change.firstDate} to ${props.change.latestDate}`}
    />
  );
}
