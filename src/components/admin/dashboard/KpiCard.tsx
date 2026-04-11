import { useEffect, useState } from 'react';
import type { LucideIcon } from 'lucide-react';

export interface KpiCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: LucideIcon;
  color: string;
  trend?: number;
  loading?: boolean;
}

export default function KpiCard({ title, value, subtitle, icon: Icon, color, trend, loading }: KpiCardProps) {
  const [displayValue, setDisplayValue] = useState(typeof value === 'number' ? 0 : value);

  useEffect(() => {
    if (typeof value !== 'number') {
      setDisplayValue(value);
      return;
    }
    const num = Number(value);
    if (Number.isNaN(num)) return;
    const step = num / 24;
    let current = 0;
    const id = setInterval(() => {
      current += step;
      if (current >= num) {
        setDisplayValue(num);
        clearInterval(id);
      } else {
        setDisplayValue(Math.round(current * 10) / 10);
      }
    }, 40);
    return () => clearInterval(id);
  }, [value]);

  if (loading) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm animate-pulse">
        <div className="flex items-center gap-2">
          <div className="h-10 w-10 rounded-lg bg-gray-200" />
          <div className="h-4 w-24 rounded bg-gray-200" />
        </div>
        <div className="mt-4 h-8 w-20 rounded bg-gray-200" />
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm transition hover:shadow-md">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="rounded-lg p-2" style={{ backgroundColor: `${color}20` }}>
            <Icon className="h-5 w-5" style={{ color }} />
          </div>
          <span className="text-sm font-medium text-gray-600">{title}</span>
        </div>
        {trend !== undefined && (
          <span
            className={`flex items-center text-xs font-medium ${
              trend >= 0 ? 'text-green-600' : 'text-red-600'
            }`}
          >
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
        )}
      </div>
      <p className="mt-3 text-2xl font-bold text-gray-800">{displayValue}</p>
      {subtitle && <p className="mt-1 text-xs text-gray-500">{subtitle}</p>}
    </div>
  );
}
