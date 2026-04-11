const KNOWN: Record<string, string> = {
  technicalSkills: 'Technical skills',
  softSkills: 'Soft skills',
  communication: 'Communication',
  punctualityAttendance: 'Punctuality & attendance',
  initiativeProactivity: 'Initiative & proactivity',
  teamworkCollaboration: 'Teamwork & collaboration',
  problemSolving: 'Problem solving',
  adaptability: 'Adaptability',
  qualityOfWork: 'Quality of work',
};

export function formatCriterionLabel(key: string): string {
  const k = key?.trim();
  if (!k) return '';
  if (KNOWN[k]) return KNOWN[k];
  const spaced = k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ');
  return spaced
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}
