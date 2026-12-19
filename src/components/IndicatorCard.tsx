import { createMemo } from 'solid-js';
import { Chart } from '@tanstack/charts/solid';
import { createIndicatorChartDefinition } from '../charts/indicatorChart';
import { sentimentMeta, type IndicatorMeta } from '../data/indicatorMeta';
import {
  formatIndicatorValue,
  type ChangeDirection,
  type ChangeSummary,
  type IndicatorSeries,
} from '../data/riverEcology';

interface IndicatorCardProps {
  series: IndicatorSeries;
  meta: IndicatorMeta;
  change: ChangeSummary;
}

const iconPaths: Record<ChangeDirection, string> = {
  up: 'M3 13l5-5 4 4 5-7M12 5h5v5',
  down: 'M3 7l5 5 4-4 5 7M12 15h5v-5',
  flat: 'M3 10h14',
};

function ChangeIcon(props: { direction: ChangeDirection }) {
  return (
    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={iconPaths[props.direction]} />
    </svg>
  );
}

export default function IndicatorCard(props: IndicatorCardProps) {
  const definition = createMemo(() => createIndicatorChartDefinition(props.series, props.meta, props.change));
  const sentiment = () => sentimentMeta[props.change.sentiment];
  const signedChange = () => `${props.change.change > 0 ? '+' : ''}${formatIndicatorValue(props.change.change, props.series.id)}`;
  const percentChange = () => props.change.percentChange === null ? 'n/a' : `${props.change.percentChange > 0 ? '+' : ''}${props.change.percentChange.toFixed(1)}%`;

  return (
    <article class={`indicator-card sentiment-${props.change.sentiment}`} data-indicator={props.series.id} data-sentiment={props.change.sentiment}>
      <div class="indicator-card-header">
        <div>
          <p class="indicator-kicker">{props.meta.shortName}</p>
          <h2>{props.series.name}</h2>
        </div>
        <span class="change-badge">
          <ChangeIcon direction={props.change.direction} />
          {sentiment().label}
        </span>
      </div>
      <div class="indicator-metrics">
        <div>
          <span>Latest annual average</span>
          <strong>{formatIndicatorValue(props.change.latestAverage, props.series.id)}</strong>
          <small>{props.change.latestYear}</small>
        </div>
        <div>
          <span>First-to-latest change</span>
          <strong>{signedChange()} <span class="change-percent">({percentChange()})</span></strong>
          <small>{props.change.firstYear} to {props.change.latestYear}</small>
        </div>
        <div>
          <span>Observed range</span>
          <strong>{formatIndicatorValue(props.series.minimum, props.series.id)}–{formatIndicatorValue(props.series.maximum, props.series.id)}</strong>
          <small>{props.series.firstSampleDate.slice(0, 4)} to {props.series.lastSampleDate.slice(0, 4)}</small>
        </div>
      </div>
      <Chart
        definition={definition()}
        class="indicator-chart"
        height={280}
        ariaLabel={`${props.meta.shortName} annual average and observed range, ${props.change.firstYear} to ${props.change.latestYear}`}
        ariaDescription={`The line shows unweighted annual averages across monitoring sites. The shaded band shows the observed minimum and maximum. ${props.meta.guidance}`}
      />
      <p class="indicator-sample-note">{props.series.sampleCount.toLocaleString('en-NZ')} samples across {props.series.siteCount.toLocaleString('en-NZ')} sites</p>
      <p class="indicator-guidance">{props.meta.guidance}</p>
      <p class="indicator-caveat">{props.meta.caveat}</p>
    </article>
  );
}
