import React, { useMemo } from 'react';
import {
  ClipboardEdit,
  MapPin,
  Package,
  PackageMinus,
  Search,
  X,
} from 'lucide-react';
import { CoilRecord } from '../types/coil';

interface CoilLookupPanelProps {
  query: string;
  onQueryChange: (val: string) => void;
  records: CoilRecord[];
  isLoading: boolean;
  onRequestWithdraw: (record: CoilRecord) => void;
  onRequestEdit: (record: CoilRecord) => void;
}

export const CoilLookupPanel: React.FC<CoilLookupPanelProps> = ({
  query,
  onQueryChange,
  records,
  isLoading,
  onRequestWithdraw,
  onRequestEdit,
}) => {
  const trimmed = query.trim();

  const { inStockCount, withdrawnCount } = useMemo(() => {
    const withdrawn = records.filter((r) => r.isWithdrawn).length;
    return {
      inStockCount: records.length - withdrawn,
      withdrawnCount: withdrawn,
    };
  }, [records]);

  const { exactMatch, partialMatches } = useMemo(() => {
    if (!trimmed) {
      return { exactMatch: null, partialMatches: [] as CoilRecord[] };
    }
    const lower = trimmed.toLowerCase();
    const exact =
      records.find((r) => r.coilNo.toLowerCase() === lower) ?? null;
    const partials = exact
      ? []
      : records
          .filter(
            (r) =>
              r.coilNo.toLowerCase().includes(lower) ||
              r.productName.toLowerCase().includes(lower) ||
              r.withdrawNote.toLowerCase().includes(lower)
          )
          .slice(0, 6);
    return { exactMatch: exact, partialMatches: partials };
  }, [records, trimmed]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exactMatch && partialMatches.length === 1) {
      onQueryChange(partialMatches[0].coilNo);
    }
  };

  return (
    <section
      id="lookup-section"
      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
    >
      <div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              ค้นหาตำแหน่งและนำคอยออก
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              กรอกเลขคอยเพื่อตรวจสอบตำแหน่งจัดเก็บ หรือบันทึกหมายเหตุเมื่อนำคอยออก
            </p>
          </div>
          <div className="text-right font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap shrink-0">
            <span>คงเหลือ {inStockCount} คอย</span>
            {withdrawnCount > 0 && (
              <span className="ml-2 text-amber-700">· นำออกแล้ว {withdrawnCount}</span>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5">
          <label htmlFor="coil-lookup-input" className="sr-only">
            ค้นหาด้วยเลขคอย
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="coil-lookup-input"
                type="text"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="กรอกเลขคอย เช่น COIL-001 หรือ 2026-A04"
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-9 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => onQueryChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  aria-label="ล้างคำค้นหา"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={!trimmed}
              className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              ค้นหาตำแหน่ง
            </button>
          </div>
        </form>

        {/* Results Area */}
        <div className="mt-5">
          {isLoading ? (
            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-5">
              <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
              <div className="h-7 w-48 animate-pulse rounded bg-slate-200" />
              <div className="h-4 w-64 animate-pulse rounded bg-slate-200" />
            </div>
          ) : !trimmed ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-5 py-7 text-center">
              <Package className="mx-auto h-7 w-7 text-slate-400" />
              <p className="mt-2.5 text-sm font-medium text-slate-700">
                พิมพ์เลขคอยเพื่อดูตำแหน่งจัดเก็บทันที
              </p>
              <p className="mt-1 text-xs text-slate-500">
                หรือเลือกรายการจากตารางด้านล่างเพื่อดึงข้อมูลขึ้นมาตรวจสอบและบันทึกการนำออก
              </p>
            </div>
          ) : exactMatch ? (
            <div
              className={`rounded-lg border p-5 ${
                exactMatch.isWithdrawn
                  ? 'border-amber-200 bg-amber-50/40'
                  : 'border-blue-200 bg-blue-50/40'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-500">
                      เลขคอย
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium ${
                        exactMatch.isWithdrawn
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {exactMatch.isWithdrawn ? 'นำออกแล้ว' : 'อยู่ในคลัง'}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-slate-900">
                    {exactMatch.coilNo}
                  </div>
                </div>

                <div
                  className={`rounded-lg border bg-white px-4 py-2.5 text-right ${
                    exactMatch.isWithdrawn
                      ? 'border-amber-200'
                      : 'border-blue-200'
                  }`}
                >
                  <div
                    className={`flex items-center justify-end gap-1.5 text-xs font-medium ${
                      exactMatch.isWithdrawn ? 'text-slate-500' : 'text-blue-700'
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>
                      {exactMatch.isWithdrawn
                        ? 'ตำแหน่งจัดเก็บเดิม'
                        : 'ตำแหน่งจัดเก็บ'}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-slate-900">
                    {exactMatch.location}
                  </div>
                </div>
              </div>

              <div
                className={`mt-4 border-t pt-3.5 ${
                  exactMatch.isWithdrawn
                    ? 'border-amber-200/70'
                    : 'border-blue-200/70'
                }`}
              >
                <div className="text-xs text-slate-500">ชื่อสินค้า</div>
                <div className="mt-0.5 text-base font-medium text-slate-900">
                  {exactMatch.productName}
                </div>

                {exactMatch.isWithdrawn && (
                  <div className="mt-3 rounded-lg border border-amber-200 bg-white px-3.5 py-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800">
                      <span className="font-semibold">หมายเหตุการนำออก</span>
                      {exactMatch.withdrawnAt && (
                        <span className="font-mono tabular-nums text-slate-500">
                          นำออกเมื่อ {exactMatch.withdrawnAt}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-medium text-slate-900">
                      {exactMatch.withdrawNote || '-'}
                    </p>
                  </div>
                )}

                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>
                    บันทึกเข้าเมื่อ{' '}
                    <span className="font-mono tabular-nums">
                      {exactMatch.recordedAt || '-'}
                    </span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    แถวที่{' '}
                    <span className="font-mono tabular-nums">
                      {exactMatch.rowIndex + 1}
                    </span>{' '}
                    ใน Google Sheet
                  </span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => onRequestEdit(exactMatch)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  ย้ายตำแหน่ง / แก้ไข
                </button>
                {exactMatch.isWithdrawn ? (
                  <button
                    type="button"
                    onClick={() => onRequestWithdraw(exactMatch)}
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-amber-700 whitespace-nowrap shrink-0"
                  >
                    <ClipboardEdit className="h-4 w-4" />
                    แก้ไขหมายเหตุการนำออก
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onRequestWithdraw(exactMatch)}
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-amber-700 whitespace-nowrap shrink-0"
                  >
                    <PackageMinus className="h-4 w-4" />
                    นำคอยออก (บันทึกหมายเหตุ)
                  </button>
                )}
              </div>
            </div>
          ) : partialMatches.length > 0 ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <p className="px-2 pb-2 text-xs font-medium text-slate-500">
                พบรายการที่ใกล้เคียง {partialMatches.length} รายการ — คลิกเพื่อดูรายละเอียด
              </p>
              <div className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
                {partialMatches.map((item) => (
                  <button
                    key={`${item.coilNo}-${item.rowIndex}`}
                    type="button"
                    onClick={() => onQueryChange(item.coilNo)}
                    className="flex w-full items-center justify-between gap-4 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                          {item.coilNo}
                        </span>
                        {item.isWithdrawn && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                            นำออกแล้ว
                          </span>
                        )}
                      </div>
                      <div className="truncate text-xs text-slate-500">
                        {item.productName}
                        {item.isWithdrawn && item.withdrawNote
                          ? ` · หมายเหตุ: ${item.withdrawNote}`
                          : ''}
                      </div>
                    </div>
                    <div className="font-mono text-sm font-semibold tabular-nums text-blue-700 whitespace-nowrap shrink-0">
                      {item.location}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-5 py-6 text-center">
              <p className="text-sm font-medium text-slate-800">
                ไม่พบเลขคอย “<span className="font-mono">{trimmed}</span>” ในระบบ
              </p>
              <p className="mt-1 text-xs text-slate-500">
                ตรวจสอบตัวสะกดอีกครั้ง หรือยังไม่ได้บันทึกเลขคอยนี้เข้าในระบบ
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
