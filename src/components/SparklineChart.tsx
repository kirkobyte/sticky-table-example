import { createMemo, createSignal, onCleanup, onMount } from 'solid-js';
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
  const [visible, setVisible] = createSignal(false);
  const definition = createMemo(() => createSparklineDefinition(props.indicatorId, props.observations, props.change));
  const label = () => `${indicatorMeta[props.indicatorId].shortName} trend at ${props.locationName}`;
  let frame: HTMLDivElement | undefined;
  let observer: IntersectionObserver | undefined;

  onMount(() => {
    if (!frame || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setVisible(true);
        observer?.disconnect();
      }
    }, { rootMargin: '300px 0px' });
    observer.observe(frame);
  });

  onCleanup(() => {
    observer?.disconnect();
  });

  return (
    <div ref={frame} class="sparkline-frame">
      {visible() ? (
        <Chart
          definition={definition()}
          class="sparkline-chart"
          width={160}
          height={48}
          tabIndex={-1}
          ariaLabel={label()}
          ariaDescription={`${props.observations.length} raw observations from ${props.change.firstDate} to ${props.change.latestDate}`}
        />
      ) : <div class="sparkline-placeholder" aria-hidden="true" />}
    </div>
  );
}
