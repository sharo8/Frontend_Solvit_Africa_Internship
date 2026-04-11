import DataTable from '../../components/analytics/DataTable';
import StatusBadge from '../../components/analytics/StatusBadge';
import { useAnalyticsDataset } from './useAnalyticsDataset';

export default function EvaluationsAnalyticsPage() {
  const { interns, evaluations } = useAnalyticsDataset();
  const rows = interns
    .map((i) => {
      const mine = evaluations.filter((e) => e.internId === i.id);
      const avg =
        mine.length === 0
          ? 0
          : Math.round(
              mine.reduce((acc, e) => {
                const parts = [e.technicalScore ?? 0, e.communicationScore ?? 0, e.attendanceScore ?? 0, e.initiativeScore ?? 0];
                return acc + parts.reduce((a, b) => a + b, 0) / 4;
              }, 0) / mine.length
            );
      return {
        nom: i.lastName,
        prenom: i.firstName,
        moyenne: avg,
        nbEvaluations: mine.length,
      };
    })
    .sort((a, b) => b.moyenne - a.moyenne)
    .slice(0, 50);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">Meilleures notes & évaluations</h1>
      <DataTable
        rows={rows}
        columns={[
          { key: 'nom', label: 'Nom' },
          { key: 'prenom', label: 'Prénom' },
          { key: 'moyenne', label: 'Note moyenne', render: (r) => <StatusBadge label={`${r.moyenne}/100`} variant={Number(r.moyenne) >= 90 ? 'success' : 'info'} /> },
          { key: 'nbEvaluations', label: "Nombre d'évaluations" },
        ]}
      />
    </div>
  );
}
