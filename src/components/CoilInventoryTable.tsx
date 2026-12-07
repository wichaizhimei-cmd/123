import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ClipboardEdit,
  MapPin,
  PackageMinus,
  PackageOpen,
  Search,
} from 'lucide-react';
import { CoilRecord } from '../types/coil';

type StatusFilter = 'ALL' | 'IN_STOCK' | 'WITHDRAWN';

interface CoilInventoryTableProps {
  records: CoilRecord[];
  isLoading: boolean;
  onInspectCoil: (coilNo: string) => void;
  onRequestEdit: (record: CoilRecord) => void;
  onRequestWithdraw: (record: CoilRecord) => void;
}

export const CoilInventoryTable: React.FC<CoilInventoryTableProps> = ({
  records,
  isLoading,
  onInspectCoil,
  onRequestEdit,
  onRequestWithdraw,
}) => {
  const [filterText, setFilterText] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const { inStockCount, withdrawnCount } = useMemo(() => {
    const withdrawn = records.filter((r) => r.isWithdrawn).length;
    return {
      inStockCount: records.length - withdrawn,
      withdrawnCount: withdrawn,
    };
  }, [records]);

  const uniqueLocations = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) {
      if (r.location.trim()) set.add(r.location.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return records.filter((item) => {
      if (statusFilter === 'IN_STOCK' && item.isWithdrawn) return false;
      if (statusFilter === 'WITHDRAWN' && !item.isWithdrawn) return false;

      const matchesLocation =
        selectedLocation === 'ALL' || item.location.trim() === selectedLocation;
      if (!matchesLocation) return false;

      if (!q) return true;
      return (
        item.coilNo.toLowerCase().includes(q) ||
        item.productName.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.withdrawNote.toLowerCase().includes(q)
      );
    });
  }, [records, filterText, selectedLocation, statusFilter]);

  return (
    <section
      id="inventory-section"
      className="rounded-xl border border-slate-200 bg-white"
    >
      <div className="flex flex-col gap-4 border-b border-slate-200 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            รายการคอยสินค้าทั้งหมด
          </h2>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-mono tabular-nums">
              อยู่ในคลัง {inStockCount} รายการ
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              นำออกแล้ว {withdrawnCount} รายการ
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {uniqueLocations.length} ตำแหน่งจัดเก็บ
            </span>
            {(filterText || selectedLocation !== 'ALL' || statusFilter !== 'ALL') && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-blue-700">
                  แสดงผล {filteredRecords.length} รายการ
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="กรองเลขคอย / สินค้า / หมายเหตุ"
              aria-label="กรองรายการคอยสินค้า"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15 sm:w-60"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            aria-label="กรองตามสถานะ"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
          >
            <option value="ALL">ทุกสถานะ</option>
            <option value="IN_STOCK">อยู่ในคลัง</option>
            <option value="WITHDRAWN">นำออกแล้ว</option>
          </select>

          <select
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
            aria-label="กรองตามตำแหน่งจัดเก็บ"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
          >
            <option value="ALL">ทุกตำแหน่งจัดเก็บ</option>
            {uniqueLocations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="divide-y divide-slate-100 px-6 py-2">
          {[0, 1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="grid grid-cols-12 items-center gap-4 py-3.5"
            >
              <div className="col-span-3 h-4 animate-pulse rounded bg-slate-200" />
              <div className="col-span-4 h-4 animate-pulse rounded bg-slate-200" />
              <div className="col-span-3 h-4 animate-pulse rounded bg-slate-200" />
              <div className="col-span-2 h-4 animate-pulse rounded bg-slate-200" />
            </div>
          ))}
        </div>
      ) : records.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <PackageOpen className="mx-auto h-9 w-9 text-slate-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-900">
            ยังไม่มีข้อมูลคอยสินค้าใน Google Sheet นี้
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            เริ่มต้นบันทึกเลขคอย ชื่อสินค้า และตำแหน่งจัดเก็บในแบบฟอร์มด้านบน ข้อมูลจะถูกเขียนลง Google Sheet ทันที
          </p>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-800">
            ไม่พบรายการที่ตรงกับเงื่อนไขการค้นหา
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterText('');
              setSelectedLocation('ALL');
              setStatusFilter('ALL');
            }}
            className="mt-3 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            ล้างตัวกรองทั้งหมด
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-medium text-slate-500">
                <th className="px-6 py-3 whitespace-nowrap">เลขคอย</th>
                <th className="px-4 py-3 whitespace-nowrap">ชื่อสินค้า</th>
                <th className="px-4 py-3 whitespace-nowrap">ตำแหน่งจัดเก็บ</th>
                <th className="px-4 py-3 whitespace-nowrap">สถานะ / หมายเหตุการนำออก</th>
                <th className="px-4 py-3 whitespace-nowrap">วันที่บันทึก</th>
                <th className="px-6 py-3 text-right whitespace-nowrap">
                  จัดการ
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredRecords.map((item) => (
                <tr
                  key={`${item.coilNo}-${item.rowIndex}`}
                  className={`transition-colors ${
                    item.isWithdrawn
                      ? 'bg-amber-50/20 hover:bg-amber-50/40'
                      : 'hover:bg-slate-50/80'
                  }`}
                >
                  <td className="px-6 py-3 font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                    {item.coilNo}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {item.productName || '-'}
                  </td>
                  <td className="px-4 py-3 font-mono font-medium tabular-nums text-blue-700 whitespace-nowrap">
                    {item.location || '-'}
                  </td>
                  <td className="px-4 py-3">
                    {item.isWithdrawn ? (
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 whitespace-nowrap">
                            นำออกแล้ว
                          </span>
                          {item.withdrawnAt && (
                            <span className="font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap">
                              {item.withdrawnAt}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-700">
                          {item.withdrawNote || '-'}
                        </p>
                      </div>
                    ) : (
                      <span className="inline-block rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 whitespace-nowrap">
                        อยู่ในคลัง
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                    {item.recordedAt || '-'}
                  </td>
                  <td className="px-6 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onInspectCoil(item.coilNo)}
                        className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
                        title="ดึงข้อมูลไปที่ช่องค้นหา"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                        ดึงข้อมูล
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestEdit(item)}
                        className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-50 whitespace-nowrap shrink-0"
                        title="ย้ายตำแหน่งหรือแก้ไขข้อมูล"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        ย้ายตำแหน่ง
                      </button>
                      {item.isWithdrawn ? (
                        <button
                          type="button"
                          onClick={() => onRequestWithdraw(item)}
                          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-amber-700 transition-colors hover:bg-amber-50 whitespace-nowrap shrink-0"
                          title="แก้ไขหมายเหตุการนำออก"
                        >
                          <ClipboardEdit className="h-3.5 w-3.5" />
                          แก้หมายเหตุ
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onRequestWithdraw(item)}
                          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-amber-700 transition-colors hover:bg-amber-50 whitespace-nowrap shrink-0"
                          title="นำคอยออกและบันทึกหมายเหตุ"
                        >
                          <PackageMinus className="h-3.5 w-3.5" />
                          นำออก
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
