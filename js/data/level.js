// 志望校の難しさの目安。河合塾の2027年度入試難易予想(2026年11月時点)のボーダー偏差値を、5きざみの帯に丸めたもの
// 細かい数字は載せず、出典のページで見てもらう。学科や方式で帯がまたがるときは、高いほうに入れてある。毎年見直す
export const LEVEL_YEAR = 2027, SRC = 'https://www.keinet.ne.jp/exam/ranking/';
/** 帯 [名前, 計画で目ざす偏差値(帯の上の端)] */
export const BANDS = [['40台まで', 47.5], ['50台前半', 52.5], ['50台後半', 57.5], ['60台前半', 62.5], ['60台後半', 67.5], ['70以上', 72.5]];
/** 志望校の候補(univ.js の id)→ 帯の番号。載っていなかった学部は入れない(本人が選ぶ) */
export const LEVEL = {
  'ynu-econ': 3, 'ynu-biz': 4, 'ynu-eng': 2, 'ynu-city': 3, 'ycu-biz': 2, 'ycu-ds': 1, 'ycu-sci': 1, 'ycu-med': 4,
  'kana-sci': 0, 'kana-econ': 0, 'tokai-math': 0, 'tokai-uni': 0, 'kgu-info': 0, 'kgu-eng': 0,
  'todai-l': 4, 'todai-s': 4, 'isct-eng': 4, 'hit-com': 4, 'hit-econ': 4, 'hit-law': 4, 'hit-soc': 4, 'hit-sds': 4,
  'tmu-econ': 2, 'tmu-econs': 2, 'tmu-math': 3, 'tmu-sys': 2, 'uec-1': 2, 'tuat-eng': 1, 'tuat-agr': 2, 'ocha-lit': 3, 'ocha-sci': 2,
  'waseda-eng': 4, 'waseda-pse': 5, 'waseda-com': 4, 'waseda-soc': 4, 'waseda-edu': 4, 'keio-econ': 4, 'keio-com': 4, 'keio-eng': 4, 'keio-med': 5, 'keio-pm': 5, 'keio-ei': 5,
  'sophia-econ': 4, 'sophia-sci': 3, 'sophia-teap': 3, 'tus-sci': 3, 'tus-eng': 3, 'tus-adv': 3, 'tus-info': 3, 'tus-biz': 2,
  'meiji-eng': 3, 'meiji-math': 2, 'meiji-agr': 2, 'meiji-pol': 3, 'meiji-com': 3, 'meiji-ic': 3, 'agu-sci': 2, 'agu-econ': 3, 'agu-si': 2,
  'rikkyo-econ': 3, 'rikkyo-math': 2, 'chuo-5': 3, 'chuo-sci': 3, 'hosei-t': 2, 'hosei-sci': 2, 'tcu-eng': 2, 'tcu-mix': 1, 'senshu-1': 1, 'nihon-n': 1,
  'chiba-law': 3, 'chiba-sci': 3, 'tsu-soc': 4, 'tsu-info': 3, 'tsu-sci': 3,
};
