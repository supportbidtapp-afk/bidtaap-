import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Download,
  Loader2,
  Monitor,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Tablet,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { AnalyticsSummary } from '../types/cms';

type RangeKey = 'today' | 'yesterday' | 'week' | 'month' | 'custom';
type ChartMode = 'composed' | 'area' | 'bar';

interface VisitorDashboardProps {
  authToken: string;
  onNotice?: (msg: string) => void;
}

const RANGE_TABS: { id: RangeKey; label: string }[] = [
  { id: 'today', label: 'আজ' },
  { id: 'yesterday', label: 'গতকাল' },
  { id: 'week', label: '৭ দিন' },
  { id: 'month', label: '৩০ দিন' },
  { id: 'custom', label: 'কাস্টম' },
];

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysAgoIsoDate(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

function formatNum(n: number): string {
  return new Intl.NumberFormat('en-US').format(Math.round(n));
}

function exportSeriesCsv(data: AnalyticsSummary) {
  const header = ['date', 'label', 'views', 'unique_visitors', 'post_views', 'page_views'];
  const rows = data.series.map((p) =>
    [
      p.date,
      `"${String(p.label).replace(/"/g, '""')}"`,
      p.views,
      p.uniqueVisitors,
      p.postViews,
      p.pageViews,
    ].join(',')
  );
  const csv = [header.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bidtaap-analytics-${data.range}-${data.startDate}-to-${data.endDate}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const DEVICE_COLORS = ['#F5C451', '#38BDF8', '#34D399'];

export function VisitorDashboard({ authToken, onNotice }: VisitorDashboardProps) {
  const [range, setRange] = useState<RangeKey>('week');
  const [customStart, setCustomStart] = useState<string>(daysAgoIsoDate(13));
  const [customEnd, setCustomEnd] = useState<string>(todayIsoDate());
  const [appliedCustom, setAppliedCustom] = useState<{ start: string; end: string }>({
    start: daysAgoIsoDate(13),
    end: todayIsoDate(),
  });
  const [chartMode, setChartMode] = useState<ChartMode>('composed');
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [resetting, setResetting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ range });
      if (range === 'custom') {
        params.set('start', appliedCustom.start);
        params.set('end', appliedCustom.end);
      }
      const res = await fetch(`/api/cms/analytics?${params.toString()}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || 'অ্যানালিটিক্স ডাটা লোড করা যায়নি।');
        return;
      }
      setData(json as AnalyticsSummary);
    } catch {
      setError('সার্ভারের সাথে সংযোগ করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [authToken, range, appliedCustom]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleApplyCustom = () => {
    if (!customStart || !customEnd) {
      setError('শুরুর এবং শেষের তারিখ নির্বাচন করুন।');
      return;
    }
    if (customStart > customEnd) {
      setError('শুরুর তারিখ শেষের তারিখের আগে হতে হবে।');
      return;
    }
    setError(null);
    setAppliedCustom({ start: customStart, end: customEnd });
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      const res = await fetch('/api/cms/analytics/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        setError('হিস্ট্রি রিসেট করা যায়নি।');
        return;
      }
      setConfirmReset(false);
      onNotice?.('ডেমো বেসলাইন রিসেট হয়েছে — এখন শুধু লাইভ ভিজিটর গণনা হবে');
      await loadAnalytics();
    } catch {
      setError('রিসেট করার সময় নেটওয়ার্ক সমস্যা হয়েছে।');
    } finally {
      setResetting(false);
    }
  };

  const insights = useMemo(() => {
    if (!data || data.series.length === 0) {
      return { peak: null, low: null, uniqueRatio: 0, postShare: 0 };
    }
    let peak = data.series[0];
    let low = data.series[0];
    for (const p of data.series) {
      if (p.views > peak.views) peak = p;
      if (p.views < low.views) low = p;
    }
    const uniqueRatio =
      data.totalViews > 0 ? Math.round((data.uniqueVisitors / data.totalViews) * 100) : 0;
    const totalContent = data.postViews + data.pageViews;
    const postShare = totalContent > 0 ? Math.round((data.postViews / totalContent) * 100) : 0;
    return { peak, low, uniqueRatio, postShare };
  }, [data]);

  const deviceChartData = useMemo(() => {
    if (!data) return [];
    return [
      { name: 'মোবাইল', value: data.devices.mobile },
      { name: 'ডেস্কটপ', value: data.devices.desktop },
      { name: 'ট্যাবলেট', value: data.devices.tablet },
    ];
  }, [data]);

  const deviceTotal = data
    ? data.devices.mobile + data.devices.desktop + data.devices.tablet
    : 0;
  const sourceTotal = data
    ? data.sources.search + data.sources.direct + data.sources.social + data.sources.referral
    : 0;
  const topPostMax = data?.topPosts[0]?.views || 1;

  const pct = (part: number, total: number) =>
    total > 0 ? Math.round((part / total) * 100) : 0;

  const growth = data?.growthPercent;
  const isPositiveGrowth = typeof growth === 'number' && growth >= 0;

  const rangeLabel =
    range === 'today'
      ? 'আজকের লাইভ ভিউ'
      : range === 'yesterday'
      ? 'গতকালের মোট ভিউ'
      : range === 'week'
      ? 'গত ৭ দিনের মোট ভিউ'
      : range === 'month'
      ? 'গত ৩০ দিনের মোট ভিউ'
      : 'নির্বাচিত সময়ের মোট ভিউ';

  return (
    <div className="space-y-5">
      {/* Asymmetric Hero Spotlight Panel */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div
          className="relative overflow-hidden rounded-2xl border border-[#2A3346] p-6 xl:col-span-7"
          style={{
            background:
              'radial-gradient(110% 120% at 0% 0%, rgba(245,196,81,0.14) 0%, rgba(18,23,34,1) 52%, rgba(13,17,26,1) 100%)',
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold text-[#F5C451]">
                <Activity className="h-3.5 w-3.5" />
                <span>{rangeLabel}</span>
              </p>
              <div className="mt-2.5 flex flex-wrap items-baseline gap-3">
                <span className="font-mono text-4xl font-bold tracking-tight tabular-nums text-[#F4F6FA] sm:text-5xl">
                  {data ? formatNum(data.totalViews) : '—'}
                </span>
                {data && typeof growth === 'number' && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-xs font-bold tabular-nums ${
                      isPositiveGrowth
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-rose-500/15 text-rose-300'
                    }`}
                  >
                    {isPositiveGrowth ? (
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowDownRight className="h-3.5 w-3.5" />
                    )}
                    {Math.abs(growth).toFixed(1)}%
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs text-[#9AA4B2]">
                {data ? (
                  <>
                    <span className="font-mono tabular-nums text-[#D4DBE6]">
                      {data.startDate} → {data.endDate}
                    </span>
                    <span> · ইউনিক ভিজিটর </span>
                    <span className="font-mono font-semibold tabular-nums text-[#38BDF8]">
                      {formatNum(data.uniqueVisitors)}
                    </span>
                    {data.isDemoSeeded && (
                      <span> · ডেমো বেসলাইনসহ</span>
                    )}
                  </>
                ) : (
                  'ভিজিটর পরিসংখ্যান লোড হচ্ছে...'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={loadAnalytics}
                disabled={loading}
                aria-label="রিফ্রেশ"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#2A3346] bg-[#0B0E14]/80 text-[#F4F6FA] hover:border-[#F5C451] hover:text-[#F5C451] disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => data && exportSeriesCsv(data)}
                disabled={!data || data.series.length === 0}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#2A3346] bg-[#0B0E14]/80 px-3 text-xs font-semibold text-[#F4F6FA] hover:border-[#F5C451] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
              {data?.isDemoSeeded &&
                (!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#2A3346] bg-[#0B0E14]/80 px-3 text-xs font-semibold text-[#9AA4B2] hover:border-rose-500/60 hover:text-rose-400"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    রিসেট
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={resetting}
                      onClick={handleResetDemo}
                      className="inline-flex h-9 items-center gap-1 rounded-lg bg-rose-600 px-3 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-60"
                    >
                      {resetting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      নিশ্চিত
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="inline-flex h-9 items-center rounded-lg border border-[#2A3346] bg-[#0B0E14] px-2.5 text-xs text-[#9AA4B2] hover:text-white"
                    >
                      বাতিল
                    </button>
                  </div>
                ))}
            </div>
          </div>

          {/* Inline Range Selector */}
          <div className="mt-5 flex flex-wrap items-center gap-1.5 border-t border-[#232B3A]/80 pt-4">
            {RANGE_TABS.map((tab) => {
              const active = range === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRange(tab.id)}
                  className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#F5C451] text-[#0B0E14]'
                      : 'border border-transparent bg-[#0B0E14]/60 text-[#9AA4B2] hover:border-[#2A3346] hover:text-[#F4F6FA]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive 2x2 Period Matrix (click any tile to filter!) */}
        <div className="grid grid-cols-2 gap-3 xl:col-span-5">
          {[
            { id: 'today' as const, label: 'আজ (Daily)', value: data?.todayViews ?? 0, hint: 'লাইভ দিন' },
            { id: 'yesterday' as const, label: 'গতকাল', value: data?.yesterdayViews ?? 0, hint: 'আগের দিন' },
            { id: 'week' as const, label: '৭ দিন (Weekly)', value: data?.weekViews ?? 0, hint: 'সাপ্তাহিক' },
            { id: 'month' as const, label: '৩০ দিন (Monthly)', value: data?.monthViews ?? 0, hint: 'মাসিক' },
          ].map((tile) => {
            const active = range === tile.id;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => setRange(tile.id)}
                className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-colors ${
                  active
                    ? 'border-[#F5C451] bg-[#161C29]'
                    : 'border-[#232B3A] bg-[#111621] hover:border-[#344058]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#9AA4B2]">{tile.label}</span>
                  <TrendingUp
                    className={`h-3.5 w-3.5 ${active ? 'text-[#F5C451]' : 'text-[#526079]'}`}
                  />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#F4F6FA]">
                  {data ? formatNum(tile.value) : '—'}
                </p>
                <span className="mt-1 text-[11px] text-[#7D899E]">{tile.hint}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Date Picker Strip */}
      {range === 'custom' && (
        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[#F5C451]/40 bg-[#121722] p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#F5C451]">
            <Calendar className="h-4 w-4" />
            কাস্টম তারিখ সীমা নির্বাচন
          </div>
          <label className="text-xs text-[#9AA4B2]">
            শুরুর তারিখ
            <input
              type="date"
              value={customStart}
              max={todayIsoDate()}
              onChange={(e) => setCustomStart(e.target.value)}
              className="mt-1 block h-9 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
            />
          </label>
          <label className="text-xs text-[#9AA4B2]">
            শেষের তারিখ
            <input
              type="date"
              value={customEnd}
              max={todayIsoDate()}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="mt-1 block h-9 rounded-lg border border-[#232B3A] bg-[#0B0E14] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#F5C451] focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={handleApplyCustom}
            className="h-9 rounded-lg bg-[#F5C451] px-4 text-xs font-bold text-[#0B0E14] hover:brightness-95"
          >
            প্রয়োগ করুন
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Dynamic Insights Ribbon */}
      {data && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-[#232B3A] bg-[#111621] px-4 py-3.5">
            <p className="text-[11px] text-[#9AA4B2]">সর্বোচ্চ ভিজিটের দিন</p>
            <p className="mt-1 font-mono text-sm font-bold tabular-nums text-[#F5C451]">
              {insights.peak ? `${insights.peak.label} · ${formatNum(insights.peak.views)}` : '—'}
            </p>
          </div>
          <div className="rounded-xl border border-[#232B3A] bg-[#111621] px-4 py-3.5">
            <p className="text-[11px] text-[#9AA4B2]">গড় দৈনিক ভিউ</p>
            <p className="mt-1 font-mono text-sm font-bold tabular-nums text-[#F4F6FA]">
              {formatNum(data.avgViewsPerDay)} / দিন
            </p>
          </div>
          <div className="rounded-xl border border-[#232B3A] bg-[#111621] px-4 py-3.5">
            <p className="text-[11px] text-[#9AA4B2]">ইউনিক ভিজিটর অনুপাত</p>
            <p className="mt-1 font-mono text-sm font-bold tabular-nums text-[#38BDF8]">
              {insights.uniqueRatio}%
            </p>
          </div>
          <div className="rounded-xl border border-[#232B3A] bg-[#111621] px-4 py-3.5">
            <p className="text-[11px] text-[#9AA4B2]">পোস্ট পাঠের অংশ</p>
            <p className="mt-1 font-mono text-sm font-bold tabular-nums text-emerald-400">
              {insights.postShare}% · {formatNum(data.postViews)} ভিউ
            </p>
          </div>
        </div>
      )}

      {/* Main Analytics Chart with Composed / Area / Bar Switcher & Average ReferenceLine */}
      <div className="rounded-2xl border border-[#232B3A] bg-[#111621] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#F4F6FA]">ভিজিটর ট্রেন্ড ও গড় তুলনা</h3>
            <div className="mt-1 flex flex-wrap items-center gap-4 text-[11px] text-[#9AA4B2]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#F5C451]" />
                মোট ভিউ
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#38BDF8]" />
                ইউনিক ভিজিটর
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-3 bg-emerald-400" />
                গড় রেখা
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-[#232B3A] bg-[#0B0E14] p-1">
            {(
              [
                { id: 'composed', label: 'হাইব্রিড' },
                { id: 'area', label: 'এরিয়া' },
                { id: 'bar', label: 'বার' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setChartMode(m.id)}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  chartMode === m.id
                    ? 'bg-[#1D2536] text-[#F5C451]'
                    : 'text-[#9AA4B2] hover:text-[#F4F6FA]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {loading && !data ? (
          <div className="flex h-72 items-center justify-center text-sm text-[#9AA4B2]">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#F5C451]" />
            চার্ট লোড হচ্ছে...
          </div>
        ) : data && data.series.length > 0 ? (
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartMode === 'composed' ? (
                <ComposedChart data={data.series} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="btHeroArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F5C451" stopOpacity={0.34} />
                      <stop offset="95%" stopColor="#F5C451" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#232B3A" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#9AA4B2', fontSize: 11 }}
                    axisLine={{ stroke: '#232B3A' }}
                    tickLine={false}
                  />
                  <YAxis tick={{ fill: '#9AA4B2', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <ReferenceLine
                    y={data.avgViewsPerDay}
                    stroke="#34D399"
                    strokeDasharray="4 4"
                    strokeOpacity={0.75}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A0D13',
                      border: '1px solid #2A3346',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#F4F6FA',
                    }}
                    labelStyle={{ color: '#F5C451', fontWeight: 700, marginBottom: '4px' }}
                    formatter={(val: unknown, name: unknown) => {
                      const n = typeof val === 'number' ? formatNum(val) : String(val);
                      if (name === 'views') return [n, 'মোট ভিউ'];
                      if (name === 'uniqueVisitors') return [n, 'ইউনিক ভিজিটর'];
                      return [n, String(name)];
                    }}
                  />
                  <Bar
                    dataKey="uniqueVisitors"
                    fill="#38BDF8"
                    fillOpacity={0.65}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  />
                  <Area
                    type="monotone"
                    dataKey="views"
                    stroke="#F5C451"
                    strokeWidth={2.2}
                    fillOpacity={1}
                    fill="url(#btHeroArea)"
                  />
                </ComposedChart>
              ) : chartMode === 'area' ? (
                <AreaChart data={data.series} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="btViewsGrad2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F5C451" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#F5C451" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="btUniqueGrad2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#232B3A" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#9AA4B2', fontSize: 11 }}
                    axisLine={{ stroke: '#232B3A' }}
                    tickLine={false}
                  />
                  <YAxis tick={{ fill: '#9AA4B2', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <ReferenceLine
                    y={data.avgViewsPerDay}
                    stroke="#34D399"
                    strokeDasharray="4 4"
                    strokeOpacity={0.75}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A0D13',
                      border: '1px solid #2A3346',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#F4F6FA',
                    }}
                    labelStyle={{ color: '#F5C451', fontWeight: 700, marginBottom: '4px' }}
                    formatter={(val: unknown, name: unknown) => {
                      const n = typeof val === 'number' ? formatNum(val) : String(val);
                      if (name === 'views') return [n, 'মোট ভিউ'];
                      if (name === 'uniqueVisitors') return [n, 'ইউনিক ভিজিটর'];
                      return [n, String(name)];
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="views"
                    stroke="#F5C451"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#btViewsGrad2)"
                  />
                  <Area
                    type="monotone"
                    dataKey="uniqueVisitors"
                    stroke="#38BDF8"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#btUniqueGrad2)"
                  />
                </AreaChart>
              ) : (
                <BarChart data={data.series} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="#232B3A" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#9AA4B2', fontSize: 11 }}
                    axisLine={{ stroke: '#232B3A' }}
                    tickLine={false}
                  />
                  <YAxis tick={{ fill: '#9AA4B2', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <ReferenceLine
                    y={data.avgViewsPerDay}
                    stroke="#34D399"
                    strokeDasharray="4 4"
                    strokeOpacity={0.75}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A0D13',
                      border: '1px solid #2A3346',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#F4F6FA',
                    }}
                    labelStyle={{ color: '#F5C451', fontWeight: 700, marginBottom: '4px' }}
                    formatter={(val: unknown, name: unknown) => {
                      const n = typeof val === 'number' ? formatNum(val) : String(val);
                      if (name === 'views') return [n, 'মোট ভিউ'];
                      if (name === 'uniqueVisitors') return [n, 'ইউনিক ভিজিটর'];
                      return [n, String(name)];
                    }}
                  />
                  <Bar dataKey="views" fill="#F5C451" radius={[4, 4, 0, 0]} maxBarSize={34} />
                  <Bar dataKey="uniqueVisitors" fill="#38BDF8" radius={[4, 4, 0, 0]} maxBarSize={34} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-60 items-center justify-center rounded-lg border border-dashed border-[#232B3A] text-sm text-[#9AA4B2]">
            এই সময়সীমায় এখনো কোনো ভিজিটর তথ্য রেকর্ড হয়নি।
          </div>
        )}
      </div>

      {/* Executive Lower Grid: Leaderboard + Device Donut + Traffic Sources */}
      {data && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          {/* Top Posts & Pages Leaderboard with proportional visual bars */}
          <div className="rounded-2xl border border-[#232B3A] bg-[#111621] p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#F4F6FA]">সর্বাধিক পঠিত আর্টিকেল লিডারবোর্ড</h3>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-[#9AA4B2]">
                <Users className="h-3.5 w-3.5 text-[#F5C451]" />
                {data.topPosts.length} পোস্ট
              </span>
            </div>

            <div className="space-y-2.5">
              {data.topPosts.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#9AA4B2]">কোনো পোস্ট পাওয়া যায়নি</p>
              ) : (
                data.topPosts.map((post, idx) => {
                  const widthPct = Math.max(6, Math.round((post.views / topPostMax) * 100));
                  return (
                    <div
                      key={post.id}
                      className="relative overflow-hidden rounded-xl border border-[#232B3A] bg-[#0B0E14] px-3.5 py-2.5"
                    >
                      <div
                        className="pointer-events-none absolute inset-y-0 left-0 bg-[#F5C451]/[0.08]"
                        style={{ width: `${widthPct}%` }}
                      />
                      <div className="relative flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="w-5 shrink-0 font-mono text-xs font-bold tabular-nums text-[#F5C451]">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#F4F6FA]">
                              {post.title}
                            </p>
                            <p className="text-[11px] text-[#7D899E]">
                              {post.category || 'সাধারণ'}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#F5C451]">
                          {formatNum(post.views)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {data.topPages.length > 0 && (
              <div className="mt-5 border-t border-[#232B3A] pt-4">
                <h4 className="mb-2.5 text-xs font-bold text-[#9AA4B2]">শীর্ষ পেজসমূহ</h4>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {data.topPages.map((pg) => (
                    <div
                      key={pg.id}
                      className="flex items-center justify-between rounded-lg border border-[#232B3A]/80 bg-[#0B0E14] px-3 py-2 text-xs"
                    >
                      <span className="truncate pr-2 text-[#D4DBE6]">{pg.title}</span>
                      <span className="font-mono tabular-nums text-[#9AA4B2]">
                        {formatNum(pg.views)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Device Donut Chart + Traffic Source Bars */}
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#232B3A] bg-[#111621] p-5">
              <h3 className="mb-3 text-sm font-bold text-[#F4F6FA]">ডিভাইস বিভাজন</h3>
              <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[150px_1fr]">
                <div className="relative mx-auto h-[150px] w-[150px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={deviceTotal > 0 ? deviceChartData : [{ name: 'কোনো ডাটা নেই', value: 1 }]}
                        dataKey="value"
                        cx="50%"
                        cy="50%"
                        innerRadius={48}
                        outerRadius={68}
                        paddingAngle={deviceTotal > 0 ? 3 : 0}
                        stroke="none"
                      >
                        {deviceTotal > 0 ? (
                          deviceChartData.map((entry, idx) => (
                            <Cell key={entry.name} fill={DEVICE_COLORS[idx % DEVICE_COLORS.length]} />
                          ))
                        ) : (
                          <Cell fill="#232B3A" />
                        )}
                      </Pie>
                      {deviceTotal > 0 && (
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0A0D13',
                            border: '1px solid #2A3346',
                            borderRadius: '8px',
                            fontSize: '12px',
                            color: '#F4F6FA',
                          }}
                        />
                      )}
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono text-sm font-bold tabular-nums text-[#F4F6FA]">
                      {formatNum(deviceTotal)}
                    </span>
                    <span className="text-[10px] text-[#7D899E]">মোট ভিজিট</span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {[
                    { label: 'মোবাইল', value: data.devices.mobile, icon: Smartphone, color: '#F5C451' },
                    { label: 'ডেস্কটপ', value: data.devices.desktop, icon: Monitor, color: '#38BDF8' },
                    { label: 'ট্যাবলেট', value: data.devices.tablet, icon: Tablet, color: '#34D399' },
                  ].map((item) => {
                    const p = pct(item.value, deviceTotal);
                    const Icon = item.icon;
                    return (
                      <div key={item.label} className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-2 text-[#D4DBE6]">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          <Icon className="h-3.5 w-3.5 text-[#7D899E]" />
                          {item.label}
                        </span>
                        <span className="font-mono tabular-nums text-[#F4F6FA]">
                          {p}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#232B3A] bg-[#111621] p-5">
              <h3 className="mb-3.5 text-sm font-bold text-[#F4F6FA]">ট্রাফিক সোর্স (Source)</h3>
              <div className="space-y-3">
                {[
                  { label: 'সার্চ ইঞ্জিন (Google / AI)', value: data.sources.search, color: '#F5C451' },
                  { label: 'ডাইরেক্ট ভিজিট', value: data.sources.direct, color: '#38BDF8' },
                  { label: 'সোশ্যাল মিডিয়া', value: data.sources.social, color: '#34D399' },
                  { label: 'রেফারেল ও অন্যান্য', value: data.sources.referral, color: '#A78BFA' },
                ].map((item) => {
                  const p = pct(item.value, sourceTotal);
                  return (
                    <div key={item.label}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="text-[#D4DBE6]">{item.label}</span>
                        <span className="font-mono tabular-nums text-[#9AA4B2]">
                          {formatNum(item.value)} · {p}%
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#0B0E14]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${p}%`, backgroundColor: item.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
