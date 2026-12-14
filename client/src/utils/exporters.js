import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';

const FOOTER_NOTE = 'Drafted with AI assistance and reviewed by the study team.';

function formatBulletLines(list) {
  if (!Array.isArray(list) || list.length === 0) return '-';
  return list.map((item) => `• ${item}`).join('\n');
}

export function exportStudyToPdf(study) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

  doc.setFontSize(16);
  doc.text(`HAZOP Study Report: ${study.title}`, 40, 40);

  doc.setFontSize(10);
  doc.text(`Facility / Process: ${study.facility_name}`, 40, 58);
  doc.text(`Date: ${study.date}`, 40, 72);
  doc.text(`Team Members: ${study.team_members || 'Not specified'}`, 40, 86);

  let currentY = 105;

  for (const node of study.nodes) {
    if (currentY > 470) {
      doc.addPage();
      currentY = 45;
    }

    doc.setFontSize(12);
    doc.text(`Node: ${node.name} (${node.equipment_type})`, 40, currentY);
    doc.setFontSize(9);
    doc.text(`Design Intent: ${node.design_intent}`, 40, currentY + 14);

    const rows = node.deviations.map((dev) => [
      node.name,
      `${dev.parameter} - ${dev.guide_word}\n(${dev.description})`,
      formatBulletLines(dev.causes),
      formatBulletLines(dev.consequences),
      formatBulletLines(dev.safeguards),
      dev.severity ?? '-',
      dev.likelihood ?? '-',
      dev.risk_level ? `${dev.risk_score} (${dev.risk_level})` : 'Unscored',
      formatBulletLines(dev.recommendations),
    ]);

    autoTable(doc, {
      startY: currentY + 22,
      head: [
        [
          'Node',
          'Deviation',
          'Causes',
          'Consequences',
          'Safeguards',
          'S',
          'L',
          'Risk',
          'Recommendations',
        ],
      ],
      body:
        rows.length > 0
          ? rows
          : [[node.name, 'No deviations recorded', '-', '-', '-', '-', '-', '-', '-']],
      styles: { fontSize: 8, cellPadding: 4, overflow: 'linebreak' },
      headStyles: { fillColor: [15, 23, 42] },
      columnStyles: {
        0: { cellWidth: 75 },
        1: { cellWidth: 80 },
        2: { cellWidth: 120 },
        3: { cellWidth: 120 },
        4: { cellWidth: 115 },
        5: { cellWidth: 24, halign: 'center' },
        6: { cellWidth: 24, halign: 'center' },
        7: { cellWidth: 65 },
        8: { cellWidth: 120 },
      },
      didDrawPage: () => {
        const pageHeight = doc.internal.pageSize.getHeight();
        doc.setFontSize(8);
        doc.setTextColor(100);
        doc.text(FOOTER_NOTE, 40, pageHeight - 20);
        doc.setTextColor(0);
      },
    });

    currentY = doc.lastAutoTable.finalY + 25;
  }

  if (study.nodes.length === 0) {
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setFontSize(8);
    doc.text(FOOTER_NOTE, 40, pageHeight - 20);
  }

  const safeName = study.title.replace(/[^a-z0-9_-]+/gi, '_');
  doc.save(`${safeName}_HAZOP_Report.pdf`);
}

export async function exportStudyToExcel(study) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'HAZOP Assistant';

  // 1. Summary Sheet
  const summarySheet = workbook.addWorksheet('Study Summary');
  summarySheet.addRow(['HAZOP Study Title', study.title]);
  summarySheet.addRow(['Facility / Process', study.facility_name]);
  summarySheet.addRow(['Date', study.date]);
  summarySheet.addRow(['Team Members', study.team_members || 'Not specified']);
  summarySheet.addRow([]);
  summarySheet.addRow([
    'Node Name',
    'Equipment Type',
    'Design Intent',
    'Total Deviations',
    'Low',
    'Medium',
    'High',
    'Extreme',
    'Unscored',
  ]);

  summarySheet.getRow(6).font = { bold: true };

  for (const node of study.nodes) {
    summarySheet.addRow([
      node.name,
      node.equipment_type,
      node.design_intent,
      node.deviations.length,
      node.riskCounts?.Low || 0,
      node.riskCounts?.Medium || 0,
      node.riskCounts?.High || 0,
      node.riskCounts?.Extreme || 0,
      node.riskCounts?.Unscored || 0,
    ]);
  }

  summarySheet.addRow([]);
  summarySheet.addRow([FOOTER_NOTE]);
  summarySheet.columns.forEach((col) => {
    col.width = 22;
  });

  // 2. One Worksheet per Process Node
  const usedNames = new Set(['Study Summary']);
  study.nodes.forEach((node, idx) => {
    let baseName = node.name.replace(/[\\/*?:[\]]/g, '').trim().slice(0, 28) || `Node_${idx + 1}`;
    let sheetName = baseName;
    let counter = 2;
    while (usedNames.has(sheetName)) {
      sheetName = `${baseName.slice(0, 25)}_${counter++}`;
    }
    usedNames.add(sheetName);

    const sheet = workbook.addWorksheet(sheetName);
    sheet.addRow(['Study Title', study.title]);
    sheet.addRow(['Facility / Process', study.facility_name]);
    sheet.addRow(['Date', study.date]);
    sheet.addRow(['Team Members', study.team_members || 'Not specified']);
    sheet.addRow(['Node', `${node.name} (${node.equipment_type})`]);
    sheet.addRow(['Design Intent', node.design_intent]);
    sheet.addRow([]);

    const headerRow = sheet.addRow([
      'Node',
      'Deviation',
      'Causes',
      'Consequences',
      'Safeguards',
      'S',
      'L',
      'Risk',
      'Recommendations',
    ]);
    headerRow.font = { bold: true };

    for (const dev of node.deviations) {
      const row = sheet.addRow([
        node.name,
        `${dev.parameter} - ${dev.guide_word} (${dev.description})`,
        formatBulletLines(dev.causes),
        formatBulletLines(dev.consequences),
        formatBulletLines(dev.safeguards),
        dev.severity ?? '',
        dev.likelihood ?? '',
        dev.risk_level ? `${dev.risk_score} (${dev.risk_level})` : 'Unscored',
        formatBulletLines(dev.recommendations),
      ]);
      row.alignment = { wrapText: true, vertical: 'top' };
    }

    sheet.addRow([]);
    sheet.addRow([FOOTER_NOTE]);

    sheet.columns = [
      { width: 24 },
      { width: 26 },
      { width: 38 },
      { width: 38 },
      { width: 36 },
      { width: 8 },
      { width: 8 },
      { width: 18 },
      { width: 38 },
    ];
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = study.title.replace(/[^a-z0-9_-]+/gi, '_');
  link.href = url;
  link.download = `${safeName}_HAZOP_Worksheet.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
}