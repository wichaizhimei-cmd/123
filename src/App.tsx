import React, { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  LogOut,
  RefreshCw,
  Settings2,
  X,
} from 'lucide-react';
import { CoilEntryForm } from './components/CoilEntryForm';
import { CoilInventoryTable } from './components/CoilInventoryTable';
import { CoilLookupPanel } from './components/CoilLookupPanel';
import { EditCoilModal, WithdrawConfirmModal } from './components/ConfirmDialog';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { SheetSetupPanel } from './components/SheetSetupPanel';
import {
  clearCachedToken,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './lib/googleAuth';
import {
  appendCoilRecord,
  AuthExpiredError,
  createCoilSpreadsheet,
  fetchCoilRecords,
  getSpreadsheetMetadata,
  updateCoilLocation,
  withdrawCoilRecord,
} from './lib/googleSheets';
import { CoilRecord, NewCoilInput, SpreadsheetInfo } from './types/coil';

const STORAGE_SHEET_ID_KEY = 'coilstore_spreadsheet_id';
const STORAGE_TAB_TITLE_KEY = 'coilstore_sheet_title';

interface BannerNotice {
  type: 'success' | 'error';
  message: string;
}

export default function App() {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [authChecking, setAuthChecking] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [spreadsheetInfo, setSpreadsheetInfo] = useState<SpreadsheetInfo | null>(
    null
  );
  const [selectedSheetTitle, setSelectedSheetTitle] = useState<string>('');
  const [showSheetSetup, setShowSheetSetup] = useState(false);

  const [records, setRecords] = useState<CoilRecord[]>([]);
  const [isLoadingRecords, setIsLoadingRecords] = useState(false);
  const [isMutating, setIsMutating] = useState(false);

  const [lookupQuery, setLookupQuery] = useState('');
  const [withdrawTarget, setWithdrawTarget] = useState<CoilRecord | null>(null);
  const [editTarget, setEditTarget] = useState<CoilRecord | null>(null);

  const [notice, setNotice] = useState<BannerNotice | null>(null);

  const handleApiError = useCallback((err: unknown, fallbackMessage: string) => {
    if (err instanceof AuthExpiredError) {
      clearCachedToken();
      setNeedsAuth(true);
      setNotice({ type: 'error', message: err.message });
      return;
    }
    const msg = err instanceof Error ? err.message : fallbackMessage;
    setNotice({ type: 'error', message: msg });
  }, []);

  const loadSheetData = useCallback(
    async (
      token: string,
      spreadsheetId: string,
      preferredTabTitle?: string
    ) => {
      setIsLoadingRecords(true);
      try {
        const metadata = await getSpreadsheetMetadata(token, spreadsheetId);
        if (!metadata.sheets.length) {
          throw new Error('ไม่พบแท็บชีตในไฟล์ Google Sheet นี้');
        }

        const matchedTab =
          metadata.sheets.find((s) => s.title === preferredTabTitle) ??
          metadata.sheets[0];

        setSpreadsheetInfo(metadata);
        setSelectedSheetTitle(matchedTab.title);
        localStorage.setItem(STORAGE_SHEET_ID_KEY, metadata.spreadsheetId);
        localStorage.setItem(STORAGE_TAB_TITLE_KEY, matchedTab.title);

        const rows = await fetchCoilRecords(
          token,
          metadata.spreadsheetId,
          matchedTab.title
        );
        setRecords(rows);
        setShowSheetSetup(false);
      } catch (err) {
        if (err instanceof AuthExpiredError) {
          handleApiError(err, 'เซสชันหมดอายุ');
        } else {
          localStorage.removeItem(STORAGE_SHEET_ID_KEY);
          localStorage.removeItem(STORAGE_TAB_TITLE_KEY);
          setSpreadsheetInfo(null);
          setShowSheetSetup(true);
          handleApiError(
            err,
            'ไม่สามารถเปิดไฟล์ Google Sheet ที่บันทึกไว้ได้ กรุณาเลือกหรือสร้างไฟล์ใหม่'
          );
        }
      } finally {
        setIsLoadingRecords(false);
      }
    },
    [handleApiError]
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (authedUser, token) => {
        setUser(authedUser);
        setNeedsAuth(false);
        setAuthChecking(false);

        const savedId = localStorage.getItem(STORAGE_SHEET_ID_KEY);
        const savedTab = localStorage.getItem(STORAGE_TAB_TITLE_KEY) ?? undefined;
        if (savedId) {
          void loadSheetData(token, savedId, savedTab);
        } else {
          setShowSheetSetup(true);
        }
      },
      (existingUser) => {
        setUser(existingUser);
        setNeedsAuth(true);
        setAuthChecking(false);
      }
    );

    return () => unsubscribe();
  }, [loadSheetData]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setNotice(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setNeedsAuth(false);

      const savedId = localStorage.getItem(STORAGE_SHEET_ID_KEY);
      const savedTab = localStorage.getItem(STORAGE_TAB_TITLE_KEY) ?? undefined;
      if (savedId) {
        await loadSheetData(result.accessToken, savedId, savedTab);
      } else {
        setShowSheetSetup(true);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';
      setNotice({ type: 'error', message: msg });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setNeedsAuth(true);
    setRecords([]);
    setSpreadsheetInfo(null);
    setLookupQuery('');
    setNotice(null);
  };

  const requireToken = (): string | null => {
    const token = getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      setNotice({
        type: 'error',
        message: 'กรุณาเข้าสู่ระบบ Google อีกครั้งเพื่อเชื่อมต่อ Google Sheets',
      });
      return null;
    }
    return token;
  };

  const handleCreateNewSheet = async (customTitle: string) => {
    const token = requireToken();
    if (!token) return;

    setIsMutating(true);
    setNotice(null);
    try {
      const created = await createCoilSpreadsheet(token, customTitle);
      const firstTab = created.sheets[0];
      setSpreadsheetInfo(created);
      setSelectedSheetTitle(firstTab.title);
      localStorage.setItem(STORAGE_SHEET_ID_KEY, created.spreadsheetId);
      localStorage.setItem(STORAGE_TAB_TITLE_KEY, firstTab.title);
      setRecords([]);
      setShowSheetSetup(false);
      setNotice({
        type: 'success',
        message: `สร้างไฟล์ Google Sheet "${created.title}" เรียบร้อยแล้ว`,
      });
    } catch (err) {
      handleApiError(err, 'ไม่สามารถสร้าง Google Sheet ได้');
    } finally {
      setIsMutating(false);
    }
  };

  const handleConnectExistingSheet = async (spreadsheetId: string) => {
    const token = requireToken();
    if (!token) return;

    setIsMutating(true);
    setNotice(null);
    try {
      await loadSheetData(token, spreadsheetId);
      setNotice({
        type: 'success',
        message: 'เชื่อมต่อ Google Sheet เรียบร้อยแล้ว',
      });
    } finally {
      setIsMutating(false);
    }
  };

  const handleTabChange = async (newTabTitle: string) => {
    const token = requireToken();
    if (!token || !spreadsheetInfo) return;

    setSelectedSheetTitle(newTabTitle);
    localStorage.setItem(STORAGE_TAB_TITLE_KEY, newTabTitle);
    setIsLoadingRecords(true);
    try {
      const rows = await fetchCoilRecords(
        token,
        spreadsheetInfo.spreadsheetId,
        newTabTitle
      );
      setRecords(rows);
    } catch (err) {
      handleApiError(err, 'ไม่สามารถโหลดข้อมูลจากแท็บที่เลือกได้');
    } finally {
      setIsLoadingRecords(false);
    }
  };

  const handleRefresh = async () => {
    const token = requireToken();
    if (!token || !spreadsheetInfo || !selectedSheetTitle) return;

    setIsLoadingRecords(true);
    setNotice(null);
    try {
      const rows = await fetchCoilRecords(
        token,
        spreadsheetInfo.spreadsheetId,
        selectedSheetTitle
      );
      setRecords(rows);
    } catch (err) {
      handleApiError(err, 'ไม่สามารถรีเฟรชข้อมูลจาก Google Sheet ได้');
    } finally {
      setIsLoadingRecords(false);
    }
  };

  const handleAddCoil = async (input: NewCoilInput): Promise<boolean> => {
    const token = requireToken();
    if (!token || !spreadsheetInfo || !selectedSheetTitle) return false;

    setIsMutating(true);
    setNotice(null);
    try {
      await appendCoilRecord(
        token,
        spreadsheetInfo.spreadsheetId,
        selectedSheetTitle,
        input
      );
      const refreshed = await fetchCoilRecords(
        token,
        spreadsheetInfo.spreadsheetId,
        selectedSheetTitle
      );
      setRecords(refreshed);
      setNotice({
        type: 'success',
        message: `บันทึกคอย "${input.coilNo}" ที่ตำแหน่ง "${input.location}" ลง Google Sheet เรียบร้อยแล้ว`,
      });
      return true;
    } catch (err) {
      handleApiError(err, 'ไม่สามารถบันทึกข้อมูลลง Google Sheet ได้');
      return false;
    } finally {
      setIsMutating(false);
    }
  };

  const handleConfirmWithdraw = async (
    record: CoilRecord,
    withdrawNote: string
  ) => {
    const token = requireToken();
    if (!token || !spreadsheetInfo || !selectedSheetTitle) return;

    setIsMutating(true);
    setNotice(null);
    try {
      await withdrawCoilRecord(
        token,
        spreadsheetInfo.spreadsheetId,
        selectedSheetTitle,
        record.coilNo,
        withdrawNote
      );
      const refreshed = await fetchCoilRecords(
        token,
        spreadsheetInfo.spreadsheetId,
        selectedSheetTitle
      );
      setRecords(refreshed);
      setWithdrawTarget(null);
      setNotice({
        type: 'success',
        message: record.isWithdrawn
          ? `อัปเดตหมายเหตุการนำคอย "${record.coilNo}" ออกเป็น "${withdrawNote}" เรียบร้อยแล้ว`
          : `บันทึกนำคอย "${record.coilNo}" ออกจากตำแหน่ง "${record.location}" พร้อมหมายเหตุ "${withdrawNote}" ลง Google Sheet เรียบร้อยแล้ว`,
      });
    } catch (err) {
      handleApiError(err, 'ไม่สามารถบันทึกการนำคอยออกใน Google Sheet ได้');
    } finally {
      setIsMutating(false);
    }
  };

  const handleConfirmEdit = async (
    record: CoilRecord,
    updated: { productName: string; location: string }
  ) => {
    const token = requireToken();
    if (!token || !spreadsheetInfo || !selectedSheetTitle) return;

    setIsMutating(true);
    setNotice(null);
    try {
      await updateCoilLocation(
        token,
        spreadsheetInfo.spreadsheetId,
        selectedSheetTitle,
        record.coilNo,
        {
          productName: updated.productName,
          location: updated.location,
          recordedAt: record.recordedAt,
        }
      );
      const refreshed = await fetchCoilRecords(
        token,
        spreadsheetInfo.spreadsheetId,
        selectedSheetTitle
      );
      setRecords(refreshed);
      setEditTarget(null);
      setNotice({
        type: 'success',
        message: `อัปเดตข้อมูลคอย "${record.coilNo}" เป็นตำแหน่ง "${updated.location}" เรียบร้อยแล้ว`,
      });
    } catch (err) {
      handleApiError(err, 'ไม่สามารถอัปเดตข้อมูลใน Google Sheet ได้');
    } finally {
      setIsMutating(false);
    }
  };

  const handleInspectCoil = (coilNo: string) => {
    setLookupQuery(coilNo);
    const el = document.getElementById('lookup-section');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            ระบบจัดเก็บคอยสินค้า
          </a>

          {!needsAuth && spreadsheetInfo && (
            <nav
              aria-label="เมนูหลัก"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            >
              <a
                href="#lookup-section"
                className="transition-colors hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                ค้นหาและเบิกออก
              </a>
              <a
                href="#entry-section"
                className="transition-colors hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                บันทึกคอยเข้า
              </a>
              <a
                href="#inventory-section"
                className="transition-colors hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                รายการทั้งหมด
              </a>
              <button
                type="button"
                onClick={() => setShowSheetSetup((prev) => !prev)}
                className="transition-colors hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                ตั้งค่าชีต
              </button>
            </nav>
          )}

          <div className="flex items-center shrink-0">
            {needsAuth ? (
              <button
                type="button"
                onClick={handleLogin}
                disabled={isLoggingIn || authChecking}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {isLoggingIn ? 'กำลังเชื่อมต่อ...' : 'เข้าสู่ระบบ Google'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                ออกจากระบบ
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-7xl px-6 py-8">
        {notice && (
          <div
            role={notice.type === 'error' ? 'alert' : 'status'}
            className={`mb-6 flex items-start justify-between gap-4 rounded-xl border px-4 py-3.5 text-sm ${
              notice.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {notice.type === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              )}
              <span className="font-medium">{notice.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="rounded p-1 opacity-70 hover:opacity-100"
              aria-label="ปิดการแจ้งเตือน"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {needsAuth ? (
          <section className="grid grid-cols-1 items-stretch gap-8 rounded-xl border border-slate-200 bg-white p-8 lg:grid-cols-12 lg:p-10">
            <div className="flex flex-col justify-between lg:col-span-7">
              <div>
                <p className="text-xs font-medium text-blue-700">
                  Google Sheets Inventory Ledger
                </p>
                <h1 className="mt-2 max-w-xl text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance] sm:text-4xl">
                  จัดการสต็อกคอยสินค้าและตำแหน่งจัดเก็บบน Google Sheets
                </h1>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
                  บันทึกข้อมูลเลขคอย ชื่อสินค้า และตำแหน่งจัดเก็บโดยตรงลงใน Google Sheet ของคุณ ค้นหาตำแหน่งได้อย่างรวดเร็ว และดึงข้อมูลเพื่อนำคอยออกจากฐานข้อมูลได้ทันที
                </p>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 sm:grid-cols-3">
                <div>
                  <div className="font-mono text-xs font-semibold text-blue-700">
                    01. บันทึกเข้าจัดเก็บ
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    เก็บเลขคอย ชื่อสินค้า และตำแหน่งจัดเก็บ พร้อมป้องกันเลขคอยซ้ำ
                  </p>
                </div>
                <div>
                  <div className="font-mono text-xs font-semibold text-blue-700">
                    02. ค้นหาตำแหน่ง
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    พิมพ์เลขคอยเพื่อตรวจสอบช่องจัดเก็บและรายละเอียดสินค้าได้ทันที
                  </p>
                </div>
                <div>
                  <div className="font-mono text-xs font-semibold text-blue-700">
                    03. นำคอยออกพร้อมหมายเหตุ
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    บันทึกสถานะและหมายเหตุว่านำคอยไปทำอะไร โดยเก็บข้อมูลเดิมไว้ใน Google Sheet
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-center rounded-xl border border-slate-200 bg-slate-50 p-7 lg:col-span-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-700">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-slate-900">
                เชื่อมต่อบัญชี Google เพื่อเริ่มใช้งาน
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {user?.email
                  ? `บัญชีล่าสุด (${user.email}) กรุณาลงชื่อเข้าใช้ใหม่อีกครั้งเพื่อรับสิทธิ์เชื่อมต่อ Google Sheets ในเซสชันนี้`
                  : 'ระบบจะขอสิทธิ์เข้าถึง Google Sheets เฉพาะเมื่อคุณลงชื่อเข้าใช้ เพื่ออ่าน สร้าง และอัปเดตข้อมูลสต็อกสินค้า'}
              </p>

              <div className="mt-6">
                <GoogleSignInButton
                  onClick={handleLogin}
                  loading={isLoggingIn || authChecking}
                  className="w-full"
                />
              </div>
            </div>
          </section>
        ) : (
          <div className="space-y-6">
            {/* Workspace Connection Toolbar */}
            <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="font-medium text-slate-900">
                  {spreadsheetInfo
                    ? spreadsheetInfo.title
                    : 'ยังไม่ได้เชื่อมต่อไฟล์ Google Sheet'}
                </span>
                {user?.email && (
                  <>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs text-slate-500">{user.email}</span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {spreadsheetInfo && spreadsheetInfo.sheets.length > 0 && (
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="sheet-tab-select"
                      className="text-xs font-medium text-slate-500 whitespace-nowrap"
                    >
                      แท็บชีต:
                    </label>
                    <select
                      id="sheet-tab-select"
                      value={selectedSheetTitle}
                      onChange={(e) => handleTabChange(e.target.value)}
                      disabled={isLoadingRecords}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-700 focus:outline-none"
                    >
                      {spreadsheetInfo.sheets.map((tab) => (
                        <option key={tab.sheetId} value={tab.title}>
                          {tab.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {spreadsheetInfo && (
                  <>
                    <button
                      type="button"
                      onClick={handleRefresh}
                      disabled={isLoadingRecords}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${
                          isLoadingRecords ? 'animate-spin' : ''
                        }`}
                      />
                      รีเฟรช
                    </button>

                    <a
                      href={`https://docs.google.com/spreadsheets/d/${spreadsheetInfo.spreadsheetId}/edit`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      เปิด Google Sheet
                    </a>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setShowSheetSetup((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <Settings2 className="h-3.5 w-3.5" />
                  {spreadsheetInfo ? 'เปลี่ยนไฟล์ชีต' : 'ตั้งค่าชีต'}
                </button>
              </div>
            </div>

            {(showSheetSetup || !spreadsheetInfo) && (
              <SheetSetupPanel
                currentSpreadsheetId={spreadsheetInfo?.spreadsheetId ?? null}
                isBusy={isMutating || isLoadingRecords}
                onCreateNewSheet={handleCreateNewSheet}
                onConnectExistingSheet={handleConnectExistingSheet}
                onClose={
                  spreadsheetInfo ? () => setShowSheetSetup(false) : undefined
                }
              />
            )}

            {spreadsheetInfo && (
              <>
                <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-7 flex flex-col">
                    <div className="flex-1 flex flex-col [&>section]:flex-1">
                      <CoilLookupPanel
                        query={lookupQuery}
                        onQueryChange={setLookupQuery}
                        records={records}
                        isLoading={isLoadingRecords}
                        onRequestWithdraw={(rec) => setWithdrawTarget(rec)}
                        onRequestEdit={(rec) => setEditTarget(rec)}
                      />
                    </div>
                  </div>

                  <div className="lg:col-span-5">
                    <CoilEntryForm
                      records={records}
                      isSubmitting={isMutating}
                      onAddCoil={handleAddCoil}
                      onSelectExistingCoil={handleInspectCoil}
                    />
                  </div>
                </div>

                <CoilInventoryTable
                  records={records}
                  isLoading={isLoadingRecords}
                  onInspectCoil={handleInspectCoil}
                  onRequestEdit={(rec) => setEditTarget(rec)}
                  onRequestWithdraw={(rec) => setWithdrawTarget(rec)}
                />
              </>
            )}
          </div>
        )}
      </main>

      <WithdrawConfirmModal
        record={withdrawTarget}
        sheetTitle={selectedSheetTitle}
        isSubmitting={isMutating}
        onCancel={() => setWithdrawTarget(null)}
        onConfirm={handleConfirmWithdraw}
      />

      <EditCoilModal
        record={editTarget}
        sheetTitle={selectedSheetTitle}
        isSubmitting={isMutating}
        onCancel={() => setEditTarget(null)}
        onConfirm={handleConfirmEdit}
      />
    </div>
  );
}
