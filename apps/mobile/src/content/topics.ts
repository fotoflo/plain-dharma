/**
 * The category and tags of each sutta, from `sutta-tags.json`. That file is
 * written by scripts/draft-suttas.ts, from the same fixed lists the drafts use.
 */

import { SUTTAS, type Locale } from "@plain-dharma/content";
import { MORE_SUTTA_GROUPS, PATH_STEPS } from "@plain-dharma/content/more";
import data from "@plain-dharma/content/sutta-tags.json";

import type { TalkSlug } from "./talk";

export type Topics = { category: string; tags: string[] };

const BY_SLUG = new Map<string, Topics>(Object.values(data.talks).map((t) => [t.slug, t]));

/** Every talk, in the order Home lists them. */
const ALL: TalkSlug[] = [
  ...SUTTAS,
  ...PATH_STEPS.flatMap((step) => step.suttas),
  ...MORE_SUTTA_GROUPS.flatMap((g) => g.suttas),
];

export const topicsOf = (slug: string): Topics | undefined => BY_SLUG.get(slug);

export const isAbout = (t: Topics | undefined, topic: string) =>
  t != null && (t.category === topic || t.tags.includes(topic));

export const talksAbout = (topic: string): TalkSlug[] =>
  ALL.filter((slug) => isAbout(topicsOf(slug), topic));

/** The categories that have a talk. */
export const CATEGORIES = [
  ...new Set(ALL.flatMap((slug) => topicsOf(slug)?.category ?? [])),
];

const ZH: Record<string, string> = {
  "The heart of the teaching": "教法的核心",
  "Working with your mind": "调伏自己的心",
  Meditation: "禅修",
  "Everyday life": "日常生活",
  "Life and death": "生与死",
  "Questions and debates": "提问与辩论",
  "The Buddha and his students": "佛陀和他的弟子",
  "Monks and nuns": "僧与尼",
  suffering: "苦",
  craving: "渴求",
  "eightfold path": "八正道",
  freedom: "解脱",
  "not-self": "无我",
  impermanence: "无常",
  body: "身体",
  desire: "欲望",
  anger: "愤怒",
  kindness: "善意",
  compassion: "慈悲",
  peace: "平静",
  "simple living": "简朴生活",
  mindfulness: "正念",
  meditation: "禅修",
  breath: "呼吸",
  belief: "相信什么",
  doubt: "疑惑",
  teachers: "老师",
  wisdom: "智慧",
  honesty: "诚实",
  speech: "言语",
  karma: "业",
  family: "家庭",
  laziness: "懒惰",
  effort: "精进",
  sickness: "疾病",
  "cause and effect": "因果",
  focus: "专注",
  work: "工作",
  money: "金钱",
  violence: "暴力",
  alcohol: "酒",
};

export function topicLabel(locale: Locale, topic: string): string {
  if (locale === "zh" && ZH[topic]) return ZH[topic];
  return topic[0].toUpperCase() + topic.slice(1);
}
