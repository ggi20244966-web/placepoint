/** Chart colours. One accent for the data, a neutral for "the rest", recessive grid. Hex values match index.css. */
export const CHART = {
  primary: "#4F46E5",
  rest: "#AEB7C9",
  grid: "#E6E9F0",
  axis: "#CDD3DF",
  text: "#556075",
  ink: "#0F172A",
  surface: "#FFFFFF",
  /** Ordered ramp for the funnel, light to dark, one hue. Validated as an ordinal ramp on white. */
  funnel: ["#8F99F4", "#6B73EC", "#4F46E5", "#372FA8"],
};

export interface BranchDatum {
  branch: string;
  placed: number;
  unplaced: number;
  total: number;
}

export interface BinDatum {
  label: string;
  count: number;
}
