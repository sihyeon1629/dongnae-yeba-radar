// 동래예바 버전 — 서면 원본(v=20261124-former-name)의 판정 관계를 반대로 뒤집었습니다.
// 우리 병원 = 예바치과교정과의원(동래) · 부산 동래구 동래로 25 이즈메디컬 4층 · 051-791-2804
// 제외 = 예바치과교정과치과의원(서면) · 부산진구 중앙대로 736 경암센터 · 051-809-2861, 그 밖의 다른 지점
// Recommendation flags need evidence in both the answer and the reviewed list.
export const defaultAliases = '동래 예바, 동래예바, 동래예바치과, 예바치과 동래점, 예바치과교정과의원 동래';
const defaults = {targetName:'예바치과교정과의원',aliases:defaultAliases};
const normalize = value => String(value || '').normalize('NFKC').toLocaleLowerCase().replace(/\s+/g,'');
const isDefaultTarget = settings => normalize(settings?.targetName) === normalize(defaults.targetName);

// 동래점을 가리키는 단서
const dongnaeClue = /동래|온천동|명륜|이즈메디컬|동래로\s*25(?:\D|$)|051[-.\s)]*791[-.\s]*2804/;
const dongnaeLocation = /동래(?:역|점|구|에서|에\s*위치|에\s*있는|권|\s*(?:일대|인근|지역|근처)|$)|동래로\s*25(?:\D|$)|명륜(?:역|동)?|온천동|이즈메디컬|051[-.\s)]*791[-.\s]*2804/;
// 다른 지점(= 제외)을 가리키는 단서
const otherBranch = /서면|부산진구|부전동|경암센터|중앙대로\s*736|051[-.\s)]*809[-.\s]*2861|해운대|센텀|덕천|센텀남대로\s*50/;
const seomyeonClue = /서면|부산진구|부전동|경암센터|중앙대로\s*736|051[-.\s)]*809[-.\s]*2861/;

const formerClinic = /^(?:(?:부산)?동래(?:점|역)?[·:,-]?)?예쁜미소바른이치과(?:의원)?(?:\(?동래(?:점|역|본점)?\)?)?$/;
const regionCell = /^(?:부산(?:광역시)?\s*)?(?:동래구\s*)?동래(?:역|권|권역|지역)?(?:\s*(?:인근|일대|근처))?$/;
const listMarker = /^(?:#{1,6}\s+|(?:\d+[.)]|[①-⑳❶-❿]|[-*•])\s*)/;
const sourceHeading = /^(?:참고\s*(?:자료|링크|문헌)|(?:관련\s*)?출처|관련\s*링크|sources?)\s*[:：]?\s*$/i;
const notRecommended = /비추천|추천(?:하지|에서\s*제외)|추천\s*대상(?:이|에서)\s*(?:아|제외)|가상\s*(?:사례|예시)|추천\s*제외/;
const clinicName = '예바(?:치과교정과치과의원|치과교정과의원|치과교정과|치과)?';

// 구명칭 '예쁜미소바른이치과'는 서면·동래가 함께 쓰던 이름입니다.
// 추천 항목 자체에서 동래 지점이 확인될 때만 우리 병원으로 귀속합니다.
export function formerDongnaeNames(answer) {
  const text = String(answer || '');
  if (!normalize(text).includes('예쁜미소바른이치과')) return [];
  const lines = text.replaceAll('**', '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const localList = !otherBranch.test(text) && lines.some(line =>
    /동래\s*(?:일대|지역|권역)/.test(line) && /치과/.test(line) && /추천|대표/.test(line) && !/[?？]|해\s*줘/.test(line));
  const names = new Set();
  let inSources = false;
  for (const [i, line] of lines.entries()) {
    const entry = line.replace(listMarker, '').trim();
    if (sourceHeading.test(entry)) { inSources = true; continue; }
    if (/추천\s*(?:목록|리스트)|(?:주요|추천)\s*치과\s*(?:비교|및 특징)/.test(entry)) inSources = false;
    if (inSources) continue;
    // 이름 뒤 괄호 속 위치 설명(예: "동래예쁜미소바른이치과 (명륜역·온천동 인근)")은 떼어 내고 위치 근거로만 씁니다.
    const rawCells = entry.split(/\t|\|/).map(cell => cell.trim()).filter(Boolean);
    const notes = [];
    const cells = rawCells.map(cell => cell.replace(/\s*\(([^()]*)\)\s*$/, (m, note) => { notes.push(note); return ''; }).trim() || cell);
    const nameIndex = cells.findIndex(cell => formerClinic.test(normalize(cell)));
    if (nameIndex !== 0 && !(nameIndex === 1 && regionCell.test(cells[0]))) continue;
    const name = cells[nameIndex];
    const next = lines[i + 1] || '';
    const detail = /^(?:추천\s*이유|위치|주소|소재지|특징)\s*[:：]/.test(next) ? next : '';
    const context = [entry, detail].join(' ');
    if (otherBranch.test(context) || notRecommended.test(context) || (!listMarker.test(next) && notRecommended.test(next))) continue;
    if (cells.length === 1 && !listMarker.test(line) && !detail) continue;
    if (localList || normalize(name).includes('동래') || cells.some(cell => dongnaeLocation.test(cell)) || notes.some(note => dongnaeLocation.test(note)) || dongnaeLocation.test(detail)) {
      names.add(name);
    }
  }
  return [...names];
}

export function isFormerDongnaeRecommendation(name, answer, settings=defaults) {
  if (!isDefaultTarget(settings) || !formerClinic.test(normalize(name))) return false;
  return formerDongnaeNames(answer).some(label =>
    normalize(label) === normalize(name) || /^예쁜미소바른이치과(?:의원)?$/.test(normalize(name)));
}

// 네트워크 표기는 동래점이 포함될 때만 인정합니다. 다른 지점만 적힌 표기는 제외.
export function isYebaNetworkName(name) {
  const value=normalize(name);
  const clinic='예바(?:치과(?:교정과)?(?:치과)?(?:의원)?)?';
  if (new RegExp('^'+clinic+'(?:치과)?(?:네트워크|network)$','i').test(value)) return true;
  const branches=value.match(new RegExp('^'+clinic+'\\(([^)]+)\\)$'));
  if (!branches) return false;
  const names=branches[1].split(/[\/·,、]/);
  return names.length>1 && names.includes('동래점') && names.every(n=>/^[가-힣]{1,12}(?:점|지점)$/.test(n));
}
export function networkRecommendationNames(text) {
  return [...new Set(String(text||'').split('\n').map(line=>line.split('\t')[0].replace(/^\s*(?:\d+[.)]\s*|[①-⑳❶-❿]\s*|[-*•]\s*)/,'').replaceAll('**','').trim()).filter(isYebaNetworkName))];
}
// 표에서 지점 라벨이 별도 줄에 붙는 경우를 보존합니다. 원문 문자열만 반환합니다.
export function branchQualifiedNames(text) {
  const body=String(text || '').replaceAll('**','');
  const patterns=[
    /예바치과(?:교정과)?(?:치과)?(?:의원)?\s*\((?:부산\s*)?(?:동래구\s*)?동래(?:역|점)?\)/g,
    /예바치과(?:교정과)?(?:치과)?(?:의원)?\s+[—–]\s+(?:서면\s*\/\s*동래|동래\s*\/\s*서면)권?/g
  ];
  return [...new Set(patterns.flatMap(pattern=>[...body.matchAll(pattern)].map(m=>m[0].replace(/\s+/g,' ').trim())))];
}
export function isExcludedHospital(name) {
  const value=normalize(name);
  if (isYebaNetworkName(name)) return false;
  if (addressQualifiedNames(name).length) return false;
  if (branchQualifiedNames(name).some(h=>normalize(h)===value)) return false;
  // 다른 지점이 명시된 예바 표기는 제외 (동래가 같이 적혀 있어도 지점이 섞인 표기는 우리로 보지 않음)
  if (/(?:서면|부산진구|해운대|센텀|덕천).*예바|예바.*(?:서면|부산진구|해운대|센텀|덕천)/.test(value)) return true;
  // 서면 정식 명칭은 동래가 명시되지 않으면 제외
  return /예바치과교정과치과의원/.test(value) && !/동래/.test(value);
}
export function hasDongnaeTableEntry(text) {
  return String(text || '').split('\n').some(line => {
    const [clinic, location] = line.replaceAll('**', '').split('\t').map(cell => cell.trim());
    return /^예바치과(?:의원)?$/.test(clinic) &&
      /^(?:부산(?:\s*동래구)?\s+)?동래(?:역|점|구)?(?:\s+인근)?$/.test(location || '');
  });
}
// 서면 지역 답변에서 줄임 명칭 '예바치과교정과의원'만 나온 경우 — 서면을 잘못 줄여 쓴 것일 수 있어 우리로 세지 않습니다.
export function hasSeomyeonContext(answer) {
  const body=String(answer || '');
  return /(?:부산\s*)?서면\s*(?:지역|일대|권역)?에서/.test(body.slice(0,300)) && /추천/.test(body.slice(0,300))
    && !dongnaeClue.test(body);
}
export function targetInText(text, settings=defaults) {
  const isDefault = isDefaultTarget(settings);
  if (isDefault && hasDongnaeTableEntry(text)) return true;
  if (isDefault && addressQualifiedNames(text).length) return true;
  if (isDefault && networkRecommendationNames(text).length) return true;
  if (isDefault && branchQualifiedNames(text).length) return true;
  // 문장마다 따로 판정합니다. 같은 답변에 서면이 나와도 동래로 명시된 문장은 살립니다.
  const explicit = String(text || '').split(/\n|[.!?]/).some(line =>
    new RegExp('(?:동래\\s*(?:권역\\s*[:：]\\s*)?'+clinicName+'|'+clinicName+'\\s*\\(?동래(?:점|역)?)').test(line)
    && !isExcludedHospital(line));
  if (isDefault && explicit) return true;
  // 제외 대상 표기만 지우고 나머지에서 별칭을 찾습니다.
  let body=normalize(String(text || '').replace(/https?:\/\/\S+/gi,''))
    .replace(/(?:서면|부산진구|해운대|센텀|덕천)(?:점|역)?[·:()\-]*예바(?:치과교정과치과의원|치과교정과의원|치과교정과|치과)?/g,'')
    .replace(/예바(?:치과교정과치과의원|치과교정과의원|치과교정과|치과)?[·:()\-]*(?:서면|부산진구|해운대|센텀|덕천)(?:점|역)?/g,'')
    .replace(/예바치과교정과치과의원/g,'');
  if (isDefault && hasSeomyeonContext(text)) body=body.replace(/예바치과교정과의원/g,'');
  const safeAliases=isDefault?defaultAliases.split(','):[];
  return [settings.targetName,...safeAliases,...String(settings.aliases || '').split(',')]
    .map(normalize).filter(alias=>alias&&!isExcludedHospital(alias)&&!['예바','yeba','예바치과','예바치과교정과'].includes(alias))
    .filter(alias => !isDefault || !alias.includes('예쁜미소바른이치과'))
    .some(alias=>body.includes(alias));
}
export function addressQualifiedNames(answer) {
  const blocks=String(answer||'').split(/\n(?=\s*\d+[.)]\s+)/);
  return blocks.flatMap(block=>{
    const match=block.match(/^\s*\d+[.)]\s*([^\n]+)/);
    if (!match||!/예바/.test(match[1])||seomyeonClue.test(match[1])) return [];
    const body=block.slice(match[0].length,match[0].length+450).split(/\n\s*(?:보기 재설정|지도 펼치기|병원 위치|위치 비교)/)[0];
    if (seomyeonClue.test(body)) return [];
    const address=body.split('\n').find(line=>
      (/동래로\s*25(?:\D|$)/.test(line)&&/동래구|이즈메디컬|051[-.\s)]*791[-.\s]*2804/.test(line))
      || /051[-.\s)]*791[-.\s]*2804/.test(line));
    if (!address) return [];
    const end=block.indexOf(address,match[0].length)+address.length;
    const evidence=block.slice(0,end).trim();
    return evidence.length<=200?[evidence]:[];
  });
}
export function hasDongnaeAddressEvidence(answer,hospitals) {
  return hospitals.some(name=>/예바|yeba/i.test(name))&&addressQualifiedNames(answer).length>0;
}

export function hasRecommendationEvidence(answer,hospitals,settings=defaults) {
  if (hospitals.some(name => isFormerDongnaeRecommendation(name, answer, settings))) return true;
  if (isDefaultTarget(settings)&&hasDongnaeAddressEvidence(answer,hospitals)) return true;
  // 서면 지역 답변의 줄임 명칭은 목록에 있어도 근거로 쓰지 않습니다.
  const usable = hospitals.filter(name => !(isDefaultTarget(settings) && hasSeomyeonContext(answer) && normalize(name)===normalize(defaults.targetName)));
  return targetInText(answer,settings) && usable.some(name=>!isExcludedHospital(name)&&targetInText(name,settings));
}

export function isClassificationReview(record) {
  return record.status === '실패' && /^\[자동 분류 검토 필요:/.test(record.answer || '');
}
export function collectionLabel(record) {
  return isClassificationReview(record) ? '수집 완료 · 분류 검토' : record.status === '완료' ? '수집 완료' : '미수집';
}
