import { useState, useRef } from 'react';
import {
  UploadCloud, FileSpreadsheet, FileText, CheckCircle2,
  X, AlertCircle, Clock, ChevronRight, Trash2, Play,
} from 'lucide-react';
import { useToast } from '../components/Layout';
import { useReconProgress } from '../components/Layout';

const RECENT_UPLOADS = [
  { id: 1, name: 'Purchase_Register_Q1_2425.xlsx', type: 'pr',  size: '2.4 MB', status: 'success', time: '2 hours ago',     records: 12450 },
  { id: 2, name: 'GSTR2B_Apr2024.json',            type: 'g2b', size: '1.8 MB', status: 'success', time: '2 hours ago',     records: 11836 },
  { id: 3, name: 'Purchase_Register_Q4_2324.xlsx', type: 'pr',  size: '3.1 MB', status: 'success', time: '3 days ago',      records: 14210 },
  { id: 4, name: 'GSTR2B_Mar2024.json',            type: 'g2b', size: '2.2 MB', status: 'error',   time: '3 days ago',      records: 0 },
];

function UploadZone({ type, title, subtitle, accept, color, icon: Icon, bgColor, borderColor, hoverBorder }) {
  const [file, setFile]         = useState(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [done, setDone]         = useState(false);
  const inputRef = useRef(null);
  const addToast = useToast();

  const handleFile = (f) => {
    if (!f) return;
    setFile(f);
    setUploading(true);
    setProgress(0);
    setDone(false);
    let p = 0;
    const iv = setInterval(() => {
      p += Math.random() * 20 + 5;
      if (p >= 100) {
        clearInterval(iv);
        setProgress(100);
        setUploading(false);
        setDone(true);
        addToast({ type: 'success', title: 'Upload Complete', message: `${f.name} processed successfully.` });
      } else {
        setProgress(Math.min(p, 100));
      }
    }, 180);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleRemove = () => {
    setFile(null);
    setProgress(0);
    setDone(false);
    setUploading(false);
  };

  return (
    <div className="card p-6 flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 rounded-xl ${bgColor} flex items-center justify-center`}>
          <Icon size={18} className={color} />
        </div>
        <div>
          <h2 className="text-[15px] font-bold text-gray-900">{title}</h2>
          <p className="text-[11px] text-gray-500">{subtitle}</p>
        </div>
      </div>

      {!file ? (
        <div
          className={`dropzone p-8 flex flex-col items-center justify-center text-center min-h-[160px] ${dragging ? 'dragover' : ''}`}
          style={{ borderColor: dragging ? undefined : '#E2E8F0' }}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          aria-label={`Upload ${title}`}
          onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        >
          <div className={`w-12 h-12 ${bgColor} rounded-full flex items-center justify-center mb-3 transition-transform group-hover:scale-110`}>
            <UploadCloud size={22} className={color} />
          </div>
          <p className="text-[14px] font-semibold text-gray-900 mb-1">
            {dragging ? 'Drop file here' : 'Click to upload or drag & drop'}
          </p>
          <p className="text-[12px] text-gray-500">{accept} · Max 50 MB</p>
          <input
            ref={inputRef}
            type="file"
            className="hidden"
            onChange={(e) => handleFile(e.target.files[0])}
          />
        </div>
      ) : (
        <div className="border border-gray-200 rounded-xl p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className={`w-9 h-9 ${bgColor} rounded-lg flex items-center justify-center shrink-0`}>
                <FileSpreadsheet size={16} className={color} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold text-gray-900 truncate">{file.name}</p>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <button
              onClick={handleRemove}
              className="p-1.5 text-gray-400 hover:text-red-500 rounded transition-colors shrink-0"
              aria-label="Remove file"
            >
              <X size={14} />
            </button>
          </div>

          {/* Progress */}
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-gray-500">{uploading ? 'Uploading…' : done ? 'Complete' : 'Ready'}</span>
              <span className={`font-semibold ${done ? 'text-green-600' : 'text-blue-600'}`}>{Math.round(progress)}%</span>
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${done ? 'bg-green-500' : 'bg-blue-500'}`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {done && (
            <div className="flex items-center gap-2 text-[12px] text-green-700 font-medium">
              <CheckCircle2 size={14} />
              File validated and ready for processing
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Upload() {
  const openRecon = useReconProgress();
  const addToast  = useToast();

  const handleDelete = (id) => {
    addToast({ type: 'info', message: 'Upload record removed.' });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">

      {/* Page Intro */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="page-title">Data Upload</h1>
          <p className="text-[14px] text-gray-500 mt-1">
            Upload Purchase Register and GSTR-2B files for reconciliation processing.
          </p>
        </div>
      </div>

      {/* Upload Zones */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <UploadZone
          type="pr"
          title="Purchase Register"
          subtitle="Your internal purchase records"
          accept="Excel, CSV"
          icon={FileSpreadsheet}
          color="text-blue-600"
          bgColor="bg-blue-50"
          borderColor="border-blue-300"
          hoverBorder="hover:border-blue-500"
        />
        <UploadZone
          type="g2b"
          title="GSTR-2B Data"
          subtitle="Direct download from GST Portal"
          accept="JSON"
          icon={FileText}
          color="text-emerald-600"
          bgColor="bg-emerald-50"
          borderColor="border-emerald-300"
          hoverBorder="hover:border-emerald-500"
        />
      </div>

      {/* Processing Info */}
      <div className="card p-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center shrink-0">
              <Play size={16} className="text-blue-600" />
            </div>
            <div>
              <h3 className="text-[14px] font-bold text-gray-900">Ready to Reconcile</h3>
              <p className="text-[12px] text-gray-500 mt-0.5">
                Upload both files above, then run the reconciliation engine.
              </p>
            </div>
          </div>
          <button onClick={openRecon} className="btn-primary shrink-0">
            <Play size={14} />
            Process Files
          </button>
        </div>
      </div>

      {/* Recent Uploads */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-bold text-gray-900">Recent Uploads</h3>
            <p className="text-[12px] text-gray-500 mt-0.5">Last 7 days</p>
          </div>
          <button className="text-[12px] font-semibold text-blue-600 hover:text-blue-700">View All</button>
        </div>

        <div className="divide-y divide-gray-50">
          {RECENT_UPLOADS.map((upload) => (
            <div key={upload.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50/50 transition-colors group">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                upload.type === 'pr' ? 'bg-blue-50' : 'bg-emerald-50'
              }`}>
                {upload.type === 'pr'
                  ? <FileSpreadsheet size={15} className="text-blue-600" />
                  : <FileText size={15} className="text-emerald-600" />}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold text-gray-900 truncate">{upload.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[11px] text-gray-500">{upload.size}</span>
                  <span className="text-gray-300">·</span>
                  <span className="text-[11px] text-gray-500 flex items-center gap-1">
                    <Clock size={10} />
                    {upload.time}
                  </span>
                  {upload.records > 0 && (
                    <>
                      <span className="text-gray-300">·</span>
                      <span className="text-[11px] text-gray-500">{upload.records.toLocaleString('en-IN')} records</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                {upload.status === 'success' ? (
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
                    <CheckCircle2 size={11} />
                    Processed
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
                    <AlertCircle size={11} />
                    Failed
                  </span>
                )}
                <button
                  onClick={() => handleDelete(upload.id)}
                  className="p-1.5 text-gray-300 hover:text-red-500 rounded transition-colors opacity-0 group-hover:opacity-100"
                  aria-label="Delete upload"
                >
                  <Trash2 size={13} />
                </button>
                <ChevronRight size={14} className="text-gray-300" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Help Section */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
        <AlertCircle size={16} className="text-blue-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-[13px] font-semibold text-blue-900">Format Requirements</p>
          <p className="text-[12px] text-blue-700 mt-1">
            Purchase Register: Excel (.xlsx) or CSV with columns — Supplier Name, GSTIN, Invoice No., Date, Taxable Value, Tax Amount.
            <br />
            GSTR-2B: Standard JSON format as downloaded from the GST Portal (Section B2B only).
          </p>
        </div>
      </div>
    </div>
  );
}
