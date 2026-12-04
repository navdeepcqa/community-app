import { AfterViewInit, Component, ElementRef, OnDestroy, effect, input, viewChild } from '@angular/core';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  Legend,
  LinearScale,
  PieController,
  Plugin,
  Tooltip,
} from 'chart.js';

Chart.register(PieController, ArcElement, BarController, BarElement, CategoryScale, LinearScale, Legend, Tooltip);

/**
 * S11 B2: the dashboard and run-report charts on Chart.js 4 (replaces d3 3.3.13 + nvd3 1.1.15-beta and the vendored
 * angularjs-nvd3-directives). Same data shapes as the nvd3 charts took, same chart types (pie/donut with slice labels,
 * grouped multi-bar), legends on top, the same colours and sizes.
 */

/** nvd3's default colour scale (d3.scale.category20). */
export const CATEGORY20 = [
  '#1f77b4', '#aec7e8', '#ff7f0e', '#ffbb78', '#2ca02c', '#98df8a', '#d62728', '#ff9896', '#9467bd', '#c5b0d5',
  '#8c564b', '#c49c94', '#e377c2', '#f7b6d2', '#7f7f7f', '#c7c7c7', '#bcbd22', '#dbdb8d', '#17becf', '#9edae5',
];

export interface PieSpec<T = unknown> {
  rows: T[];
  x: (row: T) => unknown;
  y: (row: T) => unknown;
}

/** One series of an nvd3 multi-bar chart: `{ key, values: [[x, y], ...] }`. */
export interface BarSeries {
  key: string;
  values: [unknown, unknown][] | unknown[][];
}

const num = (v: unknown): number => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''));
  return Number.isFinite(n) ? n : 0;
};

/** Chart.js data for a pie: labels from `x`, values from `y` (nvd3 pie accessors). */
export function pieChartData<T>(spec: PieSpec<T>, colors: string[]) {
  const rows = spec.rows ?? [];
  return {
    labels: rows.map((r) => String(spec.x(r) ?? '')),
    datasets: [{ data: rows.map((r) => num(spec.y(r))), backgroundColor: rows.map((_r, i) => colors[i % colors.length]), borderColor: '#fff', borderWidth: 1 }],
  };
}

/** Chart.js data for a grouped bar chart from nvd3 multi-bar series (categories from the first series). */
export function barChartData(series: BarSeries[], colors: string[]) {
  const list = series ?? [];
  const labels = (list[0]?.values ?? []).map((p) => String(p[0] ?? ''));
  return {
    labels,
    datasets: list.map((s, i) => ({ label: s.key, data: s.values.map((p) => num(p[1])), backgroundColor: colors[i % colors.length] })),
  };
}

/** Slice labels (nvd3 `showLabels`, `labelType` key|percent) and bar values (nvd3 `showValues`). */
const valueLabels: Plugin = {
  id: 'mifosValueLabels',
  afterDatasetsDraw(chart, _args, opts: { pie?: 'key' | 'percent' | null; bars?: boolean }) {
    const ctx = chart.ctx;
    ctx.save();
    ctx.font = '12px "Helvetica Neue", Helvetica, Arial, sans-serif';
    ctx.textAlign = 'center';
    chart.data.datasets.forEach((ds, di) => {
      const meta = chart.getDatasetMeta(di);
      if (meta.hidden) return;
      const values = ds.data as number[];
      const total = values.reduce((a, b) => a + (b || 0), 0);
      meta.data.forEach((el, i) => {
        if (opts?.pie && meta.type === 'pie') {
          if (!values[i] || !chart.getDataVisibility(i)) return;
          const p = el.tooltipPosition(true);
          const text = opts.pie === 'percent' ? `${Math.round((values[i] / total) * 100)}%` : String(chart.data.labels?.[i] ?? '');
          ctx.fillStyle = '#000';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, p.x ?? 0, p.y ?? 0);
        } else if (opts?.bars && meta.type === 'bar') {
          const p = el.tooltipPosition(true);
          ctx.fillStyle = '#333';
          ctx.textBaseline = 'bottom';
          ctx.fillText(String(values[i] ?? ''), p.x ?? 0, (p.y ?? 0) - 2);
        }
      });
    });
    ctx.restore();
  },
};

@Component({
  selector: 'mifos-chart',
  standalone: true,
  template: `<div class="mifos-chart" [attr.id]="chartId()" [style.width]="width() ? width() + 'px' : null" [style.height.px]="height()"><canvas #canvas></canvas></div>`,
  styles: [':host { display: block; } .mifos-chart { position: relative; max-width: 100%; }'],
})
export class ChartComponent implements AfterViewInit, OnDestroy {
  readonly kind = input.required<'pie' | 'bar'>();
  readonly chartId = input<string | null>(null);
  readonly pie = input<PieSpec<any> | null>(null);
  readonly bars = input<BarSeries[] | null>(null);
  readonly colors = input<string[]>(CATEGORY20);
  readonly width = input<number | null>(null);
  readonly height = input(300);
  /** Donut hole as a ratio of the radius (nvd3 `donutRatio`); 0 = pie. */
  readonly donutRatio = input(0);
  readonly showLegend = input(true);
  /** nvd3 `showLabels` + `labelType`: text drawn on the slices. */
  readonly sliceLabels = input<'key' | 'percent' | null>(null);
  readonly showValues = input(false);
  readonly rotateLabels = input(0);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private chart: Chart | null = null;

  constructor() {
    effect(() => {
      const config = this.config();
      if (this.chart) {
        this.chart.data = config.data;
        this.chart.update();
      }
    });
  }

  ngAfterViewInit(): void {
    this.chart = new Chart(this.canvas().nativeElement, this.config());
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
    this.chart = null;
  }

  /** The Chart.js configuration for the current inputs. */
  config(): ChartConfiguration {
    const legend = { display: this.showLegend(), position: 'top' as const, labels: { boxWidth: 12, font: { size: 12 } } };
    if (this.kind() === 'pie') {
      const spec = this.pie() ?? { rows: [], x: () => '', y: () => 0 };
      return {
        type: 'pie',
        data: pieChartData(spec, this.colors()),
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          cutout: `${Math.round(this.donutRatio() * 100)}%`,
          plugins: { legend, tooltip: { enabled: true }, mifosValueLabels: { pie: this.sliceLabels() } } as never,
        },
        plugins: [valueLabels],
      } as ChartConfiguration;
    }
    return {
      type: 'bar',
      data: barChartData(this.bars() ?? [], this.colors()),
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        scales: {
          x: { ticks: { autoSkip: false, maxRotation: this.rotateLabels() || 50, minRotation: this.rotateLabels() } },
          y: { beginAtZero: true },
        },
        plugins: { legend, tooltip: { enabled: true }, mifosValueLabels: { bars: this.showValues() } } as never,
      },
      plugins: [valueLabels],
    } as ChartConfiguration;
  }
}
