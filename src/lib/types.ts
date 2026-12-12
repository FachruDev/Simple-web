export type Option = { label: string; text: string };

export type Question = {
  id: number;
  number: number;
  question: string;
  options: Option[];
  answer: string | null;
  answerText: string | null;
};

export type Subject = {
  id: number;
  semester: number;
  name: string;
  slug: string;
  total: number;
};
