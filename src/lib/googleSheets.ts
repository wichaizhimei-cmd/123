import { CoilRecord, NewCoilInput, SheetTab, SpreadsheetInfo } from '../types/coil';

const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const DEFAULT_HEADERS = [
  'เลขคอย',
  'ชื่อสินค้า',
  'ตำแหน่งจัดเก็บ',
  'วันที่บันทึก',
  'สถานะ',
  'หมายเหตุการนำออก',
  'วันที่นำออก',
];

export class AuthExpiredError extends Error {
  constructor(message = 'เซสชันการเชื่อมต่อ Google หมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง') {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

export class SheetsApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'SheetsApiError';
    this.status = status;
  }
}

async function sheetsFetch<T>(
  url: string,
  accessToken: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });

  if (res.status === 401) {
    throw new AuthExpiredError();
  }

  if (!res.ok) {
    let errorMessage = `เกิดข้อผิดพลาดจาก Google Sheets (${res.status})`;
    try {
      const errJson = await res.json();
      if (errJson?.error?.message) {
        errorMessage = errJson.error.message;
      }
    } catch {
      // Ignore JSON parse error on error response
    }
    throw new SheetsApiError(errorMessage, res.status);
  }

  return res.json() as Promise<T>;
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch && urlMatch[1]) {
    return urlMatch[1];
  }

  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export function formatRecordedTimestamp(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export async function getSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetInfo> {
  const url = `${SHEETS_API_BASE}/${encodeURIComponent(
    spreadsheetId
  )}?fields=spreadsheetId,properties.title,sheets(properties(sheetId,title,index))`;

  const data = await sheetsFetch<{
    spreadsheetId: string;
    properties: { title: string };
    sheets: Array<{ properties: SheetTab }>;
  }>(url, accessToken);

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || 'Google Sheet',
    sheets: (data.sheets || [])
      .map((s) => s.properties)
      .sort((a, b) => a.index - b.index),
  };
}

export async function createCoilSpreadsheet(
  accessToken: string,
  title = 'ระบบจัดเก็บคอยสินค้า (Coil Inventory)'
): Promise<SpreadsheetInfo> {
  const created = await sheetsFetch<{
    spreadsheetId: string;
    properties: { title: string };
    sheets: Array<{ properties: SheetTab }>;
  }>(SHEETS_API_BASE, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title },
      sheets: [
        {
          properties: {
            title: 'Inventory',
            gridProperties: {
              frozenRowCount: 1,
            },
          },
        },
      ],
    }),
  });

  const spreadsheetId = created.spreadsheetId;
  const firstTab = created.sheets[0].properties;

  // Write Thai column headers
  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`${firstTab.title}!A1:G1`)}?valueInputOption=RAW`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: `${firstTab.title}!A1:G1`,
        majorDimension: 'ROWS',
        values: [DEFAULT_HEADERS],
      }),
    }
  );

  // Format header row cleanly (bold text + light slate header fill)
  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            repeatCell: {
              range: {
                sheetId: firstTab.sheetId,
                startRowIndex: 0,
                endRowIndex: 1,
                startColumnIndex: 0,
                endColumnIndex: 7,
              },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.94, green: 0.96, blue: 0.98 },
                  textFormat: { bold: true },
                },
              },
              fields: 'userEnteredFormat(backgroundColor,textFormat)',
            },
          },
        ],
      }),
    }
  );

  return {
    spreadsheetId,
    title: created.properties.title,
    sheets: [firstTab],
  };
}

function isHeaderRow(row: string[]): boolean {
  const c0 = (row[0] || '').trim().toLowerCase();
  const c1 = (row[1] || '').trim().toLowerCase();
  const c2 = (row[2] || '').trim().toLowerCase();

  return (
    c0 === 'เลขคอย' ||
    c0 === 'รหัสคอย' ||
    c0.includes('coil') ||
    c1 === 'ชื่อสินค้า' ||
    c2 === 'ตำแหน่งจัดเก็บ'
  );
}

export async function ensureHeaderRow(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string
): Promise<void> {
  const range = `${sheetTitle}!A1:G1`;
  const data = await sheetsFetch<{ values?: string[][] }>(
    `${SHEETS_API_BASE}/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(range)}`,
    accessToken
  );

  const row = data.values?.[0] ?? [];
  if (row.length === 0 || row.every((v) => !v?.trim())) {
    await sheetsFetch(
      `${SHEETS_API_BASE}/${encodeURIComponent(
        spreadsheetId
      )}/values/${encodeURIComponent(range)}?valueInputOption=RAW`,
      accessToken,
      {
        method: 'PUT',
        body: JSON.stringify({
          range,
          majorDimension: 'ROWS',
          values: [DEFAULT_HEADERS],
        }),
      }
    );
    return;
  }

  // Upgrade existing 4-column sheets with status & withdrawal note headers if missing
  if (isHeaderRow(row) && !row[4]?.trim() && !row[5]?.trim() && !row[6]?.trim()) {
    const extRange = `${sheetTitle}!E1:G1`;
    await sheetsFetch(
      `${SHEETS_API_BASE}/${encodeURIComponent(
        spreadsheetId
      )}/values/${encodeURIComponent(extRange)}?valueInputOption=RAW`,
      accessToken,
      {
        method: 'PUT',
        body: JSON.stringify({
          range: extRange,
          majorDimension: 'ROWS',
          values: [DEFAULT_HEADERS.slice(4)],
        }),
      }
    );
  }
}

export async function fetchCoilRecords(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string
): Promise<CoilRecord[]> {
  const range = `${sheetTitle}!A:G`;
  const data = await sheetsFetch<{ values?: string[][] }>(
    `${SHEETS_API_BASE}/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(range)}`,
    accessToken
  );

  const values = data.values || [];
  if (values.length === 0) {
    await ensureHeaderRow(accessToken, spreadsheetId, sheetTitle);
    return [];
  }

  const startIdx = isHeaderRow(values[0]) ? 1 : 0;
  const records: CoilRecord[] = [];

  for (let i = startIdx; i < values.length; i++) {
    const row = values[i] || [];
    const coilNo = (row[0] ?? '').trim();
    const productName = (row[1] ?? '').trim();
    const location = (row[2] ?? '').trim();
    const recordedAt = (row[3] ?? '').trim();
    const rawStatus = (row[4] ?? '').trim();
    const withdrawNote = (row[5] ?? '').trim();
    const withdrawnAt = (row[6] ?? '').trim();

    if (!coilNo && !productName && !location) {
      continue;
    }

    const isWithdrawn =
      rawStatus === 'นำออกแล้ว' || Boolean(withdrawNote) || Boolean(withdrawnAt);

    records.push({
      coilNo,
      productName,
      location,
      recordedAt,
      status: isWithdrawn ? 'นำออกแล้ว' : rawStatus || 'อยู่ในคลัง',
      isWithdrawn,
      withdrawNote,
      withdrawnAt,
      rowIndex: i,
    });
  }

  return records;
}

export async function appendCoilRecord(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  input: NewCoilInput
): Promise<void> {
  await ensureHeaderRow(accessToken, spreadsheetId, sheetTitle);

  const range = `${sheetTitle}!A:G`;
  const rowValues = [
    input.coilNo.trim(),
    input.productName.trim(),
    input.location.trim(),
    formatRecordedTimestamp(),
    'อยู่ในคลัง',
    '',
    '',
  ];

  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(range)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        range,
        majorDimension: 'ROWS',
        values: [rowValues],
      }),
    }
  );
}

export async function updateCoilLocation(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  coilNo: string,
  updated: { productName: string; location: string; recordedAt: string }
): Promise<void> {
  // Fetch fresh rows to verify exact rowIndex before updating
  const freshRecords = await fetchCoilRecords(accessToken, spreadsheetId, sheetTitle);
  const target = freshRecords.find(
    (r) => r.coilNo.toLowerCase() === coilNo.trim().toLowerCase()
  );

  if (!target) {
    throw new Error(`ไม่พบเลขคอย "${coilNo}" ใน Google Sheet`);
  }

  const rowNumber = target.rowIndex + 1;
  const range = `${sheetTitle}!A${rowNumber}:G${rowNumber}`;

  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(range)}?valueInputOption=RAW`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range,
        majorDimension: 'ROWS',
        values: [
          [
            target.coilNo,
            updated.productName.trim(),
            updated.location.trim(),
            updated.recordedAt || formatRecordedTimestamp(),
            target.status || 'อยู่ในคลัง',
            target.withdrawNote || '',
            target.withdrawnAt || '',
          ],
        ],
      }),
    }
  );
}

export async function withdrawCoilRecord(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  coilNo: string,
  withdrawNote: string
): Promise<CoilRecord> {
  await ensureHeaderRow(accessToken, spreadsheetId, sheetTitle);

  // Re-fetch live rows so we update the exact row index
  const freshRecords = await fetchCoilRecords(accessToken, spreadsheetId, sheetTitle);
  const target = freshRecords.find(
    (r) => r.coilNo.toLowerCase() === coilNo.trim().toLowerCase()
  );

  if (!target) {
    throw new Error(`ไม่พบเลขคอย "${coilNo}" ใน Google Sheet`);
  }

  const cleanNote = withdrawNote.trim();
  const withdrawnAt = target.withdrawnAt || formatRecordedTimestamp();
  const rowNumber = target.rowIndex + 1;
  const range = `${sheetTitle}!A${rowNumber}:G${rowNumber}`;

  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(range)}?valueInputOption=RAW`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range,
        majorDimension: 'ROWS',
        values: [
          [
            target.coilNo,
            target.productName,
            target.location,
            target.recordedAt,
            'นำออกแล้ว',
            cleanNote,
            withdrawnAt,
          ],
        ],
      }),
    }
  );

  return {
    ...target,
    status: 'นำออกแล้ว',
    isWithdrawn: true,
    withdrawNote: cleanNote,
    withdrawnAt,
  };
}
