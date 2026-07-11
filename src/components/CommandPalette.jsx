/**
 * CommandPalette — ⌘K global search overlay
 *
 * Features:
 *  - Keyboard shortcut ⌘K / Ctrl+K to open/close
 *  - Instant static navigation results (pages, actions)
 *  - Live debounced search against reconciliation API (suppliers / invoices / GSTINs)
 *  - Full keyboard navigation (↑ ↓ Enter Esc)
 *  - Categorised result groups with icons
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, X, ArrowRight, LayoutDashboard, Upload, GitMerge,
  AlertTriangle, Network, FileBarChart2, ClipboardList,
  ShieldAlert, Settings, Loader2, FileWarning, FileMinus,
  CheckCircle2, XCircle, Hash, ChevronRight,
} from 'lucide-react';
import { reconApi } from '../services/api';

// ── Static navigation items ───────────────────────────────────────────────────
const NAV_ITEMS = [
  { id: 'n-overview',       label: 'Overview',          desc: 'Dashboard & KPIs',              icon: LayoutDashboard, path: '/dashboard',                  group: 'Pages'       },
  { id: 'n-upload',         label: 'Data Upload',        desc: 'Upload PR & GSTR-2B files',     icon: Upload,          path: '/dashboard/upload',           group: 'Pages'       },
  { id: 'n-recon',          label: 'Reconciliation',    desc: 'Invoice matching table',         icon: GitMerge,        path: '/dashboard/reconciliation',   group: 'Pages'       },
  { id: 'n-mismatch',       label: 'Mismatch Analysis', desc: 'Partial & missing invoices',    icon: FileWarning,     path: '/dashboard/mismatch',         group: 'Pages'       },
  { id: 'n-fraud',          label: 'Fraud Detection',   desc: 'Risk scoring & flagged entities',icon: ShieldAlert,     path: '/dashboard/fraud',            group: 'Pages'       },
  { id: 'n-graph',          label: 'Graph Explorer',    desc: 'Supplier network map',           icon: Network,         path: '/dashboard/graph',            group: 'Pages'       },
  { id: 'n-cases',          label: 'Fraud Cases',       desc: 'Open investigation cases',       icon: ClipboardList,   path: '/dashboard/cases',            group: 'Pages'       },
  { id: 'n-reports',        label: 'Reports',           desc: 'GST compliance reports',         icon: FileBarChart2,   path: '/dashboard/reports',          group: 'Pages'       },
  { id: 'n-audit',          label: 'Audit Trail',       desc: 'Activity log',                  icon: ClipboardList,   path: '/dashboard/audit',            group: 'Pages'       },
  { id: 'n-settings',       label: 'Settings',          desc: 'Account & preferences',          icon: Settings,        path: '/dashboard/settings',         group: 'Pages'       },
];

const STATUS_ICON = {
  Exact:     { icon: CheckCircle2, cls: 'text-green-600'  },
  Partial:   { icon: AlertTriangle,cls: 'text-amber-600'  },
  Missing:   { icon: XCircle,      cls: 'text-red-600'    },
  Duplicate: { icon: FileWarning,  cls: 'text-violet-600' },
};

// ── Highlight matching substring ──────────────────────────────────────────────
function Highlight({ text = '', query = '' }) {
  if (!query.trim()) return <span>{text}</span>;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <span>{text}</span>;
  return (
    <span>
      {text.slice(0, idx)}
      <mark className="bg-yellow-100 text-yellow-900 rounded-[2px] px-[1px] not-italic font-bold">
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </span>
  );
}

// ── Result row ────────────────────────────────────────────────────────────────
function ResultRow({ item, active, onSelect, query }) {
  const Icon = item.icon;
  const ref  = useRef(null);

  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  return (
    <button
      ref={ref}
      onMouseDown={(e) => { e.preventDefault(); onSelect(item); }}
      className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors rounded-lg mx-1 my-0.5 group
        ${active ? 'bg-blue-50 text-blue-900' : 'text-gray-700 hover:bg-gray-50'}`}
      style={{ width: 'calc(100% - 8px)' }}
    >
      {/* Icon */}
      <div className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-colors
        ${active ? 'bg-blue-100' : 'bg-gray-100 group-hover:bg-gray-200'}`}
      >
        <Icon size={15} className={active ? 'text-blue-600' : item.iconCls || 'text-gray-500'} />
      </div>

      {/* Text */}
      <div className="flex-1 min-w-0">
        <p className={`text-[13px] font-semibold truncate ${active ? 'text-blue-900' : 'text-gray-900'}`}>
          {query ? <Highlight text={item.label} query={query} /> : item.label}
        </p>
        {item.desc && (
          <p className="text-[11px] text-gray-400 truncate">
            {query ? <Highlight text={item.desc} query={query} /> : item.desc}
          </p>
        )}
      </div>

      {/* Badge / tag */}
      {item.badge && (
        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${item.badgeCls ?? 'bg-gray-100 text-gray-500 border-gray-200'}`}>
          {item.badge}
        </span>
      )}

      {/* Arrow */}
      <ChevronRight size={14} className={`shrink-0 transition-colors ${active ? 'text-blue-400' : 'text-gray-300 group-hover:text-gray-500'}`} />
    </button>
  );
}

// ── Group header ──────────────────────────────────────────────────────────────
function GroupLabel({ label }) {
  return (
    <div className="px-5 pt-3 pb-1">
      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{label}</span>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery]         = useState('');
  const [apiResults, setApiResults] = useState([]);
  const [loading, setLoading]     = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);
  const debounceRef = useRef(null);

  // Focus input when opening
  useEffect(() => {
    if (open) {
      setQuery('');
      setApiResults([]);
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  // Debounced API search
  const doSearch = useCallback(async (q) => {
    if (!q.trim() || q.length < 2) {
      setApiResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await reconApi.getResults({ limit: 20, search: q });
      const items = (res.results || res.data || []).map((r) => {
        const si = STATUS_ICON[r.status] ?? STATUS_ICON.Partial;
        const formatINR = (v) =>
          v != null
            ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v)
            : '—';
        return {
          id:      `api-${r.id}-${r.gstin}`,
          label:   r.id || r.supplier,
          desc:    `${r.supplier} · ${r.gstin} · ${formatINR(r.prTax)}`,
          icon:    si.icon,
          iconCls: si.cls,
          badge:   r.status,
          badgeCls: r.status === 'Exact'     ? 'bg-green-50 text-green-700 border-green-200'  :
                    r.status === 'Partial'   ? 'bg-amber-50 text-amber-700 border-amber-200'  :
                    r.status === 'Missing'   ? 'bg-red-50 text-red-700 border-red-200'        :
                    'bg-violet-50 text-violet-700 border-violet-200',
          path:    '/dashboard/reconciliation',
          group:   'Invoices',
        };
      });
      setApiResults(items);
    } catch {
      setApiResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (query.length >= 2) {
      setLoading(true);
      debounceRef.current = setTimeout(() => doSearch(query), 300);
    } else {
      setApiResults([]);
      setLoading(false);
    }
    return () => clearTimeout(debounceRef.current);
  }, [query, doSearch]);

  // Filtered nav items
  const filteredNav = query.trim()
    ? NAV_ITEMS.filter(
        (n) =>
          n.label.toLowerCase().includes(query.toLowerCase()) ||
          n.desc.toLowerCase().includes(query.toLowerCase())
      )
    : NAV_ITEMS;

  // Build flat result list for keyboard nav
  const allResults = [
    ...(query.trim() ? [] : []),       // no group header items in the flat array
    ...filteredNav,
    ...apiResults,
  ];

  // Reset active index when results change
  useEffect(() => { setActiveIdx(0); }, [query, apiResults.length]);

  const handleSelect = (item) => {
    navigate(item.path);
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, allResults.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (allResults[activeIdx]) handleSelect(allResults[activeIdx]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!open) return null;

  const hasNavResults = filteredNav.length > 0;
  const hasApiResults = apiResults.length > 0;
  const hasAny        = hasNavResults || hasApiResults;

  // offset for active index into api results (after nav)
  const navLen = filteredNav.length;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm animate-fade-in"
        onMouseDown={onClose}
      />

      {/* Palette panel */}
      <div
        className="fixed top-[15%] left-1/2 -translate-x-1/2 z-50 w-full max-w-[600px] mx-4"
        style={{ maxHeight: '70vh' }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col animate-scale-in">

          {/* Search input */}
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-100">
            {loading
              ? <Loader2 size={17} className="text-blue-500 animate-spin shrink-0" />
              : <Search size={17} className="text-gray-400 shrink-0" />
            }
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search pages, suppliers, invoices, GSTINs…"
              className="flex-1 bg-transparent text-[14px] text-gray-900 placeholder-gray-400 outline-none"
              autoComplete="off"
              spellCheck={false}
            />
            <div className="flex items-center gap-2 shrink-0">
              {query && (
                <button onClick={() => setQuery('')} className="text-gray-400 hover:text-gray-700 transition-colors">
                  <X size={15} />
                </button>
              )}
              <kbd className="text-[10px] font-medium text-gray-400 bg-gray-100 border border-gray-200 px-1.5 py-0.5 rounded font-mono">
                Esc
              </kbd>
            </div>
          </div>

          {/* Results */}
          <div className="overflow-y-auto flex-1" style={{ maxHeight: 'calc(70vh - 60px)' }}>

            {/* Empty + no-query: show all nav */}
            {!query.trim() && (
              <>
                <GroupLabel label="Quick Navigation" />
                {NAV_ITEMS.map((item, i) => (
                  <ResultRow
                    key={item.id} item={item} query=""
                    active={activeIdx === i}
                    onSelect={handleSelect}
                  />
                ))}
                <div className="px-4 py-3 text-[11px] text-gray-400 text-center border-t border-gray-100 mt-1">
                  Type to search suppliers, invoices, or GSTINs…
                </div>
              </>
            )}

            {/* With query */}
            {query.trim() && (
              <>
                {/* Pages */}
                {hasNavResults && (
                  <>
                    <GroupLabel label="Pages" />
                    {filteredNav.map((item, i) => (
                      <ResultRow
                        key={item.id} item={item} query={query}
                        active={activeIdx === i}
                        onSelect={handleSelect}
                      />
                    ))}
                  </>
                )}

                {/* API invoices */}
                {hasApiResults && (
                  <>
                    <GroupLabel label={`Invoices & Suppliers (${apiResults.length})`} />
                    {apiResults.map((item, i) => (
                      <ResultRow
                        key={item.id} item={item} query={query}
                        active={activeIdx === navLen + i}
                        onSelect={handleSelect}
                      />
                    ))}
                  </>
                )}

                {/* Loading state */}
                {loading && !hasApiResults && (
                  <div className="flex items-center justify-center gap-2 py-8 text-gray-400 text-[13px]">
                    <Loader2 size={14} className="animate-spin" />
                    Searching invoices…
                  </div>
                )}

                {/* No results */}
                {!loading && !hasAny && (
                  <div className="flex flex-col items-center justify-center py-12 text-center gap-2">
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                      <Search size={18} className="text-gray-400" />
                    </div>
                    <p className="text-[13px] font-semibold text-gray-900">No results for "{query}"</p>
                    <p className="text-[12px] text-gray-500">Try searching by GSTIN, invoice number, or supplier name.</p>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer hint */}
          <div className="flex items-center justify-between px-4 py-2 border-t border-gray-100 bg-gray-50/60">
            <div className="flex items-center gap-3 text-[11px] text-gray-400">
              <span className="flex items-center gap-1">
                <kbd className="bg-white border border-gray-200 rounded px-1 py-0.5 font-mono text-[10px]">↑</kbd>
                <kbd className="bg-white border border-gray-200 rounded px-1 py-0.5 font-mono text-[10px]">↓</kbd>
                Navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd className="bg-white border border-gray-200 rounded px-1 py-0.5 font-mono text-[10px]">↵</kbd>
                Open
              </span>
              <span className="flex items-center gap-1">
                <kbd className="bg-white border border-gray-200 rounded px-1.5 py-0.5 font-mono text-[10px]">Esc</kbd>
                Close
              </span>
            </div>
            <span className="text-[10px] text-gray-400">GST ReconGraph</span>
          </div>
        </div>
      </div>
    </>
  );
}
