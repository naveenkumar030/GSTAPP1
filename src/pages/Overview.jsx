import { useState, useEffect } from 'react';
import {
  CheckCircle2, AlertTriangle, XCircle, Network,
  TrendingUp, TrendingDown, ArrowRight, ShieldAlert,
  Play, Download, RefreshCw,
} from 'lucide-react';
import { useReconProgress } from '../components/Layout';
import { useToast } from '../components/Layout';
import { dashboardApi } from '../services/api';

// ── Severity badge styles ──────────────────────────────────────
const SEV_STYLES = {
  Critical: 'bg-red-100 text-red-700 border-red-200',
  High:     'bg-orange-100 text-orange-700 border-orange-200',
  Medium:   'bg-amber-100 text-amber-700 border-amber-200',
  Low:      'bg-green-100 text-green-700 border-green-200',
};

// ── Static KPI card config (values filled from API) ───────────
const KPI_CONFIG = [
  {
    id: 1, key: 'exact',
    title: 'Exact Matches',
    subtitle: (tax) => tax > 0 ? `₹${(tax / 1e7).toFixed(1)} Cr total tax` : 'No data yet',
    trend: '+12%', trendUp: true,
    icon: CheckCircle2,
    variant: 'kpi-success',
    iconBg: 'bg-green-100', iconColor: 'text-green-600',
    trendBg: 'bg-green-50', trendColor: 'text-green-700',
  },
  {
    id: 2, key: 'partial',
    title: 'Partial Matches',
    subtitle: (tax) => tax > 0 ? `₹${(tax / 1e5).toFixed(1)} L difference` : 'No data yet',
    trend: '-5%', trendUp: false,
    icon: AlertTriangle,
    variant: 'kpi-warning',
    iconBg: 'bg-amber-100', iconColor: 'text-amber-600',
    trendBg: 'bg-red-50', trendColor: 'text-red-700',
  },
  {
    id: 3, key: 'missing',
    title: 'Missing in GSTR-2B',
    subtitle: (tax) => tax > 0 ? `₹${(tax / 1e5).toFixed(1)} L ITC risk` : 'No data yet',
    trend: '+2%', trendUp: true,
    icon: XCircle,
    variant: 'kpi-danger',
    iconBg: 'bg-red-100', iconColor: 'text-red-600',
    trendBg: 'bg-red-50', trendColor: 'text-red-700',
  },
  {
    id: 4, key: 'duplicate',
    title: 'Duplicate Invoices',
    subtitle: () => 'Requires investigation',
    trend: null, trendUp: null,
    icon: Network,
    variant: 'kpi-fraud',
    iconBg: 'bg-violet-100', iconColor: 'text-violet-600',
    trendBg: 'bg-gray-100', trendColor: 'text-gray-600',
  },
];

const MISMATCH_DIST_CONFIG = [
  { key: 'exact',     label: 'Exact',     color: 'bg-green-500',  textColor: 'text-green-600' },
  { key: 'partial',   label: 'Partial',   color: 'bg-amber-500',  textColor: 'text-amber-600' },
  { key: 'missing',   label: 'Missing',   color: 'bg-red-500',    textColor: 'text-red-600' },
  { key: 'duplicate', label: 'Duplicate', color: 'bg-violet-500', textColor: 'text-violet-600' },
];

// ─────────────────────────────────────────────────────────────────────────────
export default function Overview() {
  const openRecon = useReconProgress();
  const addToast  = useToast();
  const [hoveredBar, setHoveredBar] = useState(null);

  // API data
  const [stats, setStats]   = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [trend, setTrend]   = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, alertsData, trendData] = await Promise.all([
        dashboardApi.getStats(),
        dashboardApi.getAlerts(),
        dashboardApi.getTrend(),
      ]);
      setStats(statsData);
      setAlerts(alertsData.alerts || []);
      setTrend(trendData.trend   || []);
    } catch (err) {
      // Non-blocking — page still renders with placeholders
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleExport = () => {
    addToast({ type: 'success', title: 'Export Started', message: 'Reconciliation report is being generated.' });
  };

  // Compute KPI values
  const total = stats?.total || 0;
  const getKpiValue = (key) => {
    if (!stats) return '—';
    return (stats[key]?.count ?? 0).toLocaleString('en-IN');
  };
  const getKpiSubtitle = (cfg) => {
    if (!stats) return 'Loading…';
    return cfg.subtitle(stats[cfg.key]?.tax ?? 0);
  };

  // Mismatch distribution percentages
  const getMismatchPct = (key) => {
    if (!stats || total === 0) return 0;
    return +((stats[key]?.count ?? 0) / total * 100).toFixed(1);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">

      {/* ── Page Intro ── */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="page-title">Reconciliation Overview</h1>
          <p className="text-[14px] text-gray-500 mt-1 max-w-xl">
            Monitor invoice matching, tax discrepancies, missing filings, duplicate invoices, and fraud risk.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={loadData} className="btn-secondary" title="Refresh data">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <button onClick={handleExport} className="btn-secondary">
            <Download size={14} />
            Export
          </button>
          <button onClick={openRecon} className="btn-primary">
            <Play size={14} />
            Run Reconciliation
          </button>
        </div>
      </div>

      {/* ── No Data Banner ── */}
      {!loading && stats && !stats.hasData && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
          <ShieldAlert size={16} className="text-blue-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-[13px] font-semibold text-blue-900">No reconciliation data yet</p>
            <p className="text-[12px] text-blue-700 mt-0.5">
              Go to <strong>Upload</strong> to submit your Purchase Register and GSTR-2B files, then click <strong>Run Reconciliation</strong>.
            </p>
          </div>
        </div>
      )}

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {KPI_CONFIG.map((kpi, i) => (
          <div
            key={kpi.id}
            className={`kpi-card ${kpi.variant} animate-fade-in-up`}
            style={{ animationDelay: `${i * 60}ms` }}
            role="button"
            tabIndex={0}
            aria-label={`${kpi.title}: ${getKpiValue(kpi.key)}`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${kpi.iconBg}`}>
                <kpi.icon size={18} className={kpi.iconColor} aria-hidden="true" />
              </div>
              {kpi.trend && (
                <div className={`flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-full ${kpi.trendBg} ${kpi.trendColor}`}>
                  {kpi.trendUp === true  && <TrendingUp  size={11} />}
                  {kpi.trendUp === false && <TrendingDown size={11} />}
                  {kpi.trend}
                </div>
              )}
              {!kpi.trend && (
                <div className="flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-full bg-gray-100 text-gray-500">
                  —
                </div>
              )}
            </div>

            {/* Sparkline */}
            <div className="flex items-end gap-0.5 h-6 mb-3 opacity-60">
              {[3,5,2,7,4,8,3,6,5,4].map((h, idx) => (
                <div key={idx} className={`flex-1 rounded-sm ${kpi.iconBg}`} style={{ height: `${h * 10}%` }} />
              ))}
            </div>

            <p className="text-[12px] font-medium text-gray-500 mb-1">{kpi.title}</p>
            <p className="card-metric">
              {loading ? (
                <span className="inline-block w-16 h-7 bg-gray-100 rounded animate-pulse" />
              ) : getKpiValue(kpi.key)}
            </p>
            <p className="text-[12px] text-gray-400 mt-1">{getKpiSubtitle(kpi)}</p>
          </div>
        ))}
      </div>

      {/* ── Intelligence Section ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Mismatch Distribution */}
        <div className="card p-5 flex flex-col animate-fade-in-up delay-150">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="section-title text-[15px]">Mismatch Distribution</h3>
              <p className="text-[12px] text-gray-500 mt-0.5">Current reconciliation cycle</p>
            </div>
            <span className="badge badge-blue">{total.toLocaleString('en-IN')}</span>
          </div>

          <div className="flex-1 flex flex-col gap-4">
            {MISMATCH_DIST_CONFIG.map((item) => {
              const pct = getMismatchPct(item.key);
              return (
                <div key={item.key}>
                  <div className="flex justify-between items-center mb-1.5">
                    <div className="flex items-center gap-2">
                      <div className={`w-2.5 h-2.5 rounded-full ${item.color}`} />
                      <span className="text-[13px] font-medium text-gray-700">{item.label}</span>
                    </div>
                    <span className={`text-[12px] font-bold ${item.textColor}`}>{pct}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.color} transition-all duration-700`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between">
            <p className="text-[12px] text-gray-500">
              {stats?.hasData ? 'From latest run' : 'Run reconciliation to see data'}
            </p>
            <button
              onClick={loadData}
              className="flex items-center gap-1 text-[12px] font-medium text-blue-600 cursor-pointer hover:text-blue-700"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>

        {/* Tax Risk Trend */}
        <div className="card p-5 flex flex-col animate-fade-in-up delay-225">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="section-title text-[15px]">Tax Risk Trend</h3>
              <p className="text-[12px] text-gray-500 mt-0.5">Risk % of invoices per run</p>
            </div>
            <button className="text-[12px] font-medium text-blue-600 hover:text-blue-700">FY 24-25</button>
          </div>

          <div className="flex-1 flex flex-col justify-end gap-2">
            <div className="flex items-end justify-between gap-1.5 h-36 pb-1">
              {trend.map((d, i) => (
                <div
                  key={i}
                  className="relative flex-1 flex flex-col items-center justify-end gap-0.5 cursor-pointer"
                  onMouseEnter={() => setHoveredBar(i)}
                  onMouseLeave={() => setHoveredBar(null)}
                >
                  {hoveredBar === i && (
                    <div className="absolute -top-9 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] font-medium px-2 py-1 rounded whitespace-nowrap z-10 pointer-events-none">
                      {d.risk}%
                    </div>
                  )}
                  <div
                    className={`w-full rounded-t-sm transition-all duration-200 ${
                      hoveredBar === i ? 'bg-blue-600' : d.risk > 70 ? 'bg-red-200' : 'bg-blue-100'
                    }`}
                    style={{ height: `${d.risk}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-between text-[10px] text-gray-400 px-0.5">
              {trend.map((d) => (
                <span key={d.month} className="flex-1 text-center">{d.month}</span>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-gray-100">
            <div className="flex items-center gap-4 text-[11px]">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-sm bg-blue-100" />
                <span className="text-gray-500">Normal</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-sm bg-red-200" />
                <span className="text-gray-500">Elevated</span>
              </div>
            </div>
          </div>
        </div>

        {/* High-Risk Alerts */}
        <div className="card p-5 flex flex-col animate-fade-in-up delay-300">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-red-100 rounded-lg flex items-center justify-center">
                <ShieldAlert size={14} className="text-red-600" />
              </div>
              <div>
                <h3 className="section-title text-[15px]">High-Risk Alerts</h3>
              </div>
            </div>
            <span className="badge badge-red">{alerts.length}</span>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 -mx-1 px-1">
            {loading && (
              <div className="space-y-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-16 bg-gray-50 rounded-xl animate-pulse" />
                ))}
              </div>
            )}
            {!loading && alerts.length === 0 && (
              <div className="py-8 text-center text-[12px] text-gray-400">
                {stats?.hasData
                  ? 'No high-risk alerts detected.'
                  : 'Run reconciliation to detect alerts.'}
              </div>
            )}
            {!loading && alerts.map((alert, idx) => (
              <div
                key={idx}
                className="p-3 border border-gray-100 rounded-xl hover:border-gray-200 hover:bg-gray-50/50 transition-all cursor-pointer group"
              >
                <div className="flex items-start justify-between mb-1.5">
                  <span className={`text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded border ${SEV_STYLES[alert.severity] || SEV_STYLES.Low}`}>
                    {alert.severity}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-gray-400">Score</span>
                    <span className={`text-[11px] font-bold ${
                      alert.score >= 80 ? 'text-red-600' :
                      alert.score >= 60 ? 'text-amber-600' :
                      'text-gray-600'
                    }`}>{alert.score}</span>
                  </div>
                </div>
                <p className="text-[12px] font-semibold text-gray-900 truncate">{alert.supplier}</p>
                <p className="text-[11px] text-gray-500 mt-0.5 truncate">{alert.reason}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-[10px] text-gray-400">{alert.time}</span>
                  <button className="text-[11px] font-semibold text-blue-600 flex items-center gap-1 hover:text-blue-700 opacity-0 group-hover:opacity-100 transition-opacity">
                    Investigate <ArrowRight size={10} className="group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 pt-3 border-t border-gray-100">
            <button className="btn-secondary w-full justify-center text-[12px]">
              View All Fraud Alerts
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
