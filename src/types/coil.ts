export interface CoilRecord {
  coilNo: string;
  productName: string;
  location: string;
  recordedAt: string;
  status: string;
  isWithdrawn: boolean;
  withdrawNote: string;
  withdrawnAt: string;
  /** Zero-based row index inside the Google Sheet tab */
  rowIndex: number;
}

export interface NewCoilInput {
  coilNo: string;
  productName: string;
  location: string;
}

export interface SheetTab {
  sheetId: number;
  title: string;
  index: number;
}

export interface SpreadsheetInfo {
  spreadsheetId: string;
  title: string;
  sheets: SheetTab[];
}
