export const CATEGORIES = ['motion', 'edit', 'wedding', 'social'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Project {
  id: string;
  title: string;
  client: string;
  category: Category;
  year: string;
  /** YouTube / Vimeo / Google Drive link, or /uploads/<file> for an uploaded video */
  video: string;
  /** Optional thumbnail URL or /uploads/<file> */
  thumb?: string;
  createdAt: string;
}
