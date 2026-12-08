import React, { useState } from 'react';
import {
  CheckCircle2,
  FileImage,
  Receipt,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { createSampleReceiptDataUrl } from '../demoData';

interface ProofUploadModalProps {
  studentName: string;
  rollNo: string;
  departmentLabel: string;
  existingRemark: string;
  submitting: boolean;
  onSubmit: (payload: {
    transactionId: string;
    note: string;
    proofImage: string;
  }) => Promise<void>;
  onClose: () => void;
}

/**
 * Compresses an uploaded image file via HTML5 Canvas into a lightweight Base64
 * JPEG data URL so it stores safely inside Cloud Firestore documents.
 */
async function compressImageToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 640;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not initialize image canvas.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => reject(new Error('Invalid image file selected.'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export const ProofUploadModal: React.FC<ProofUploadModalProps> = ({
  studentName,
  rollNo,
  departmentLabel,
  existingRemark,
  submitting,
  onSubmit,
  onClose,
}) => {
  const [transactionId, setTransactionId] = useState('');
  const [note, setNote] = useState('Dues settled and receipt attached for re-verification.');
  const [proofImage, setProofImage] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setCompressing(true);
    try {
      const compressed = await compressImageToBase64(file);
      setProofImage(compressed);
    } catch (err) {
      setErrorMsg((err as Error).message || 'Could not process image.');
    } finally {
      setCompressing(false);
    }
  };

  const handleUseSampleReceipt = () => {
    const sampleTxn = `TXN-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;
    setTransactionId(sampleTxn);
    setNote('Paid pending dues online via University Portal. Sample receipt attached.');
    setProofImage(createSampleReceiptDataUrl(studentName, rollNo, sampleTxn));
    setErrorMsg('');
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transactionId.trim() && !proofImage) {
      setErrorMsg('Please upload a receipt image, enter a Transaction ID, or click "Use Sample Paid Receipt".');
      return;
    }
    await onSubmit({
      transactionId: transactionId.trim() || 'OFFLINE-COUNTER',
      note: note.trim() || 'Re-requested with proof.',
      proofImage,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Upload Proof &amp; Re-request Clearance
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Department: <strong>{departmentLabel}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {existingRemark && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800">
            <strong>Rejection Remark:</strong> {existingRemark}
          </div>
        )}

        {/* 1-Click Sample Receipt Button */}
        <div className="rounded-xl bg-indigo-50/80 border border-indigo-200 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-xs text-indigo-900">
            <p className="font-bold">Testing or Demoing Live?</p>
            <p className="text-indigo-700">Auto-attach a verified sample fee receipt in 1 click.</p>
          </div>
          <button
            type="button"
            onClick={handleUseSampleReceipt}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3.5 py-2 shadow-xs shrink-0 transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Use Sample Paid Receipt
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Transaction / Receipt Reference ID
            </label>
            <input
              type="text"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder="e.g., TXN-2026-84920"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Upload Fee Receipt / Proof Image (Auto-compressed)
            </label>
            <label className="cursor-pointer flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 p-4 transition-colors text-center">
              <Upload className="h-5 w-5 text-slate-400 mb-1" />
              <span className="text-xs font-semibold text-slate-700">
                {compressing ? 'Compressing image...' : 'Click to choose PNG / JPG receipt'}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          {proofImage && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Receipt Attached Ready for Upload
                </span>
                <button
                  type="button"
                  onClick={() => setProofImage('')}
                  className="text-rose-600 hover:underline text-[11px]"
                >
                  Remove
                </button>
              </div>
              <img
                src={proofImage}
                alt="Uploaded receipt preview"
                className="max-h-44 w-full object-contain rounded-lg border border-slate-200 bg-white"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Note to Department Admin
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {errorMsg && (
            <p className="text-xs font-semibold text-rose-600">{errorMsg}</p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || compressing}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm disabled:opacity-60"
            >
              <FileImage className="h-3.5 w-3.5" />
              {submitting ? 'Submitting Proof...' : 'Submit Proof & Re-request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ReceiptViewerModalProps {
  studentName: string;
  rollNo: string;
  departmentLabel: string;
  transactionId?: string;
  proofImage?: string;
  uploadedAt?: string;
  onClose: () => void;
}

/** Modal used by Admins and Students to inspect an uploaded fee/proof receipt. */
export const ReceiptViewerModal: React.FC<ReceiptViewerModalProps> = ({
  studentName,
  rollNo,
  departmentLabel,
  transactionId,
  proofImage,
  uploadedAt,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Uploaded Payment / Clearance Proof
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {studentName} ({rollNo}) · {departmentLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
          <div>
            <span className="text-slate-500 block">Transaction ID</span>
            <span className="font-mono font-bold text-indigo-700">
              {transactionId || 'Not specified'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Uploaded At</span>
            <span className="font-semibold text-slate-800">
              {uploadedAt ? new Date(uploadedAt).toLocaleString() : 'Recently'}
            </span>
          </div>
        </div>

        {proofImage ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2">
            <img
              src={proofImage}
              alt="Student payment proof"
              className="w-full max-h-80 object-contain rounded-lg bg-white"
            />
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
            No receipt image attached (Transaction ID only).
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2"
          >
            Close Viewer
          </button>
        </div>
      </div>
    </div>
  );
};
