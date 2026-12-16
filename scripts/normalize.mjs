import {readFileSync} from 'node:fs'
import {UNKNOWN,JOINT} from '../stats.mjs'
const cases=JSON.parse(readFileSync(new URL('./classification.json',import.meta.url),'utf8'))
const unknown=new Set(cases.unknown), joint=new Set(cases.joint)
// Only use the K-apt contractor field. No address, completion date or brand lookup.
const aliases={
  '현대엔지니어링':['현대엔지어링'],
  '코오롱글로벌':['코오롱클로벌'],
  '포스코ICT':['포스코아이씨티'],
  '삼익':['주-삼익'],
  'SGC이테크건설':['에스지씨이테크건설'],
  'BYC':['비와이씨'],
  '대우자동차판매건설':['대우자동차판매건설(현:대우산업개발)'],
  '현대건설':['현대건건설','현대견설','주시회사현대건설'],
  'GS건설':['지에스건설','G.S건설','LG건설','엘지건설','G.S.건설','럭키개발'],
  '포스코이앤씨':['포스코건설','포스코개발','포스코건걸','포스코걸설','포스코E&C'],
  'SK에코플랜트':['SK건설','에스케이건설','에스케이에코플랜트'],
  '삼성물산':['삼성물산건설부문','삼성물산건설부분','삼성물산주택부문','삼성물산주택개발부문','삼성물산주택사업부','삼성물산건축부분'],
  '삼성중공업':['삼성중공업건설','삼성준공업'],
  '현대산업개발':['현대사업개발','현대산업개발주'],
  'HDC현대산업개발':['에이치디씨현대산업개발'],
  '대우건설':['대우건설푸르지오','대우건설푸르지오써밋','대우건설시공사'],
  'DL이앤씨':['디엘이앤씨','DLE&C','디엘이엔씨','DL이엔씨','DL-이앤씨','DLENC'],
  'DL건설':['디엘건설','D/L건설','대림건설'],
  '대림산업':['대림산업건설'],
  'KCC건설':['케이씨씨건설'],
  '한신공영':['한신공용'],
  '동부건설':['동부건걸'],
  'BS한양':['비에스한양','한양'],
  '한화건설':['한화/건설'],
  '동원시스템즈':['동원시스템즈/건설'],
  '경남기업':['경남기업(건축공종)'],
  '양우건설':['양우건설(주'],
  '호산건설':['호산건설주)'],
  '금강주택':['(주금강주택'],
  '한국토지주택공사':['LH','LH공사','LH한국토지주택공사','LH주택공사','LH한국주택공사','토지주택공사','LH주공','한국주택토지공사','대한토지주택공사'],
  '대한주택공사':['주공','대힌주택공사','대한주텍공사','대한주택공사경기지역본부','(구)대한주택공사','대한주택공사(현:대한토지주택공사)'],
  '서울주택도시개발공사':['SH','SH공사','에스에이치공사','서울도시개발공사','서울시도시개발공사','서울특별시도시개발공사','서울주택도시공사','SH서울도시공사'],
  '경기주택도시공사':['경기도시공사'],
  '우인건설':['우인건설115911-0014060'],
  '금호건설':['금호산업'],
  'HL디앤아이한라':['에이치엘디앤아이한라','에이치엘디앤디앤한라','한라건설','한라']
}
const exact=new Map(Object.entries(aliases).flatMap(([name,forms])=>forms.map(form=>[form,name])))
// Ambiguous conglomerates, brand-only entries, generic descriptions, and conflicting initials.
const unclear=new Set(('현대 삼성 대우 대림 두산 SK LG 엘지 GS 한화 포스코 효성 쌍용 금호 한신 KCC 동부 '+
  '주택공사 주택공사(경기지역본부) 한국주택공사 도시개발공사 한국도시개발공사 LH대한주택공사 GS공사 DL공사 '+
  "대우푸르지오 두산위브 삼성래미안 한양수자인 GS자이 GS자이건설 현대힐스테이트 롯데캐슬 현대I'PARK KCC스위첸 금호자이 한라비발디 신동아패밀리").split(' '))
export const clean=s=>s.normalize('NFKC').toUpperCase().replace(/\s+/g,'').replace(/주식회사|유한회사|\((주|유)\)|^주\)|\(株\)/g,'')
export function normalize(raw){
  const s=clean(raw)
  if(joint.has(raw))return JOINT
  if(unknown.has(raw)||unclear.has(s)||!/[가-힣A-Z]/.test(s))return UNKNOWN
  return exact.get(s)||s
}
