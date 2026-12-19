import { createMemo } from 'solid-js';
import { Chart } from '@tanstack/charts/solid';
import { createIndicatorChartDefinition } from '../charts/indicatorChart';
import { indicatorMeta, sentimentMeta, type IndicatorId } from '../data/indicatorMeta';
import {
  formatIndicatorValue,
  formatObservationDate,
  type ChangeDirection,
  type ChangeSummary,
  type IndicatorObservation,
  type LocationSummary,
} from '../data/riverEcology';

interface IndicatorCardProps {
  location: LocationSummary;
  indicatorId: IndicatorId;
  observations: IndicatorObservation[];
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
  const meta = () => indicatorMeta[props.indicatorId];
  const definition = createMemo(() => createIndicatorChartDefinition(props.indicatorId, props.observations, props.change));
  const sentiment = () => sentimentMeta[props.change.sentiment];
  const range = createMemo(() => {
    const values = props.observations.map((observation) => observation[1]);
    return { minimum: Math.min(...values), maximum: Math.max(...values) };
  });
  const signedChange = () => `${props.change.change > 0 ? '+' : ''}${formatIndicatorValue(props.change.change, props.indicatorId)}`;
  const percentChange = () => props.change.percentChange === null ? 'n/a' : `${props.change.percentChange > 0 ? '+' : ''}${props.change.percentChange.toFixed(1)}%`;

  return (
    <article class={`indicator-card sentiment-${props.change.sentiment}`} data-location-id={props.location.id} data-indicator={props.indicatorId} data-sentiment={props.change.sentiment}>
      <div class="indicator-card-header">
        <div>
          <p class="indicator-kicker">{meta().shortName}</p>
          <h2>{props.location.name}</h2>
          <p class="indicator-subtitle">{meta().fullName} · {props.location.region}</p>
        </div>
        <span class="change-badge">
          <ChangeIcon direction={props.change.direction} />
          {sentiment().label}
        </span>
      </div>
      <div class="indicator-metrics">
        <div>
          <span>Latest observation</span>
          <strong>{formatIndicatorValue(props.change.latestValue, props.indicatorId)}</strong>
          <small>{formatObservationDate(props.change.latestDate)}</small>
        </div>
        <div>
          <span>First-to-latest change</span>
          <strong>{signedChange()} <span class="change-percent">({percentChange()})</span></strong>
          <small>{formatObservationDate(props.change.firstDate)} to {formatObservationDate(props.change.latestDate)}</small>
        </div>
        <div>
          <span>Observed range at this location</span>
          <strong>{formatIndicatorValue(range().minimum, props.indicatorId)}–{formatIndicatorValue(range().maximum, props.indicatorId)}</strong>
          <small>{props.observations.length} raw observations</small>
        </div>
      </div>
      <Chart
        definition={definition()}
        class="indicator-chart"
        height={260}
        ariaLabel={`${meta().shortName} at ${props.location.name}, ${formatObservationDate(props.change.firstDate)} to ${formatObservationDate(props.change.latestDate)}`}
        ariaDescription={`Raw observations for one location and indicator. No spatial or temporal averaging is applied. ${meta().guidance}`}
      />
      <p class="indicator-sample-note">{props.location.agency} · {props.location.catchment} · {props.location.landCover} land cover</p>
      <p class="indicator-guidance">{meta().guidance}</p>
      <p class="indicator-caveat">{meta().caveat}</p>
    </article>
  );
}
