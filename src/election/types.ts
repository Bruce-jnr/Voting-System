export type Candidate = {
  id: string | number;
  name: string;
  programme: string;
  level: string;
  number: number;
  initials: string;
  color: string;
  slogan?: string;
  photoUrl?: string;
};

export type Category = {
  id: string | number;
  title: string;
  description: string;
  candidates: Candidate[];
  abstain: boolean;
};
