"use client";

import * as React from "react";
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
import { formatINR } from "@/lib/utils";

const AXIS_STYLE = {
  fontSize: 11,
  fill: "#8b978f",
};

const TOOLTIP_STYLE = {
  backgroundColor: "#ffffff",
  border: "1px solid #e3e8e5",
  borderRadius: 10,
  boxShadow: "0 12px 32px rgba(23, 33, 29, 0.09)",
  fontSize: 12,
  padding: "8px 12px",
};

export interface TrendPoint {
  label: string;
  bookings: number;
  revenueMinor: number;
}

export function RevenueAreaChart({ data }: { data: TrendPoint[] }) {
  if (!data.length) {
    return (
      <div className="flex h-64 items-center justify-center rounded-[var(--radius-md)] border border-dashed border-line bg-canvas-2 text-[0.875rem] text-ink-500">
        No booking activity in this period yet.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#174C3C" stopOpacity={0.16} />
              <stop offset="100%" stopColor="#174C3C" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid
            stroke="#E3E8E5"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={AXIS_STYLE}
            axisLine={false}
            tickLine={false}
            dy={8}
          />
          <YAxis
            tick={AXIS_STYLE}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value: number) => `₹${Math.round(value / 1000)}k`}
            width={52}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={{ stroke: "#cfd7d2" }}
            formatter={(value) => [formatINR(Number(value)), "Revenue"]}
          />
          <Area
            type="monotone"
            dataKey="revenueMinor"
            stroke="#174C3C"
            strokeWidth={2}
            fill="url(#revenueFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BookingVolumeBarChart({ data }: { data: TrendPoint[] }) {
  if (!data.length) {
    return (
      <div className="flex h-64 items-center justify-center rounded-[var(--radius-md)] border border-dashed border-line bg-canvas-2 text-[0.875rem] text-ink-500">
        No bookings recorded yet.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid
            stroke="#E3E8E5"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={AXIS_STYLE}
            axisLine={false}
            tickLine={false}
            dy={8}
          />
          <YAxis
            tick={AXIS_STYLE}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
            width={32}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={{ fill: "#f6f8f7" }}
            formatter={(value) => [Number(value), "Bookings"]}
          />
          <Bar dataKey="bookings" fill="#2f7460" radius={[4, 4, 0, 0]} maxBarSize={38} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  pending_confirmation: "#d79a6c",
  confirmed: "#2f7460",
  assigned: "#53907b",
  on_the_way: "#1c5b8f",
  arrived: "#1c5b8f",
  in_progress: "#174c3c",
  completed: "#16803c",
  cancelled: "#c62828",
};

export function StatusDonutChart({
  data,
}: {
  data: { name: string; value: number }[];
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  if (!total) {
    return (
      <div className="flex h-64 items-center justify-center rounded-[var(--radius-md)] border border-dashed border-line bg-canvas-2 text-[0.875rem] text-ink-500">
        No bookings to break down yet.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={58}
            outerRadius={88}
            paddingAngle={2}
            stroke="none"
          >
            {data.map((entry) => (
              <Cell
                key={entry.name}
                fill={STATUS_COLORS[entry.name] ?? "#8b978f"}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value, name) => [
              `${value} (${Math.round((Number(value) / total) * 100)}%)`,
              String(name).replace(/_/g, " "),
            ]}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
