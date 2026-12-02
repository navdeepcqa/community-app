import { normalizeAttr } from './legacy-chart.component';
import { NVD3_DIRECTIVES } from './nvd3-directives';

describe('LegacyChartComponent (native nvd3 directives)', () => {
  it('normalises attributes like AngularJS', () => {
    expect(normalizeAttr('nvd3-pie-chart')).toBe('nvd3PieChart');
    expect(normalizeAttr('data-show-legend')).toBe('showLegend');
    expect(normalizeAttr('showLegend')).toBe('showLegend');
  });

  it('registers the directives the app uses', () => {
    expect(NVD3_DIRECTIVES['nvd3PieChart']).toBeDefined();
    expect(NVD3_DIRECTIVES['nvd3MultiBarChart']).toBeDefined();
  });
});
