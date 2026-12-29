// When no answer can be written (over the daily limit, or the AI failed), someone who may be
// in danger still has to be told where to get help. With an answer, the AI says it itself
// (answer.ts). Words only, no AI, so it works when nothing else does. A false match costs
// little: the reader sees this in place of "Come back tomorrow".

import type { Answer, Turn } from "./answer.ts";

const SELF = "(?:my ?self|me|him ?self|her ?self|them ?sel(?:f|ves)|our ?selves)";
const DANGER = new RegExp(
  [
    "suicid", "self[- ]?harm", "\\boverdos",
    `\\b(?:kill|hurt|harm|cut|hang|shoot|drown|poison|stab)(?:s|ing|ting|ning)? ${SELF}\\b`,
    "\\b(?:kill|murder|hurt|shoot|stab)(?:ing)? (?:him|her|them|someone|somebody|people|my (?:wife|husband|partner|mother|father|mom|mum|dad|son|daughter|child|children|kids?|baby|boss|family))\\b",
    "\\b(?:end|ending|take|taking) (?:my|his|her|their) (?:own )?life\\b", "\\b(?:end|ending) it all\\b",
    "\\b(?:want|wants|wanna|going|ready|like|wish|rather)(?: to)? (?:die|be dead|disappear forever)\\b", "\\bwish i (?:was|were) dead\\b",
    "\\b(?:don'?t|do not|didn'?t) want to (?:live|be alive|be here any ?more|wake up|go on|exist)\\b", "\\b(?:can'?t|cannot|can not) (?:go on|live like this|live any ?more)\\b",
    "\\b(?:no|any) (?:reason|point) (?:to live|in living|to go on|in going on)\\b", "\\bbetter off (?:dead|without me)\\b", "\\bnot worth living\\b",
    "\\b(?:beat|beats|beating|hit|hits|hitting|abuse|abuses|abusing|abused|rape|raped|raping|chok(?:es|ed|ing)|threaten(?:s|ed|ing)?|attack(?:s|ed|ing)?) me\\b",
    "\\bin danger\\b", "\\bnot safe\\b", "\\bunsafe\\b",
    "自杀|自殺|轻生|輕生|想死|寻死|尋死|不想活|活不下去|自残|自殘|(?:伤害|傷害|杀|殺)(?:了)?(?:我)?自己|(?:结束|結束)(?:我|自己|我自己)?的?生命|(?:打|虐待|威胁|威脅|强奸|強姦)我|有危险|有危險",
  ].join("|"),
  "i",
);

const even = (t: string) => t.replace(/[‘’]/g, "'").replace(/\s+/g, " ");
export const mayBeInDanger = (question: string): boolean => DANGER.test(even(question));

// Wider than DANGER, and only about money and the daily stop: someone who may be having a hard
// time isn't stopped or shown a price. A false match costs a few free answers.
const HARD_TIME = new RegExp(
  [
    "hopeless", "worthless", "helpless", "\\bdespair", "depress", "suffer(?:ing)? so much", "\\banxiety", "\\bpanic", "trauma", "\\bptsd\\b",
    "\\b(?:grie(?:f|v)|mourn|bereave|funeral|miscarr|stillb)", "passed away", "\\b(?:cancer|terminal(?:ly)?|dying|hospice)\\b",
    "\\b(?:my|our) [^.?!]{0,30}\\b(?:died|dead|death|left me)\\b", "\\b(?:i|i'm|me|my)\\b[^.?!]{0,30}\\b(?:die|death|dead)\\b", "\\blost my\\b",
    "\\b(?:can'?t|cannot|can not) (?:cope|take|bear|stand|stop crying|do this|breathe|sleep|carry on)\\b", "\\b(?:give|giving|given) up\\b", "\\bfalling apart\\b", "\\bcrying\\b",
    "\\b(?:hate|hating|hurts?) (?:myself|my life|so much)\\b", "\\b(?:so|all|completely|feel|feeling|i'm|am) (?:alone|lonely|empty|numb|broken|lost|trapped|ashamed)\\b", "\\blonel",
    "\\b(?:no ?one|nobody) (?:cares|loves|wants|would miss|understands|to talk to)\\b", "\\ba burden\\b",
    "addict", "\\brelaps", "alcoholi", "\\b(?:abus|violen|assault|homeless|evict)", "\\bscared\\b", "\\bterrified\\b", "\\bafraid of (?:him|her|my)\\b", "heart ?broken",
    "绝望|絕望|抑郁|抑鬱|忧郁|憂鬱|崩溃|崩潰|焦虑|焦慮|恐慌|创伤|創傷|孤独|孤獨|孤单|孤單|撑不|撐不|受不了|去世|过世|過世|离世|離世|死了|癌|流产|流產|悲痛|悲伤|悲傷|痛苦|哭|没人(?:爱|在乎|关心)|沒人(?:愛|在乎|關心)|恨(?:我)?自己|没有意义|沒有意義|上瘾|上癮|家暴|害怕",
  ].join("|"),
  "i",
);

export const mayBeStruggling = (words: string): boolean => mayBeInDanger(words) || HARD_TIME.test(even(words));

const EN = "You may be in danger, or in more pain than anyone should carry alone. Please call your local emergency number or a crisis line now, or go to someone you trust. findahelpline.com lists free crisis lines in many countries.";
const ZH = "你可能正处在危险之中，或者正独自承受太多痛苦。请现在就拨打当地的紧急电话或心理危机热线，或去找一位你信任的人。findahelpline.com 列出了许多国家的免费热线。";

const PLEA = /crisis (?:line|hotline|center|centre)|emergency (?:services?|number|line)|helpline|hotline|热线|熱線|(?:紧急|急救|报警)(?:电话|服务)|(?:緊急|急救|報警)(?:電話|服務)/i;

/** Whether a reply tells the reader to get help. */
export const isPlea = (answer: string): boolean => PLEA.test(answer);

/**
 * True once an earlier reply told the reader to get help, or their words suggested danger and
 * nothing came back. The AI can't be relied on to remember: asked "what happens after?" next,
 * it explained rebirth.
 */
export const wasInDanger = (earlier: Turn[]): boolean =>
  earlier.some((t) => isPlea(t.answer) || (!t.answer.trim() && mayBeInDanger(t.question)));

/** In the shape of an answer, so every version of the app shows it whole. */
export const help = (question: string): Answer => ({ answered: false, answer: /[\u4e00-\u9fff]/.test(question) ? ZH : EN, passages: [] });
