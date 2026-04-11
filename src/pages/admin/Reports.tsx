import { useEffect, useState } from 'react';
import { dashboardApi, performanceApi } from '../../api/endpoints';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';

export default function Reports() {
  const [kpis, setKpis] = useState<Record<string, unknown>>({});
  const [atRisk, setAtRisk] = useState<unknown[]>([]);

  useEffect(() => {
    dashboardApi.kpis().then((r) => setKpis(r.data)).catch(() => {});
    performanceApi.atRisk().then((r) => setAtRisk(Array.isArray(r.data) ? r.data : [])).catch(() => []);
  }, []);

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('SOLVIT Africa - Internship Report', 14, 22);
    doc.setFontSize(12);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 30);
    let y = 44;
    doc.setFontSize(14);
    doc.text('KPIs', 14, y);
    y += 8;
    doc.setFontSize(10);
    Object.entries(kpis).forEach(([key, value]) => {
      doc.text(`${key}: ${String(value)}`, 14, y);
      y += 6;
    });
    y += 6;
    doc.setFontSize(14);
    doc.text('At-risk interns', 14, y);
    y += 8;
    doc.setFontSize(10);
    atRisk.slice(0, 10).forEach((item: unknown) => {
      const row = item as { id?: number; overallScore?: number };
      doc.text(`ID ${row.id} - Score: ${row.overallScore ?? 'N/A'}`, 14, y);
      y += 6;
    });
    doc.save('solvit-internship-report.pdf');
  };

  const exportExcel = () => {
    const ws1 = XLSX.utils.aoa_to_sheet([
      ['SOLVIT Africa - Internship Report'],
      ['Generated', new Date().toISOString()],
      [],
      ['KPIs'],
      ...Object.entries(kpis).map(([k, v]) => [k, String(v)]),
      [],
      ['At-risk interns'],
      ['ID', 'Overall Score'],
      ...atRisk.slice(0, 50).map((item: unknown) => {
        const row = item as { id?: number; overallScore?: number };
        return [row.id, row.overallScore];
      }),
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws1, 'Report');
    XLSX.writeFile(wb, 'solvit-internship-report.xlsx');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Reports</h1>
      <p className="text-slate-500">Export dashboard and performance data as PDF or Excel.</p>

      <div className="flex flex-wrap gap-4">
        <button type="button" onClick={exportPDF} className="rounded-lg bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700">Export PDF</button>
        <button type="button" onClick={exportExcel} className="rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-700">Export Excel</button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-800">Report preview (KPIs)</h2>
        <pre className="mt-2 overflow-auto rounded bg-slate-50 p-4 text-sm text-slate-700">
          {JSON.stringify(kpis, null, 2)}
        </pre>
        <p className="mt-2 text-sm text-slate-500">At-risk count: {atRisk.length}</p>
      </div>
    </div>
  );
}
