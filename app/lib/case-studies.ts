import { readMdxFolder } from "./mdx-files";

type WorkCaseStudyMeta = {
  title: string;
  year: string;
  description: string;
  tech?: string;
  role?: string;
  status?: string;
  url?: string;
  tools?: string;
  tags?: string;
  cover?: string;
  company?: string;
  duration?: string;
  team?: string;
};

export function getWorkCaseStudies() {
  return readMdxFolder<WorkCaseStudyMeta>("work");
}
