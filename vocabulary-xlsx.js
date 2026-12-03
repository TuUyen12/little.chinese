import ExcelJS from 'exceljs';
import { learnedSheetTitle, learnedColumnLabels } from './public/content.js';

const columnWidths = [8, 15, 21, 22, 41, 43, 16];
const ink = { argb: 'FF262320' };
const borderLine = { style: 'thin', color: { argb: 'FFEDDFD4' } };
const cellBorder = { top: borderLine, right: borderLine, bottom: borderLine, left: borderLine };
const fill = rgb => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + rgb } });
const baseFont = { name: 'Arial', size: 10, color: ink };
const middle = { vertical: 'middle' };
const completedLabel = 'Đã thuộc';
const pendingLabel = 'Chưa thuộc';

function wrappedLines(value, cellWidth) {
  const available = cellWidth - 3;
  return String(value).split(/\r?\n/).reduce((total, line) => {
    const characters = Array.from(line);
    const width = characters.length + characters.filter(char => /\p{Script=Han}/u.test(char)).length;
    return total + Math.max(1, Math.ceil(width / available));
  }, 0);
}

export async function buildLearnedWorkbook(words) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Little. Trung';

  const sheet = workbook.addWorksheet('Từ vựng đã học', {
    views: [{ state: 'frozen', ySplit: 2, showGridLines: false }],
    properties: { defaultRowHeight: 18 },
    pageSetup: {
      orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0,
      margins: { left: .25, right: .25, top: .25, bottom: .25, header: 0, footer: 0 },
      printTitlesRow: '1:2',
    },
  });
  sheet.columns = columnWidths.map(width => ({ width, style: { font: baseFont, alignment: middle } }));
  sheet.mergeCells('A1:G1');
  sheet.getCell('A1').value = learnedSheetTitle;
  sheet.getCell('A1').font = { ...baseFont, size: 14, bold: true };
  sheet.getCell('A1').alignment = middle;
  sheet.getRow(1).height = 29;

  const header = sheet.addRow(learnedColumnLabels);
  header.height = 23;
  header.eachCell(cell => {
    cell.font = { ...baseFont, bold: true, color: { argb: 'FF6B3411' } };
    cell.fill = fill('F9DDBD');
    cell.alignment = { ...middle, horizontal: 'center' };
    cell.border = cellBorder;
  });

  words.forEach((word, index) => {
    const row = sheet.addRow([
      index + 1, word.han, word.pos, word.pinyin, word.meaning, word.note || null,
      word.mastered ? completedLabel : pendingLabel,
    ]);
    const background = fill(index % 2 ? 'FFFAF4' : 'FFFFFF');
    const values = [word.han, word.pos, word.pinyin, word.meaning, word.note || ''];
    const lines = Math.max(...values.map((value, position) => wrappedLines(value, columnWidths[position + 1])));
    row.height = Math.min(400, Math.max(22, 5 + lines * 15));

    for (let column = 1; column <= columnWidths.length; column++) {
      const cell = row.getCell(column);
      cell.fill = background;
      cell.border = cellBorder;
      cell.alignment = { ...middle, horizontal: column === 1 || column === 7 ? 'center' : 'left', wrapText: true };
    }
    row.getCell(2).font = { ...baseFont, name: 'Microsoft YaHei', size: 12, color: { argb: 'FF472611' } };
    row.getCell(4).font = { ...baseFont, bold: true, color: { argb: 'FF87420F' } };
    row.getCell(7).dataValidation = {
      type: 'list', allowBlank: false, showErrorMessage: true, error: 'Chọn một trạng thái trong danh sách.',
      formulae: ['"' + completedLabel + ',' + pendingLabel + '"'],
    };
  });

  const lastRow = words.length + 2;
  sheet.autoFilter = 'A2:G' + lastRow;
  if (words.length) {
    sheet.addConditionalFormatting({
      ref: 'G3:G' + lastRow,
      rules: [{
        type: 'expression', formulae: ['$G3="' + completedLabel + '"'],
        style: { fill: fill('E5F3E8'), font: { color: { argb: 'FF24583A' } } },
      }],
    });
  }
  return workbook.xlsx.writeBuffer();
}

