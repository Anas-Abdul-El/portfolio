/**
 * Port of the scoring step in AcadPath's transcript detector.
 * Same signals, same points, same threshold.
 * https://github.com/Anas-Abdul-El/acadPath-backend/blob/main/src/utils/transcriptDetector.ts
 */
export const THRESHOLD = 5;

export const SIGNALS = [
  { id: "url", label: "“transcript” in the URL", points: 4 },
  { id: "title", label: "“transcript” in the page title", points: 3 },
  { id: "heading", label: "A heading that says transcript", points: 3 },
  { id: "table", label: "A table with transcript columns", points: 3 },
  { id: "grades", label: "Three or more rows with letter grades", points: 2 },
  { id: "gpa", label: "GPA mentioned next to credits", points: 2 },
  { id: "semesters", label: "Two or more semesters listed", points: 1 },
  { id: "login", label: "A password field on the page", points: -5 },
] as const;

export type SignalId = (typeof SIGNALS)[number]["id"];

export function score(active: ReadonlySet<SignalId>) {
  const total = SIGNALS.reduce((sum, s) => (active.has(s.id) ? sum + s.points : sum), 0);
  return { total, onTranscript: total >= THRESHOLD };
}
