export const indicatorIds = ['mci', 'qmci', 'aspm', 'ept', 'taxa-richness'] as const;

export type IndicatorId = (typeof indicatorIds)[number];
export type Sentiment = 'positive' | 'negative' | 'neutral';

export interface IndicatorMeta {
  id: IndicatorId;
  fullName: string;
  shortName: string;
  axisLabel: string;
  decimals: number;
  higherIsBetter: boolean;
  guidance: string;
  caveat: string;
}

export const indicatorMeta: Record<IndicatorId, IndicatorMeta> = {
  mci: {
    id: 'mci',
    fullName: 'Macroinvertebrate Community Index (MCI)',
    shortName: 'MCI',
    axisLabel: 'MCI score',
    decimals: 1,
    higherIsBetter: true,
    guidance: 'Higher MCI scores indicate better stream conditions at the sampled site.',
    caveat: 'Natural habitat and soft-bottom substrates can lower scores without indicating degradation.',
  },
  qmci: {
    id: 'qmci',
    fullName: 'Quantitative Macroinvertebrate Community Index (QMCI)',
    shortName: 'QMCI',
    axisLabel: 'QMCI score',
    decimals: 2,
    higherIsBetter: true,
    guidance: 'Higher QMCI scores indicate better stream conditions. QMCI incorporates relative abundance and ranges from 0 to 10.',
    caveat: 'Interpret changes alongside habitat, land cover, and sampling context.',
  },
  aspm: {
    id: 'aspm',
    fullName: 'Average Score per Metric (ASPM)',
    shortName: 'ASPM',
    axisLabel: 'ASPM score',
    decimals: 3,
    higherIsBetter: true,
    guidance: 'Higher ASPM scores generally indicate better stream ecological health.',
    caveat: 'ASPM combines MCI, EPT richness, and %EPT abundance; interpret it with its component metrics.',
  },
  ept: {
    id: 'ept',
    fullName: 'Percentage EPT taxa',
    shortName: 'EPT taxa',
    axisLabel: 'EPT taxa (%)',
    decimals: 1,
    higherIsBetter: true,
    guidance: 'A high percentage of EPT taxa indicates good stream health.',
    caveat: 'EPT taxa are sensitive to degradation, but some streams naturally support few of them.',
  },
  'taxa-richness': {
    id: 'taxa-richness',
    fullName: 'Taxa Richness',
    shortName: 'Taxa richness',
    axisLabel: 'Number of taxa',
    decimals: 1,
    higherIsBetter: true,
    guidance: 'High taxa richness is generally considered good.',
    caveat: 'This is a coarse indicator; mildly nutrient-enriched rivers can have higher richness than pristine streams.',
  },
};

export const sentimentMeta: Record<Sentiment, { label: string; color: string }> = {
  positive: { label: 'Positive change', color: '#16734a' },
  negative: { label: 'Negative change', color: '#b42318' },
  neutral: { label: 'No change', color: '#667085' },
};
