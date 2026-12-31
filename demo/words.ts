export type Language = 'en' | 'ja';
const WORDS = {
  search: ['Find an animal', '生き物をさがす'], all: ['All', 'すべて'], count: ['{n} animals', '{n}種類'], none: ['No animal by that name.', 'その名前の生き物はいません。'],
  play: ['Pause', '止める'], paused: ['Play', '動かす'], startle: ['Startle it', 'おどろかせる'], loading: ['Loading', '読み込み中'],
  longest: ['Longest on record', '最大の記録'], depth: ['Depth', '深さ'], temperature: ['Water', '水温'], status: ['Red List', 'レッドリスト'], source: ['source', '出典'], kind: ['Group', 'なかま'], noFacts: ['No sourced figures yet.', '出典のある数字はまだありません。'],
  wingspan: ['Wingspan', '翼を広げた幅'], oldest: ['Oldest on record', '最高齢の記録'], years: ['{n} years', '{n}歳'], part: ['Shown', '表示'], 'head': ['the head only, for now', '今は頭だけ'],
  use: ['Put it in your page', 'ページに置く'],
  picture: ['Made from', '元の素材'], by: ['by {who}', '{who}'], drawn: ['Shaped by this package.', 'このパッケージで造形しました。'],
  'total': ['total length', '全長'], 'standard': ['without the tail fin', '尾びれを除く'], 'fork': ['to the fork of the tail', '尾叉長'], 'carapace length': ['shell length', '甲長'], 'carapace width': ['shell width', '甲幅'], 'width': ['across', '幅'], 'body': ['body length', '体長'], 'shell': ['shell', '殻'], 'mantle': ['mantle', '外套長'],
  'least concern': ['least concern', '低懸念'], 'near threatened': ['near threatened', '準絶滅危惧'], 'vulnerable': ['vulnerable', '危急'], 'endangered': ['endangered', '危機'], 'critically endangered': ['critically endangered', '深刻な危機'], 'data deficient': ['data deficient', 'データ不足'],
} satisfies Record<string, [string, string]>;
export type Word = keyof typeof WORDS;
export const say = (lang: Language, word: Word, fill: Record<string, string | number> = {}) => WORDS[word][lang === 'ja' ? 1 : 0].replace(/\{(\w+)\}/g, (_, k: string) => String(fill[k] ?? ''));
