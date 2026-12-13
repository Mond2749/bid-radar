export type BidStatus =
  | "all"
  | "open"
  | "closed"
  | "upcoming"
  | "unknown";

export type BidSort =
  | "latest"
  | "oldest"
  | "budget_desc"
  | "budget_asc"
  | "deadline";

export interface BidSearchFilters {
  keyword: string;
  match: "or" | "and";
  status: BidStatus;
  min_budget: string;
  max_budget: string;
  organization: string;
  category_id: string;
  deadline_from: string;
  deadline_to: string;
  sort: BidSort;
  page_size: number;
}

export const DEFAULT_FILTERS: BidSearchFilters = {
  keyword: "",
  match: "or",
  status: "all",
  min_budget: "",
  max_budget: "",
  organization: "",
  category_id: "",
  deadline_from: "",
  deadline_to: "",
  sort: "latest",
  page_size: 20,
};