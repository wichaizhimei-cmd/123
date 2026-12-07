import React, { useState } from 'react';
import { FileSpreadsheet, Link2, Plus, X } from 'lucide-react';
import { extractSpreadsheetId } from '../lib/googleSheets';

interface SheetSetupPanelProps {
  currentSpreadsheetId: string | null;
  isBusy: boolean;
  onCreateNewSheet: (customTitle: string) => Promise<void>;
  onConnectExistingSheet: (spreadsheetId: string) => Promise<void>;
  onClose?: () => void;
}

export const SheetSetupPanel: React.FC<SheetSetupPanelProps> = ({
  currentSpreadsheetId,
  isBusy,
  onCreateNewSheet,
  onConnectExistingSheet,
  onClose,
}) => {
  const [newTitle, setNewTitle] = useState('ระบบจัดเก็บคอยสินค้า (Coil Inventory)');
  const [sheetInput, setSheetInput] = useState('');
  const [inputError, setInputError] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setInputError('');
    await onCreateNewSheet(newTitle.trim() || 'ระบบจัดเก็บคอยสินค้า (Coil Inventory)');
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractSpreadsheetId(sheetInput);
    if (!id) {
      setInputError('กรุณาวางลิงก์ Google Sheets หรือรหัส Spreadsheet ID ที่ถูกต้อง');
      return;
    }
    setInputError('');
    await onConnectExistingSheet(id);
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              ตั้งค่าฐานข้อมูล Google Sheets
            </h2>
            <p className="text-sm text-slate-500">
              เลือกสร้างไฟล์ Google Sheet ใหม่พร้อมคอลัมน์มาตรฐาน หรือเชื่อมต่อไฟล์ที่มีอยู่แล้ว
            </p>
          </div>
        </div>
        {currentSpreadsheetId && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            aria-label="ปิดการตั้งค่า"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleCreate}
          className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/70 p-5"
        >
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-slate-900">
              1. สร้าง Google Sheet ใหม่
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">
              สร้างสเปรดชีตใหม่ในบัญชี Google ของคุณโดยอัตโนมัติ พร้อมหัวตาราง{' '}
              <span className="font-medium text-slate-900">
                เลขคอย · ชื่อสินค้า · ตำแหน่งจัดเก็บ · วันที่บันทึก · สถานะ · หมายเหตุการนำออก · วันที่นำออก
              </span>
            </p>
            <div className="pt-1">
              <label
                htmlFor="new-sheet-title"
                className="block text-xs font-medium text-slate-600"
              >
                ชื่อไฟล์ Google Sheet
              </label>
              <input
                id="new-sheet-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                disabled={isBusy}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
              />
            </div>
          </div>

          <div className="mt-5">
            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              {isBusy ? 'กำลังสร้างไฟล์...' : 'สร้าง Google Sheet ใหม่และใช้งานทันที'}
            </button>
          </div>
        </form>

        <form
          onSubmit={handleConnect}
          className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/70 p-5"
        >
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-slate-900">
              2. เชื่อมต่อ Google Sheet ที่มีอยู่แล้ว
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">
              วาง URL ของ Google Sheet หรือ Spreadsheet ID ระบบจะดึงรายชื่อแท็บจริงจากไฟล์ให้อัตโนมัติ (คอลัมน์ A–G: เลขคอย, ชื่อสินค้า, ตำแหน่งจัดเก็บ, วันที่บันทึก, สถานะ, หมายเหตุการนำออก, วันที่นำออก)
            </p>
            <div className="pt-1">
              <label
                htmlFor="existing-sheet-url"
                className="block text-xs font-medium text-slate-600"
              >
                URL หรือ Spreadsheet ID
              </label>
              <input
                id="existing-sheet-url"
                type="text"
                value={sheetInput}
                onChange={(e) => {
                  setSheetInput(e.target.value);
                  setInputError('');
                }}
                disabled={isBusy}
                placeholder="https://docs.google.com/spreadsheets/d/..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
              />
              {inputError && (
                <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                  {inputError}
                </p>
              )}
            </div>
          </div>

          <div className="mt-5">
            <button
              type="submit"
              disabled={isBusy || !sheetInput.trim()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap"
            >
              <Link2 className="h-4 w-4" />
              {isBusy ? 'กำลังเชื่อมต่อ...' : 'เชื่อมต่อ Google Sheet นี้'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};
