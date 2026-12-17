"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatIDR } from "@/components/finance-data";

export type MonthlyCashFlowDatum = {
  label: string;
  income: number;
  expense: number;
  net?: number;
};

export type CategoryChartDatum = {
  name: string;
  value: number;
  color: string;
  percent: number;
};

function formatCompactAxis(value: number, currency: string) {
  if (value === 0) return "0";
  if (currency === "USD") {
    if (Math.abs(value) >= 1000) return `$${(value / 1000).toFixed(1)}k`;
    return `$${value}`;
  }
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}jt`;
  if (Math.abs(value) >= 1_000) return `${Math.round(value / 1_000)}rb`;
  return String(value);
}

function CashFlowTooltip({
  active,
  payload,
  label,
  currency,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
  currency: string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-2xl border border-[#E5EEE9] bg-white/95 px-3.5 py-2.5 text-xs shadow-[0_14px_30px_-14px_rgba(6,59,45,0.28)] backdrop-blur-md">
      <p className="font-bold text-[#102D25]">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((entry, idx) => (
          <p key={idx} className="flex items-center justify-between gap-4 tabular-nums">
            <span className="flex items-center gap-1.5 text-[#73847D]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-semibold text-[#102D25]">
              {formatIDR(Number(entry.value ?? 0), currency)}
            </span>
          </p>
        ))}
      </div>
    </div>
  );
}

export function FinancialAreaChart({
  data,
  currency,
  height = 250,
}: {
  data: MonthlyCashFlowDatum[];
  currency: string;
  height?: number;
}) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="emeraldIncomeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#20B486" stopOpacity={0.32} />
              <stop offset="95%" stopColor="#20B486" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="coralExpenseFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#E46F76" stopOpacity={0.26} />
              <stop offset="95%" stopColor="#E46F76" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 4" stroke="#E5EEE9" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "#73847D" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(val) => formatCompactAxis(Number(val), currency)}
            tick={{ fontSize: 11, fill: "#73847D" }}
            axisLine={false}
            tickLine={false}
            width={52}
          />
          <Tooltip content={<CashFlowTooltip currency={currency} />} />
          <Area
            type="monotone"
            dataKey="income"
            name="Pemasukan"
            stroke="#087F5B"
            strokeWidth={2.4}
            fill="url(#emeraldIncomeFill)"
            activeDot={{ r: 5, fill: "#087F5B", stroke: "#FFFFFF", strokeWidth: 2 }}
          />
          <Area
            type="monotone"
            dataKey="expense"
            name="Pengeluaran"
            stroke="#E46F76"
            strokeWidth={2.2}
            fill="url(#coralExpenseFill)"
            activeDot={{ r: 5, fill: "#E46F76", stroke: "#FFFFFF", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function FinancialBarChart({
  data,
  currency,
  height = 260,
}: {
  data: MonthlyCashFlowDatum[];
  currency: string;
  height?: number;
}) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }} barGap={6}>
          <CartesianGrid strokeDasharray="4 4" stroke="#E5EEE9" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "#73847D" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(val) => formatCompactAxis(Number(val), currency)}
            tick={{ fontSize: 11, fill: "#73847D" }}
            axisLine={false}
            tickLine={false}
            width={52}
          />
          <Tooltip
            cursor={{ fill: "#F7FAF8" }}
            content={<CashFlowTooltip currency={currency} />}
          />
          <Bar
            dataKey="income"
            name="Pemasukan"
            fill="#087F5B"
            radius={[8, 8, 2, 2]}
            maxBarSize={26}
          />
          <Bar
            dataKey="expense"
            name="Pengeluaran"
            fill="#E46F76"
            radius={[8, 8, 2, 2]}
            maxBarSize={26}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryDonutChart({
  data,
  currency,
  height = 210,
}: {
  data: CategoryChartDatum[];
  currency: string;
  height?: number;
}) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={56}
            outerRadius={82}
            paddingAngle={3}
            stroke="none"
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip content={<CashFlowTooltip currency={currency} />} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
