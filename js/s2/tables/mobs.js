// 새 시즌 장마다 몹 모습(v501) — 그림만 정한다(강함은 레벨 · 종류(일반/정예/두목)가 정한다).
// art: 'cr:키' = 지금 게임 짐승 그림(art/cr) · 's2:키' = 새로 그린 옆보기 전신(art/s2/mob — 일반 c· · 칸 두목 b·, v502) · 정예 e·(v503) · 'boss:키' = 지금 게임 두목 그림(art/boss — 지금은 안 씀)
// 장마다 일반 넷(짐승 둘 · 사람/요괴 둘~셋) · 정예 하나 · 칸 두목 하나
export const ROSTER = [
  { mobs: [['원숭이', 'cr:ape'], ['멧돼지', 'cr:boar'], ['죽림 산적', 's2:c1a'], ['삿갓 낭인', 's2:c1b']], elite: ['죽림 검귀', 's2:e1'], boss: ['죽림쌍검', 's2:b1'] },
  { mobs: [['사막 전갈', 'cr:scorpion'], ['자칼', 'cr:jackal'], ['사막 도적', 's2:c2a'], ['서역 주술사', 's2:c2b']], elite: ['사막 도객', 's2:e2'], boss: ['서역 광마', 's2:b2'] },
  { mobs: [['설원 늑대', 'cr:swolf'], ['설인', 'cr:sape'], ['빙궁 검녀', 's2:c3a'], ['빙궁 창위', 's2:c3b']], elite: ['빙궁 장로', 's2:e3'], boss: ['빙궁주', 's2:b3'] },
  { mobs: [['핏빛 늑대', 'cr:rwolf'], ['흡혈 박쥐', 'cr:vbat'], ['혈곡 도끼잡이', 's2:c4a'], ['혈교 자객', 's2:c4b']], elite: ['혈마 검객', 's2:e4'], boss: ['혈사곡주', 's2:b4'] },
  { mobs: [['궁중 범', 'cr:mtiger'], ['금위 창병', 's2:c5a'], ['금의위', 's2:c5b'], ['환관 고수', 's2:c5c']], elite: ['동창 제독', 's2:e5'], boss: ['금위대장', 's2:b5'] },
  { mobs: [['강게', 'cr:crab'], ['물뱀', 'cr:isnake'], ['장강 수적', 's2:c6a'], ['뱃사공 무사', 's2:c6b']], elite: ['수채 두령', 's2:e6'], boss: ['장강 용왕', 's2:b6'] },
  { mobs: [['들개', 'cr:jackal'], ['까마귀', 'cr:crow'], ['소매치기', 's2:c7a'], ['취권 술꾼', 's2:c7b']], elite: ['표국 표사', 's2:e7'], boss: ['야시장 흑막', 's2:b7'] },
  { mobs: [['표범', 'cr:leopard'], ['독거미', 'cr:pspider'], ['남만 전사', 's2:c8a'], ['남만 무당', 's2:c8b']], elite: ['남만 맹수왕', 's2:e8'], boss: ['남만 대제사장', 's2:b8'] },
  { mobs: [['선학', 'cr:wcrane'], ['백록', 'cr:sdeer'], ['곤륜 도사', 's2:c9a'], ['선경 수호령', 's2:c9b']], elite: ['곤륜 장로', 's2:e9'], boss: ['곤륜 선인', 's2:b9'] },
  { mobs: [['산중 판다', 'cr:panda'], ['독수리', 'cr:eagle'], ['당문 암기수', 's2:c10a'], ['청성 검수', 's2:c10b']], elite: ['당문 독수', 's2:e10'], boss: ['당문주', 's2:b10'] },
  { mobs: [['흑호', 'cr:btiger'], ['흑랑', 'cr:bwolf'], ['마교 광신도', 's2:c11a'], ['마교 호법', 's2:c11b']], elite: ['마교 장로', 's2:e11'], boss: ['천마', 's2:b11'] },
  { mobs: [['흑전갈', 'cr:bscorp'], ['비단구렁이', 'cr:python'], ['독시', 's2:c12a'], ['독곡 고수', 's2:c12b']], elite: ['독곡 장로', 's2:e12'], boss: ['독왕', 's2:b12'] },
  { mobs: [['금빛 원숭이', 'cr:gape'], ['산곰', 'cr:bear'], ['화산 검수', 's2:c13a'], ['매화 검녀', 's2:c13b']], elite: ['매화검존', 's2:e13'], boss: ['화산 검후', 's2:b13'] },
  { mobs: [['용암 거미', 'cr:ispider'], ['화염 박쥐', 'cr:bat'], ['용암 마졸', 's2:c14a'], ['불도깨비', 's2:c14b']], elite: ['염마', 's2:e14'], boss: ['화신', 's2:b14'] },
  { mobs: [['구름말', 'cr:cloud'], ['천계 기린', 'cr:h3'], ['천병', 's2:c15a'], ['선녀 무사', 's2:c15b']], elite: ['천장', 's2:e15'], boss: ['옥황', 's2:b15'] },
  // v655 16~20장(151~200칸)
  { mobs: [['봉래 백학', 'cr:wcrane'], ['영지 사슴', 'cr:ldeer'], ['봉래 수문장', 's2:c16a'], ['학의 도사', 's2:c16b']], elite: ['봉래 검선', 's2:e16'], boss: ['봉래도주', 's2:b16'] },
  { mobs: [['귀화 박쥐', 'cr:bat'], ['저승 까마귀', 'cr:crow'], ['강시', 's2:c17a'], ['저승 귀졸', 's2:c17b']], elite: ['우두 옥졸', 's2:e17'], boss: ['판관', 's2:b17'] },
  { mobs: [['바다 뱀장어', 'cr:eel'], ['늙은 거북', 'cr:turtle'], ['새우 병사', 's2:c18a'], ['자라 수위', 's2:c18b']], elite: ['해룡 장군', 's2:e18'], boss: ['용궁 태자', 's2:b18'] },
  { mobs: [['뇌조', 'cr:eagle'], ['뇌호', 'cr:tigerm'], ['뇌문 무승', 's2:c19a'], ['폭풍 검객', 's2:c19b']], elite: ['뇌고 사자', 's2:e19'], boss: ['천뢰 방장', 's2:b19'] },
  { mobs: [['청룡 그림자', 'cr:azure'], ['무극 해태', 'cr:haetae'], ['허공 검귀', 's2:c20a'], ['별삼킴 요녀', 's2:c20b']], elite: ['무극 기사', 's2:e20'], boss: ['무극제', 's2:b20'] },
];
export const S2_MOB_ART = ROSTER.flatMap((r) => r.mobs.map((m) => m[1])).filter((a) => a.startsWith('s2:')).map((a) => a.slice(3));
// 장(1~20) · 몹 하나 → 그 몹의 [이름, 그림]. 같은 몹은 늘 같은 모습(번호로 고른다)
import { CHBOSS } from './chboss.js';
export function mobLook(ch, m) {
  if (m.cb?.wb) return ['혈해마룡왕', 'chb:wb1'];   // v535 월드보스
  if (m.cb) return [CHBOSS[m.cb.ch]?.name || '장 두목', `chb:chb${m.cb.ch}`];   // v532 장 두목 — 새 그림
  const R = ROSTER[Math.max(0, Math.min(ROSTER.length - 1, ch - 1))];
  if (m.kind === 'boss') return R.boss;
  if (m.kind === 'elite') return R.elite;
  return R.mobs[(m.id * 7 + 3) % R.mobs.length];
}
// v636 요괴록(몹 도감) — 장마다 여섯 칸: 일반 몹 넷(0~3) · 정예(4) · 칸 두목(5). 사냥터 · 칸 두목전에서 잡은 수를 센다(방치 보상 · 던전 · 장 두목은 안 셈)
//   별: 처치 수가 steps를 넘을 때마다 하나(일반 100 · 1,000 · 10,000 / 정예 · 칸 두목 10 · 100 · 1,000) · 받은(새긴) 별마다 each(‰)
//   한 장 여섯 칸을 모두 ★3으로 새기면 그 장 칭호(칭호 수집 효과도 하나 더)
export const MX = { slots: 6, steps: { mob: [100, 1000, 10000], elite: [10, 100, 1000], boss: [10, 100, 1000] }, each: { mobDmg: 1, goldP: 1 } };
export const mxKind = (slot) => (slot === 5 ? 'boss' : slot === 4 ? 'elite' : 'mob');
// 몹 하나(kind · id) → 그 장 칸 번호 — mobLook과 같은 셈(같은 몹은 같은 칸)
export const mxSlot = (ch, kind, id) => (kind === 'boss' ? 5 : kind === 'elite' ? 4 : (id * 7 + 3) % ROSTER[Math.max(0, Math.min(ROSTER.length - 1, ch - 1))].mobs.length);
export const mxEntry = (ch, slot) => { const R = ROSTER[ch - 1]; return slot === 5 ? R.boss : slot === 4 ? R.elite : R.mobs[slot]; };
export const mxTitle = (ch) => `${ch}장 요괴록`;
