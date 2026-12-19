import { sentimentMeta, type IndicatorId } from '../data/indicatorMeta';
import { formatIndicatorValue, type ChangeDirection, type ChangeSummary } from '../data/riverEcology';

interface ChangeIndicatorProps {
  indicatorId: IndicatorId;
  change: ChangeSummary;
}

const iconPaths: Record<ChangeDirection, string> = {
  up: 'M3 13l5-5 4 4 5-7M12 5h5v5',
  down: 'M3 7l5 5 4-4 5 7M12 15h5v-5',
  flat: 'M3 10h14',
};

export default function ChangeIndicator(props: ChangeIndicatorProps) {
  const sentiment = () => sentimentMeta[props.change.sentiment];
  const signedChange = () => `${props.change.change > 0 ? '+' : ''}${formatIndicatorValue(props.change.change, props.indicatorId)}`;
  const percentChange = () => props.change.percentChange === null ? 'n/a' : `${props.change.percentChange > 0 ? '+' : ''}${props.change.percentChange.toFixed(1)}%`;
  return (
    <span class={`change-indicator sentiment-${props.change.sentiment}`}>
      <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d={iconPaths[props.change.direction]} />
      </svg>
      <span>
        <strong>{signedChange()} <small>{percentChange()}</small></strong>
        <small>{sentiment().label}</small>
      </span>
    </span>
  );
}
