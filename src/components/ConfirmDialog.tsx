import React, { useEffect, useState } from 'react';
import { ClipboardCheck, MapPin, PackageMinus, X } from 'lucide-react';
import { CoilRecord } from '../types/coil';

interface WithdrawConfirmModalProps {
  record: CoilRecord | null;
  sheetTitle: string;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: (record: CoilRecord, withdrawNote: string) => void;
}

export const WithdrawConfirmModal: React.FC<WithdrawConfirmModalProps> = ({
  record,
  sheetTitle,
  isSubmitting,
  onCancel,
  onConfirm,
}) => {
  const [withdrawNote, setWithdrawNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (record) {
      setWithdrawNote(record.withdrawNote || '');
      setError('');
    }
  }, [record]);

  useEffect(() => {
    if (!record) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [record, isSubmitting, onCancel]);

  if (!record) return null;

  const isEditingNote = record.isWithdrawn;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = withdrawNote.trim();
    if (!cleaned) {
      setError('กรุณาระบุหมายเหตุว่านำคอยนี้ไปทำอะไร');
      return;
    }
    onConfirm(record, cleaned);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="withdraw-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <PackageMinus className="h-5 w-5" />
            </div>
            <div>
              <h3
                id="withdraw-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                {isEditingNote ? 'แก้ไขหมายเหตุการนำคอยออก' : 'บันทึกการนำคอยออก'}
              </h3>
              <p className="text-xs text-slate-500">
                ข้อมูลคอยจะยังคงอยู่ใน Google Sheet โดยบันทึกสถานะและหมายเหตุการใช้งาน
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4 px-6 py-5">
            <p className="text-sm text-slate-600">
              ตรวจสอบข้อมูลคอยสินค้าในแท็บ{' '}
              <span className="font-medium text-slate-900">{sheetTitle}</span> (แถวที่{' '}
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {record.rowIndex + 1}
              </span>
              ) และระบุเหตุผลหรือการใช้งานด้านล่าง
            </p>

            <dl className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">เลขคอย</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900">
                  {record.coilNo}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">ตำแหน่งจัดเก็บ</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-blue-700">
                  {record.location}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">ชื่อสินค้า</dt>
                <dd className="mt-0.5 text-sm font-medium text-slate-900">
                  {record.productName}
                </dd>
              </div>
            </dl>

            <div>
              <label
                htmlFor="withdraw-note-input"
                className="block text-sm font-medium text-slate-700"
              >
                หมายเหตุ (เอาไปทำอะไร) <span className="text-red-600">*</span>
              </label>
              <textarea
                id="withdraw-note-input"
                rows={3}
                value={withdrawNote}
                onChange={(e) => {
                  setWithdrawNote(e.target.value);
                  setError('');
                }}
                disabled={isSubmitting}
                autoFocus
                placeholder="เช่น เบิกไปตัดแผ่นงานลูกค้า ABC, ส่งเข้าไลน์ผลิตเครื่อง 2, ย้ายไปโรงงานสาขา 2"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
              />
              {error && (
                <p className="mt-1.5 text-sm font-medium text-red-600" role="alert">
                  {error}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-6 py-4">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-amber-700 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <ClipboardCheck className="h-4 w-4" />
              {isSubmitting
                ? 'กำลังบันทึก...'
                : isEditingNote
                  ? 'บันทึกการแก้ไขหมายเหตุ'
                  : 'ยืนยันนำคอยออก'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface EditCoilModalProps {
  record: CoilRecord | null;
  sheetTitle: string;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: (
    record: CoilRecord,
    updated: { productName: string; location: string }
  ) => void;
}

export const EditCoilModal: React.FC<EditCoilModalProps> = ({
  record,
  sheetTitle,
  isSubmitting,
  onCancel,
  onConfirm,
}) => {
  const [productName, setProductName] = useState('');
  const [location, setLocation] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (record) {
      setProductName(record.productName);
      setLocation(record.location);
      setError('');
    }
  }, [record]);

  useEffect(() => {
    if (!record) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [record, isSubmitting, onCancel]);

  if (!record) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim() || !location.trim()) {
      setError('กรุณากรอกชื่อสินค้าและตำแหน่งจัดเก็บให้ครบถ้วน');
      return;
    }
    onConfirm(record, {
      productName: productName.trim(),
      location: location.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h3
                id="edit-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                แก้ไขข้อมูล / ย้ายตำแหน่งจัดเก็บ
              </h3>
              <p className="text-xs text-slate-500">
                อัปเดตข้อมูลในแท็บ {sheetTitle} (แถวที่{' '}
                <span className="font-mono tabular-nums">{record.rowIndex + 1}</span>)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4 px-6 py-5">
            <div>
              <label className="block text-xs font-medium text-slate-500">
                เลขคอย
              </label>
              <div className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm font-semibold tabular-nums text-slate-700">
                {record.coilNo}
              </div>
            </div>

            <div>
              <label
                htmlFor="edit-product-name"
                className="block text-sm font-medium text-slate-700"
              >
                ชื่อสินค้า
              </label>
              <input
                id="edit-product-name"
                type="text"
                value={productName}
                onChange={(e) => {
                  setProductName(e.target.value);
                  setError('');
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
              />
            </div>

            <div>
              <label
                htmlFor="edit-location"
                className="block text-sm font-medium text-slate-700"
              >
                ตำแหน่งจัดเก็บใหม่
              </label>
              <input
                id="edit-location"
                type="text"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setError('');
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 transition-colors focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
              />
            </div>

            {error && (
              <p className="text-sm font-medium text-red-600" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-6 py-4">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isSubmitting ? 'กำลังบันทึก...' : 'ยืนยันอัปเดต Google Sheet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
