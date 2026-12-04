import { barChartData, pieChartData } from './chart.component';

describe('chart data (nvd3 shapes on Chart.js)', () => {
  it('pie: labels and values from the x/y accessors, colours in order', () => {
    const d = pieChartData({ rows: [{ key: 'Disbursed', y: '10' }, { key: 'Pending', y: 5 }], x: (r) => r.key, y: (r) => r.y }, ['#008000', '#ff4500']);
    expect(d.labels).toEqual(['Disbursed', 'Pending']);
    expect(d.datasets[0].data).toEqual([10, 5]);
    expect(d.datasets[0].backgroundColor).toEqual(['#008000', '#ff4500']);
  });

  it('multi-bar: one dataset per series, categories from the first series', () => {
    const d = barChartData([{ key: 'New Client Joining', values: [['1/12', 2], ['2/12', 0]] }, { key: 'Loans Disbursed', values: [['1/12', 1], ['2/12', null]] }], ['#0f82f5', '#008000']);
    expect(d.labels).toEqual(['1/12', '2/12']);
    expect(d.datasets.map((s) => [s.label, s.data, s.backgroundColor])).toEqual([
      ['New Client Joining', [2, 0], '#0f82f5'],
      ['Loans Disbursed', [1, 0], '#008000'],
    ]);
  });
});
