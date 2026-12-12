import { Activity } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLanguage } from "../i18n/LanguageContext";
import type { TimelinePoint } from "../types/api";
import { formatShortAxisTime } from "../utils/formatters";

interface CleanEnergyTrendChartProps {
  timeline: TimelinePoint[];
}

export function CleanEnergyTrendChart({
  timeline,
}: CleanEnergyTrendChartProps) {
  const { locale, t } = useLanguage();

  if (timeline.length === 0) {
    return null;
  }

  const chartData = timeline.map((point) => ({
    label: formatShortAxisTime(point.from, locale),
    cleanPercentage: point.cleanPercentage,
  }));

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-start gap-2.5">
        <Activity className="mt-0.5 h-5 w-5 text-emerald-600 dark:text-emerald-400" />
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {t.trendChartTitle}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.trendChartSubtitle}
          </p>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
          >
            <defs>
              <linearGradient id="cleanEnergyFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#94a3b8"
              opacity={0.2}
            />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: "#64748b" }}
              minTickGap={40}
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fontSize: 11, fill: "#64748b" }}
              tickFormatter={(val: number) => `${val}%`}
            />
            <Tooltip
              formatter={(value) => [
                `${Number(value ?? 0).toFixed(1)}%`,
                t.cleanEnergyLabel,
              ]}
            />
            <Area
              type="monotone"
              dataKey="cleanPercentage"
              stroke="#10b981"
              strokeWidth={2}
              fill="url(#cleanEnergyFill)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
