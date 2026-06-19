import type { ScrapedOrg } from "./types";

const STUDENT_PATTERNS = [
  /student organization/i,
  /\brso\b/i,
  /fraternity/i,
  /sorority/i,
  /greek/i,
  /graduate student/i,
  /honorary/i,
  /\baic\b/i,
  /club/i,
];

const SCHOOL_PATTERNS = [
  /department/i,
  /\boffice\b/i,
  /university/i,
  /\bcollege\b/i,
  /faculty/i,
  /school of/i,
];

export function isStudentType(typeName: string): boolean {
  return STUDENT_PATTERNS.some((re) => re.test(typeName));
}

export function isSchoolType(typeName: string): boolean {
  return SCHOOL_PATTERNS.some((re) => re.test(typeName));
}

export function defaultStudentTypeSelection(types: string[]): string[] {
  const selected = types.filter(isStudentType);
  if (selected.length > 0) return selected;
  return types;
}

export interface AdvancedFilterState {
  search: string;
  hasEmail: boolean;
  hasInstagram: boolean;
  excludeMissingBothContacts: boolean;
}

export function applyFilters(
  orgs: ScrapedOrg[],
  selectedTypes: Set<string>,
  state: AdvancedFilterState
): ScrapedOrg[] {
  const search = state.search.trim().toLowerCase();
  return orgs.filter((o) => {
    if (selectedTypes.size > 0 && !selectedTypes.has(o.organizationType)) {
      return false;
    }
    if (state.excludeMissingBothContacts && !o.email && !o.instagramHandle) {
      return false;
    }
    if (state.hasEmail && !o.email) return false;
    if (state.hasInstagram && !o.instagramHandle) return false;
    if (search) {
      const hay = `${o.name} ${o.email} ${o.instagramHandle}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });
}

export type SortKey = "alphaAsc" | "alphaDesc" | "typeThenName";

export function sortOrgs(orgs: ScrapedOrg[], key: SortKey): ScrapedOrg[] {
  const sorted = [...orgs];
  const cmpName = (a: ScrapedOrg, b: ScrapedOrg) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  switch (key) {
    case "alphaAsc":
      return sorted.sort(cmpName);
    case "alphaDesc":
      return sorted.sort((a, b) => -cmpName(a, b));
    case "typeThenName":
      return sorted.sort((a, b) => {
        const t = a.organizationType.localeCompare(
          b.organizationType,
          undefined,
          { sensitivity: "base" }
        );
        return t !== 0 ? t : cmpName(a, b);
      });
  }
}
