import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { CoilRecord, NewCoilInput } from '../types/coil';

interface CoilEntryFormProps {
  records: CoilRecord[];
  isSubmitting: boolean;
  onAddCoil: (input: NewCoilInput) => Promise<boolean>;
  onSelectExistingCoil: (coilNo: string) => void;
}

export const CoilEntryForm: React.FC<CoilEntryFormProps> = ({
  records,
  isSubmitting,
  onAddCoil,
  onSelectExistingCoil,
}) => {
  const [coilNo, setCoilNo] = useState('');
  const [productName, setProductName] = useState('');
  const [location, setLocation] = useState('');
  const [validationError, setValidationError] = useState('');

  const duplicateRecord = useMemo(() => {
    const trimmed = coilNo.trim().toLowerCase();
    if (!trimmed) return null;
    return records.find((r) => r.coilNo.toLowerCase() === trimmed) ?? null;
  }, [coilNo, records]);

  const recentLocations = useMemo(() => {
    const unique = new Set<string>();
    for (let i = records.length - 1; i >= 0; i--) {
      const loc = records[i].location.trim();
      if (loc) unique.add(loc);
      if (unique.size >= 6) break;
    }
    return Array.from(unique);
  }, [records]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanCoil = coilNo.trim();
    const cleanProduct = productName.trim();
    const cleanLocation = location.trim();

    if (!cleanCoil || !cleanProduct || !cleanLocation) {
      setValidationError('กรุณากรอกเลขคอย ชื่อสินค้า และตำแหน่งจัดเก็บให้ครบถ้วน');
      return;
    }

    if (duplicateRecord) {
      setValidationError(
        duplicateRecord.isWithdrawn
          ? `เลขคอย "${duplicateRecord.coilNo}" เคยบันทึกและนำออกไปแล้ว (หมายเหตุ: ${duplicateRecord.withdrawNote || '-'})`
          : `เลขคอย "${duplicateRecord.coilNo}" มีอยู่ในคลังแล้ว (ตำแหน่ง ${duplicateRecord.location})`
      );
      return;
    }

    setValidationError('');
    const success = await onAddCoil({
      coilNo: cleanCoil,
      productName: cleanProduct,
      location: cleanLocation,
    });

    if (success) {
      setCoilNo('');
      setProductName('');
      setLocation('');
    }
  };

  return (
    <section
      id="entry-section"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          บันทึกคอยสินค้าเข้าจัดเก็บ
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">
          เพิ่มข้อมูลคอยใหม่ลงใน Google Sheet เพื่อติดตามตำแหน่งจัดเก็บ
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="entry-coil-no"
            className="block text-sm font-medium text-slate-700"
          >
            1. เลขคอย <span className="text-red-600">*</span>
          </label>
          <input
            id="entry-coil-no"
            type="text"
            value={coilNo}
            onChange={(e) => {
              setCoilNo(e.target.value);
              setValidationError('');
            }}
            disabled={isSubmitting}
            placeholder="เช่น COIL-2026-001"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
          />
          {duplicateRecord && (
            <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-amber-700">
              <span>
                {duplicateRecord.isWithdrawn ? (
                  <>
                    เลขคอยนี้ถูกนำออกแล้ว (หมายเหตุ: {duplicateRecord.withdrawNote || '-'})
                  </>
                ) : (
                  <>
                    เลขคอยนี้มีอยู่แล้วที่ตำแหน่ง{' '}
                    <span className="font-mono font-semibold">
                      {duplicateRecord.location}
                    </span>
                  </>
                )}
              </span>
              <button
                type="button"
                onClick={() => onSelectExistingCoil(duplicateRecord.coilNo)}
                className="font-medium text-blue-700 underline underline-offset-2 hover:text-blue-800 whitespace-nowrap shrink-0"
              >
                ดูข้อมูลคอยนี้
              </button>
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="entry-product-name"
            className="block text-sm font-medium text-slate-700"
          >
            2. ชื่อสินค้า <span className="text-red-600">*</span>
          </label>
          <input
            id="entry-product-name"
            type="text"
            value={productName}
            onChange={(e) => {
              setProductName(e.target.value);
              setValidationError('');
            }}
            disabled={isSubmitting}
            placeholder="เช่น เหล็กม้วนรีดร้อน SGCC 1.2mm"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
          />
        </div>

        <div>
          <label
            htmlFor="entry-location"
            className="block text-sm font-medium text-slate-700"
          >
            3. ตำแหน่งจัดเก็บ <span className="text-red-600">*</span>
          </label>
          <input
            id="entry-location"
            type="text"
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              setValidationError('');
            }}
            disabled={isSubmitting}
            placeholder="เช่น โซน A / แถว 2 / ช่อง 05"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
          />

          {recentLocations.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-500">ตำแหน่งที่ใช้ล่าสุด:</span>
              {recentLocations.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => {
                    setLocation(loc);
                    setValidationError('');
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  {loc}
                </button>
              ))}
            </div>
          )}
        </div>

        {validationError && (
          <p className="text-sm font-medium text-red-600" role="alert">
            {validationError}
          </p>
        )}

        <div className="pt-1">
          <button
            type="submit"
            disabled={isSubmitting || Boolean(duplicateRecord)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            {isSubmitting
              ? 'กำลังบันทึกลง Google Sheet...'
              : 'บันทึกข้อมูลลง Google Sheet'}
          </button>
        </div>
      </form>
    </section>
  );
};
