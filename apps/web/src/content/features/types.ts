export type FeatureGroupId = 'beds' | 'money' | 'ops' | 'team';

export type FeaturePage = {
  slug: string;
  /** Must equal a GEO_FEATURES name, so a page can only exist for a shipped feature. */
  name: string;
  group: FeatureGroupId;
  /** Search title, 60 characters at most. */
  title: string;
  /** Meta description, 120 to 158 characters. */
  description: string;
  h1: string;
  lead: string;
  /** One line for cards on the features index. */
  card: string;
  question: string;
  /** Two sentences at most (AEO). */
  answer: string;
  /** Sample screen in the hero. Always labelled as an example. */
  preview: { title: string; rows: { label: string; value: string; tone?: 'good' | 'warn' }[]; foot: string };
  problem: { heading: string; body: string; points: string[] };
  capabilities: { title: string; body: string }[];
  steps: { title: string; body: string }[];
  example: { heading: string; body: string };
  /** What the job looks like by hand, and in RunMyPG. */
  compare: { task: string; manual: string; runmypg: string }[];
  /** Honest scope: what this feature does not do. */
  limit: string;
  faqs: { q: string; a: string }[];
  related: string[];
  solution: string;
  blog: string[];
  tool: string;
};
