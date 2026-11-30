import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import {
  Expense,
  formatCurrency,
  formatDateTR,
  formatMonthYearTR,
} from '../types';

interface SpendingTrendChartProps {
  expenses: Expense[];
  selectedMonth: string; // 'all' or 'YYYY-MM'
  currencySymbol: string;
}

interface DailyPoint {
  day: number;
  dayLabel: string;
  dateStr: string;
  dailyTotal: number;
  cumulativeTotal: number;
  expenseTitles: string[];
}

export const SpendingTrendChart: React.FC<SpendingTrendChartProps> = ({
  expenses,
  selectedMonth,
  currencySymbol,
}) => {
  const [chartMode, setChartMode] = useState<'daily' | 'cumulative'>('daily');

  const activeYearMonth = useMemo(() => {
    if (selectedMonth !== 'all') return selectedMonth;
    return new Date().toISOString().slice(0, 7);
  }, [selectedMonth]);

  const chartData = useMemo<DailyPoint[]>(() => {
    const [yearStr, monthStr] = activeYearMonth.split('-');
    const year = parseInt(yearStr, 10) || new Date().getFullYear();
    const month = parseInt(monthStr, 10) || new Date().getMonth() + 1;

    const daysInMonth = new Date(year, month, 0).getDate();
    const dailyMap: Record<number, { total: number; titles: string[] }> = {};

    for (const exp of expenses) {
      if (exp.date && exp.date.startsWith(activeYearMonth)) {
        const dayPart = parseInt(exp.date.slice(8, 10), 10);
        if (dayPart >= 1 && dayPart <= daysInMonth) {
          if (!dailyMap[dayPart]) {
            dailyMap[dayPart] = { total: 0, titles: [] };
          }
          dailyMap[dayPart].total += exp.amount;
          dailyMap[dayPart].titles.push(
            `${exp.title} (${formatCurrency(exp.amount, currencySymbol)})`
          );
        }
      }
    }

    let runningCumulative = 0;
    const points: DailyPoint[] = [];

    for (let d = 1; d <= daysInMonth; d++) {
      const paddedDay = String(d).padStart(2, '0');
      const dateStr = `${activeYearMonth}-${paddedDay}`;
      const dailyTotal = Number((dailyMap[d]?.total || 0).toFixed(2));
      runningCumulative = Number((runningCumulative + dailyTotal).toFixed(2));

      points.push({
        day: d,
        dayLabel: `${d}`,
        dateStr,
        dailyTotal,
        cumulativeTotal: runningCumulative,
        expenseTitles: dailyMap[d]?.titles || [],
      });
    }

    return points;
  }, [expenses, activeYearMonth, currencySymbol]);

  const stats = useMemo(() => {
    let maxDay: DailyPoint | null = null;
    let activeDays = 0;
    let monthTotal = 0;

    for (const pt of chartData) {
      monthTotal += pt.dailyTotal;
      if (pt.dailyTotal > 0) {
        activeDays += 1;
        if (!maxDay || pt.dailyTotal > maxDay.dailyTotal) {
          maxDay = pt;
        }
      }
    }

    const dailyAvg = activeDays > 0 ? monthTotal / activeDays : 0;

    return {
      maxDay,
      activeDays,
      monthTotal,
      dailyAvg,
    };
  }, [chartData]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
            <h2 className="text-base sm:text-lg font-semibold text-slate-900">
              {formatMonthYearTR(activeYearMonth)} Harcama Eğilimi Grafiği
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Ay içindeki günlük harcama alışkanlığınızı ve yoğun harcama günlerini takip edin.
          </p>
        </div>

        {/* Interactive Mode Switcher */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setChartMode('daily')}
            className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              chartMode === 'daily'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Günlük Harcama
          </button>
          <button
            type="button"
            onClick={() => setChartMode('cumulative')}
            className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              chartMode === 'cumulative'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Kümülatif Toplam
          </button>
        </div>
      </div>

      {/* Quick Insight Metadata Row (Unboxed zero-pill discipline) */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 pb-1 border-b border-slate-100">
        <span>
          Ay Toplamı:{' '}
          <strong className="font-mono tabular-nums text-slate-900">
            {formatCurrency(stats.monthTotal, currencySymbol)}
          </strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Harcama Yapılan Gün:{' '}
          <strong className="font-mono tabular-nums text-slate-900">
            {stats.activeDays} gün
          </strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Harcama Günü Ortalaması:{' '}
          <strong className="font-mono tabular-nums text-slate-900">
            {formatCurrency(stats.dailyAvg, currencySymbol)}
          </strong>
        </span>
        {stats.maxDay && (
          <>
            <span aria-hidden="true">·</span>
            <span>
              En Yüksek Gün ({formatDateTR(stats.maxDay.dateStr)}):{' '}
              <strong className="font-mono tabular-nums text-emerald-700">
                {formatCurrency(stats.maxDay.dailyTotal, currencySymbol)}
              </strong>
            </span>
          </>
        )}
      </div>

      {/* Recharts LineChart */}
      <div className="w-full h-64 pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e2e8f0"
            />
            <XAxis
              dataKey="dayLabel"
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickLine={false}
              axisLine={false}
              width={64}
              tickFormatter={(val: number) =>
                val >= 1000
                  ? `${currencySymbol}${(val / 1000).toFixed(1)}B`
                  : `${currencySymbol}${val}`
              }
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || !payload.length) return null;
                const point = payload[0].payload as DailyPoint;
                return (
                  <div className="bg-slate-900 text-white p-3 rounded-xl shadow-lg border border-slate-800 text-xs space-y-1.5 max-w-xs">
                    <div className="font-semibold text-slate-200">
                      {formatDateTR(point.dateStr)}
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-400">Günlük Toplam:</span>
                      <span className="font-mono font-bold tabular-nums text-emerald-400">
                        {formatCurrency(point.dailyTotal, currencySymbol)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-400">Ay Başı Kümülatif:</span>
                      <span className="font-mono font-semibold tabular-nums text-white">
                        {formatCurrency(point.cumulativeTotal, currencySymbol)}
                      </span>
                    </div>
                    {point.expenseTitles.length > 0 && (
                      <div className="pt-1.5 border-t border-slate-800 space-y-0.5 text-[11px] text-slate-300">
                        {point.expenseTitles.slice(0, 4).map((t, idx) => (
                          <div key={idx} className="truncate">
                            • {t}
                          </div>
                        ))}
                        {point.expenseTitles.length > 4 && (
                          <div className="text-slate-400">
                            +{point.expenseTitles.length - 4} harcama daha
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              }}
            />
            <Line
              type="monotone"
              dataKey={
                chartMode === 'daily' ? 'dailyTotal' : 'cumulativeTotal'
              }
              name={
                chartMode === 'daily' ? 'Günlük Harcama' : 'Kümülatif Toplam'
              }
              stroke="#059669"
              strokeWidth={2.5}
              dot={{ r: 3, fill: '#059669', strokeWidth: 0 }}
              activeDot={{ r: 5, fill: '#0f172a', stroke: '#10b981', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
