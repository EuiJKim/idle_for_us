// 새 시즌 장(지역) 20(v655 16~20장 — 151칸부터 몹 배수) — 칸 10개씩(1장 = 1~10칸 …). 배경 · 발판 그림은 art/s2/bg|ledge/c{장}.webp
export const CHAPTERS = ['죽림', '서역 사막', '설산 빙궁', '혈사곡', '황궁 금위영', '장강 나루', '낙양 야시장', '남만 밀림', '곤륜 선경', '사천 절벽', '마교 총단', '독곡', '화산', '지하 용암굴', '천외천', '봉래 선도', '귀문관', '동해 용궁', '천뢰봉', '무극천'];
export const chapterOf = (idx) => Math.max(1, Math.min(CHAPTERS.length, Math.ceil(idx / 10)));
export const ENDLESS_NAME = '끝없는 길';   // v819 20장 뒤(201칸~) — 장 번호는 21, 22 … 로 이어지고 이름은 하나
export const chapterName = (idx) => (idx > CHAPTERS.length * 10 ? ENDLESS_NAME : CHAPTERS[chapterOf(idx) - 1]);
