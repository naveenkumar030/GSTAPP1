import { useState, useEffect } from 'react';
import { FileWarning, ShieldAlert, FileMinus, ArrowRight } from 'lucide-react';
import { reconApi } from '../services/api';

export default function Mismatch() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [partialMatches, setPartialMatches] = useState([]);
  const [missingInvoices, setMissingInvoices] = useState([]);

  useEffect(() => {
    const fetchMismatches = async () => {
      setLoading(true);
      setError('');
      try {
        const partialRes = await reconApi.getResults({ limit: 100, status: 'Partial' });
        const missingRes = await reconApi.getResults({ limit: 100, status: 'Missing' });
        
        setPartialMatches(partialRes.data || []);
        setMissingInvoices(missingRes.data || []);
      } catch (err) {
        console.error('Error fetching mismatches:', err);
        setError('Failed to load mismatch analysis data.');
      } finally {
        setLoading(false);
      }
    };
    fetchMismatches();
  }, []);

  const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(val || 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-140px)]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-140px)]">
        <div className="text-center">
          <ShieldAlert size={48} className="text-red-500 mx-auto mb-4" />
          <p className="text-[14px] font-semibold text-gray-900">{error}</p>
        </div>
      </div>
    );
  }

  if (partialMatches.length === 0 && missingInvoices.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-[26px] font-bold text-gray-900 tracking-tight">Mismatch Analysis</h1>
          <p className="text-[14px] text-gray-500 mt-1">Deep dive into partial and completely mismatched invoices.</p>
        </div>
        <div className="bg-white rounded-[14px] border border-gray-200 shadow-soft h-[500px] flex items-center justify-center flex-col text-center p-6">
          <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mb-4">
            <FileWarning size={32} className="text-green-500" />
          </div>
          <h2 className="text-[18px] font-semibold text-gray-900 mb-2">No Mismatches Found!</h2>
          <p className="text-[14px] text-gray-500 max-w-sm mb-6">Your Purchase Register perfectly aligns with the GSTR-2B filings.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-[26px] font-bold text-gray-900 tracking-tight">Mismatch Analysis</h1>
        <p className="text-[14px] text-gray-500 mt-1">
          Review discrepancies between your Purchase Register and the supplier-filed GSTR-2B data.
        </p>
      </div>

      {partialMatches.length > 0 && (
        <div className="bg-white rounded-[14px] border border-gray-200 shadow-soft overflow-hidden">
          <div className="p-5 border-b border-gray-200 flex items-center gap-3 bg-amber-50/30">
            <div className="p-2 bg-amber-100 rounded-lg">
              <FileWarning size={20} className="text-amber-600" />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-gray-900">Partial Matches ({partialMatches.length})</h2>
              <p className="text-[12px] text-gray-500">Invoices exist in both, but tax amounts differ.</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/50">
                  <th className="px-5 py-3 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider">Invoice / Supplier</th>
                  <th className="px-5 py-3 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider text-right">Your Record (PR)</th>
                  <th className="px-5 py-3 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider text-center"></th>
                  <th className="px-5 py-3 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider text-right">GSTR-2B</th>
                  <th className="px-5 py-3 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider text-right">Difference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {partialMatches.map((inv) => (
                  <tr key={inv.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="text-[13px] font-bold text-gray-900">{inv.id}</div>
                      <div className="text-[12px] text-gray-500">{inv.supplier}</div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="text-[13px] font-medium text-gray-900">{formatCurrency(inv.prTax)}</div>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <ArrowRight size={14} className="text-gray-300 inline-block" />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="text-[13px] font-medium text-gray-900">{formatCurrency(inv.g2bTax)}</div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-50 border border-amber-200 text-amber-700 text-[13px] font-bold">
                        {formatCurrency(inv.diff)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {missingInvoices.length > 0 && (
        <div className="bg-white rounded-[14px] border border-gray-200 shadow-soft overflow-hidden">
          <div className="p-5 border-b border-gray-200 flex items-center gap-3 bg-red-50/30">
            <div className="p-2 bg-red-100 rounded-lg">
              <FileMinus size={20} className="text-red-600" />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-gray-900">Missing in GSTR-2B ({missingInvoices.length})</h2>
              <p className="text-[12px] text-gray-500">Invoices you recorded, but your supplier failed to file.</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/50">
                  <th className="px-5 py-3 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider">Invoice / Supplier</th>
                  <th className="px-5 py-3 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-5 py-3 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider text-right">Expected Tax (PR)</th>
                  <th className="px-5 py-3 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider text-right">Risk Impact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {missingInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="text-[13px] font-bold text-gray-900">{inv.id}</div>
                      <div className="text-[12px] text-gray-500">{inv.supplier}</div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-[13px] text-gray-600">{inv.date || 'N/A'}</div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="text-[13px] font-medium text-gray-900">{formatCurrency(inv.prTax)}</div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-red-50 border border-red-200 text-red-700 text-[12px] font-bold">
                        Unclaimed ITC
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
