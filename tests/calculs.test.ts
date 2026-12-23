// Calculs legaux et regles de saisie : lances avant chaque mise en ligne.
import { describe, expect, it } from "vitest";
import { afterMidnight, computeRestBeforeMinutes, computeSessionStats, isSchoolTrackingActive, isVacation, timeStrToISO, travelLabel, observationsHTML } from "../lib/helpers";
import { applyDayChanges, diffDay } from "../lib/daySync";
import { DEFAULT_RULES, MIN_DAILY_REST_BY_BAND, type Child, type Project, type Session, type SessionEvent, type ShootingDay } from "../lib/types";

const DAY = "2026-03-10";
const at = (time: string, date = DAY) => timeStrToISO(date, time);
const ev = (type: SessionEvent["type"], time: string): SessionEvent => ({ type, time: at(time) });
const done = (start: string, end: string, events: SessionEvent[] = []): Session => ({ start_time: at(start), end_time: at(end), status: "done", events });
const stats = (s: Session) => computeSessionStats(s, DEFAULT_RULES)!;

describe("temps de travail et pauses", () => {
  it("compte une journee sans pause", () => {
    expect(stats(done("08:00", "12:00"))).toMatchObject({ workMin: 240, amplitudeMin: 240, breakMin: 0 });
  });
  it("compte une pause trop courte comme du travail", () => {
    const s = stats(done("08:00", "12:00", [ev("pause_start", "10:00"), ev("pause_end", "10:10")]));
    expect(s).toMatchObject({ workMin: 240, validBreakMin: 0, breakMin: 10 });
  });
  it("retire une pause d'au moins 15 minutes du travail", () => {
    const s = stats(done("08:00", "12:00", [ev("pause_start", "10:00"), ev("pause_end", "10:15")]));
    expect(s).toMatchObject({ workMin: 225, validBreakMin: 15 });
  });
  it("retire le dejeuner et le suivi scolaire du travail, pas de l'amplitude", () => {
    const s = stats(done("08:00", "16:00", [ev("school_start", "09:00"), ev("school_end", "10:00"), ev("dejeuner_start", "12:00"), ev("dejeuner_end", "13:00")]));
    expect(s).toMatchObject({ workMin: 360, schoolMin: 60, dejeunerMin: 60, amplitudeMin: 480 });
  });
  it("arrete les compteurs quand l'heure de fin a ete oubliee", () => {
    const s = stats({ start_time: at("08:00"), status: "working", events: [] });
    expect(s).toMatchObject({ missingEnd: true, workMin: 0, amplitudeMin: 0 });
  });
});

describe("tournages de nuit", () => {
  it("compte une fin apres minuit le lendemain", () => {
    const end = afterMidnight(at("00:30"), at("20:00"));
    expect(end).toBe(at("00:30", "2026-03-11"));
    expect(stats({ start_time: at("20:00"), end_time: end, status: "done", events: [] }).amplitudeMin).toBe(270);
  });
  it("ne deplace pas une petite erreur de saisie avant le debut", () => {
    expect(afterMidnight(at("19:50"), at("20:00"))).toBe(at("19:50"));
  });
});

describe("repos entre deux journees", () => {
  const project = { shootingDays: {
    "2026-03-09": { child_ids: ["a"], sessions: { a: { start_time: at("14:00", "2026-03-09"), end_time: at("19:00", "2026-03-09"), status: "done" } } },
  } } as unknown as Project;
  it("mesure le repos depuis la fin precedente", () => {
    expect(computeRestBeforeMinutes(project, "a", DAY, at("08:00"))).toBe(13 * 60);
  });
  it("exige 14h avant 16 ans et 12h de 16 a 17 ans", () => {
    expect(MIN_DAILY_REST_BY_BAND["6-11"]).toBe(14 * 60);
    expect(MIN_DAILY_REST_BY_BAND["16-18"]).toBe(12 * 60);
  });
});

describe("reglage du suivi scolaire", () => {
  const s = done("08:00", "16:00", [ev("school_start", "09:00"), ev("school_end", "10:00")]);
  it("compte le suivi scolaire dans l'amplitude par defaut", () => {
    expect(stats(s).amplitudeMin).toBe(480);
  });
  it("le retire quand le projet le decide, sans toucher au travail", () => {
    expect(computeSessionStats(s, { ...DEFAULT_RULES, schoolInAmplitude: false })).toMatchObject({ amplitudeMin: 420, workMin: 420 });
  });
});

describe("trajets", () => {
  it("n'ajoute pas les trajets a l'amplitude ni au travail", () => {
    const s = { ...done("08:00", "12:00"), travel_go_min: 45, travel_back_min: 60 };
    expect(stats(s)).toMatchObject({ amplitudeMin: 240, workMin: 240 });
    expect(travelLabel(s)).toBe("Aller 45min · Retour 1h");
  });
});

describe("observations", () => {
  it("ecrit « non renseigné » quand l'encadre est vide", () => {
    expect(observationsHTML("  ")).toContain("non renseigné");
  });
  it("neutralise le HTML saisi", () => {
    expect(observationsHTML("<img src=x>\nok")).toBe("&lt;img src=x&gt;<br>ok");
  });
  it("n'envoie les observations que si elles changent", () => {
    const d: ShootingDay = { id: "d", project_id: "p", date: DAY, child_ids: [], sessions: {}, observations: "a" };
    expect(diffDay(d, { ...d, sessions: { x: {} } }).p_observations).toBeUndefined();
    expect(diffDay(d, { ...d, observations: "" }).p_observations).toBe("");
  });
});

describe("periodes", () => {
  const child = { school_tracking: true, school_periods: [{ start: "2026-03-01", end: "2026-03-15" }], vacation_periods: [{ start: "2026-04-01", end: "2026-04-15" }] } as unknown as Child;
  it("limite le suivi scolaire a ses periodes", () => {
    expect(isSchoolTrackingActive(child, DAY)).toBe(true);
    expect(isSchoolTrackingActive(child, "2026-03-20")).toBe(false);
  });
  it("reconnait les vacances", () => {
    expect(isVacation(child, "2026-04-10")).toBe(true);
    expect(isVacation(child, DAY)).toBe(false);
  });
});

describe("saisies simultanees", () => {
  const base: ShootingDay = { id: "d", project_id: "p", date: DAY, child_ids: ["a", "b"], sessions: {} };
  it("conserve la saisie d'un autre telephone", () => {
    const mine = diffDay(base, { ...base, sessions: { a: { start_time: at("08:00") } } });
    const server = { ...base, sessions: { b: { start_time: at("09:00") } } };
    expect(Object.keys(applyDayChanges(server, mine).sessions).sort()).toEqual(["a", "b"]);
  });
});
