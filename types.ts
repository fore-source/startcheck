export interface ChecklistItem {
  check: string;
  why: string;
  ask_vendor: string[];
  red_flags: string[];
  proof_or_deliverable: string[];
}

export interface RelatedNode {
  name: string;
  slug: string;
  type: 'startup' | 'outsourcing';
}

export interface ChecklistSection {
  title: string;
  items: ChecklistItem[];
}

export interface ChecklistResponse {
  top_10: ChecklistItem[];
  sections: ChecklistSection[];
  related_nodes: RelatedNode[];
  mode: 'startup' | 'outsourcing';
  topic: string;
}

export interface KmongService {
  title: string;
  url: string;
  price?: string;
  rating?: string;
}

export interface GeneratorState {
  loading: boolean;
  data: ChecklistResponse | null;
  error: string | null;
  currentTopic: string;
  currentMode: 'startup' | 'outsourcing';
  kmongServices?: KmongService[];
  kmongLoading?: boolean;
}