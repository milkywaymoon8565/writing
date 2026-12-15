/* 한국어 맞춤법·띄어쓰기·문장부호 검사기 (기기 안에서만 동작)
   1) 자주 틀리는 표기 규칙 (이유 설명 포함)
   2) 띄어쓰기 규칙 (의존 명사, 보조 용언 등 확실한 것만)
   3) 문장부호 규칙
   4) Hunspell 한국어 사전(hunspell-dict-ko)으로 사전에 없는 단어 찾기
   전역 KoChecker.check(text, speller, ignoreSet) 를 제공 */
(function (root) {
  'use strict';
  const H0 = 0xac00, HN = 0xd7a3;
  const isH = ch => { const c = ch.charCodeAt(0); return c >= H0 && c <= HN; };
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  function dec(ch) { const c = ch.charCodeAt(0) - H0; if (c < 0 || c > 11171) return null; return [CHO[Math.floor(c / 588)], JUNG[Math.floor((c % 588) / 28)], JONG[c % 28]]; }
  const jong = ch => { const d = dec(ch); return d ? d[2] : null; };

  /* ---------- 1) 자주 틀리는 표기 ----------
     [틀린 모양(정규식 문자열), 바른 모양, 이유]  — 단어 안 어디서든 찾음 */
  const R = (o, f, why, cat) => ({ re: new RegExp(o, 'g'), f, why, cat });
  const WORDS = [
    R('됬', '됐', "'됐'은 '되었'을 줄인 말이에요. '되었'의 'ㅚ+ㅓ'가 합쳐져 'ㅙ'가 되고, 받침은 'ㅆ'이에요.", '되/돼'),
    R('되요', '돼요', "'돼요'는 '되어요'를 줄인 말이에요. '되어'로 바꿔도 말이 되면 '돼'를 써요.", '되/돼'),
    R('되서', '돼서', "'돼서'는 '되어서'를 줄인 말이에요. '되어서'로 바꿔도 말이 되면 '돼'를 써요.", '되/돼'),
    R('되야', '돼야', "'돼야'는 '되어야'를 줄인 말이에요. '되어야'로 바꿔도 말이 되면 '돼'를 써요.", '되/돼'),
    R('되버', '돼버', "'돼 버리다'는 '되어 버리다'를 줄인 말이라 '돼'를 써요.", '되/돼'),
    R('돼었', '되었', "'되었'은 줄이지 않은 모양이라 '되'를 써요. 줄이면 '됐'이 돼요.", '되/돼'),
    R('돼다(?![가-힣])', '되다', "'되다'처럼 '-다' 앞에는 '되'를 써요. '되어다'는 성립하지 않아요.", '되/돼'),
    R('돼는', '되는', "'되어는'처럼 '되어'로 풀면 어색하니 '되'를 써요.", '되/돼'),
    R('돼고', '되고', "'되어고'처럼 '되어'로 풀면 어색하니 '되'를 써요.", '되/돼'),
    R('돼면', '되면', "'되어면'처럼 '되어'로 풀면 어색하니 '되'를 써요.", '되/돼'),
    R('돼니', '되니', "'되어니'처럼 '되어'로 풀면 어색하니 '되'를 써요.", '되/돼'),
    R('뵈요', '봬요', "'봬요'는 '뵈어요'를 줄인 말이라 '봬'를 써요.", '되/돼'),
    R('바껴', '바뀌어', "줄임 표기 '바껴' → 바른 표기 '바뀌어'. 'ㅟ'와 'ㅓ'를 합친 글자가 없어서 이렇게는 줄여 쓸 수 없어요. 줄이지 않은 모양 그대로 써요. (바뀌어서, 사귀었다, 할퀴었다)", '줄여 쓸 수 없는 말'),
    R('바꼈', '바뀌었', "줄임 표기 '바꼈' → 바른 표기 '바뀌었'. 'ㅟ'와 'ㅓ'를 합친 글자가 없어서 이렇게는 줄여 쓸 수 없어요. 줄이지 않은 모양 그대로 써요. (바뀌어서, 사귀었다, 할퀴었다)", '줄여 쓸 수 없는 말'),
    R('사겨', '사귀어', "줄임 표기 '사겨' → 바른 표기 '사귀어'. 'ㅟ'와 'ㅓ'를 합친 글자가 없어서 이렇게는 줄여 쓸 수 없어요. 줄이지 않은 모양 그대로 써요. (바뀌어서, 사귀었다, 할퀴었다)", '줄여 쓸 수 없는 말'),
    R('사겼', '사귀었', "줄임 표기 '사겼' → 바른 표기 '사귀었'. 'ㅟ'와 'ㅓ'를 합친 글자가 없어서 이렇게는 줄여 쓸 수 없어요. 줄이지 않은 모양 그대로 써요. (바뀌어서, 사귀었다, 할퀴었다)", '줄여 쓸 수 없는 말'),
    R('할켜', '할퀴어', "줄임 표기 '할켜' → 바른 표기 '할퀴어'. 'ㅟ'와 'ㅓ'를 합친 글자가 없어서 이렇게는 줄여 쓸 수 없어요. 줄이지 않은 모양 그대로 써요. (바뀌어서, 사귀었다, 할퀴었다)", '줄여 쓸 수 없는 말'),
    R('할켰', '할퀴었', "줄임 표기 '할켰' → 바른 표기 '할퀴었'. 'ㅟ'와 'ㅓ'를 합친 글자가 없어서 이렇게는 줄여 쓸 수 없어요. 줄이지 않은 모양 그대로 써요. (바뀌어서, 사귀었다, 할퀴었다)", '줄여 쓸 수 없는 말'),
    R('읍니다', '습니다', "'-습니다'가 바른 말이에요. '-읍니다'는 예전 표기라 지금은 쓰지 않아요.", '헷갈리는 단어'),
    R('(?<=[렇했었았겠좋싶있없])구요(?![가-힣])', '고요', "'-고요'가 바른 말이에요. 소리는 [구요]처럼 나도 '고'로 써요.", '소리 나는 대로 씀'),
    R('^애기(?=했|하|해)', '얘기', "'이야기'를 줄인 말은 '얘기'예요. '애기'는 아기를 귀엽게 부르는 말이에요.", 'ㅐ/ㅔ'),
    R('^예기(?=를|가|했|하|해|도|는)', '얘기', "'이야기'를 줄인 말은 '얘기'예요. ('이야' → '얘')", 'ㅒ/ㅖ'),
    R('몇일', '며칠', "'며칠'은 소리 나는 대로 '며칠'이라고 써요. '몇 일'로 쓰지 않아요.", '소리 나는 대로 씀'),
    R('몇 일', '며칠', "'며칠'은 한 단어이에요. '몇 일'로 띄어 쓰지 않고 '며칠'로 써요.", '소리 나는 대로 씀'),
    R('어의없', '어이없', "'어이없다'가 바른 말이에요. '어의'는 임금을 치료하던 의사(御醫)라는 전혀 다른 뜻이에요.", '헷갈리는 단어'),
    R('어의가 없', '어이가 없', "'어이가 없다'가 바른 말이에요. '어의'는 임금을 치료하던 의사(御醫)라는 전혀 다른 뜻이에요.", '헷갈리는 단어'),
    R('금새', '금세', "'금세'는 '금시에'를 줄인 말이라 'ㅔ'를 써요.", 'ㅐ/ㅔ'),
    R('웬지', '왠지', "'왠지'는 '왜인지'를 줄인 말이라 '왠'을 써요.", '왠/웬'),
    R('왠일', '웬일', "'웬일'은 '어찌 된 일'이라는 뜻이에요. '왜'와 상관없을 땐 '웬'을 써요. ('왠지'만 '왠')", '왠/웬'),
    R('왠만', '웬만', "'웬만하다'가 바른 말이에요. '왠'은 '왠지'에만 써요.", '왠/웬'),
    R('설겆이', '설거지', "'설거지'가 바른 말이에요. 소리 나는 대로 써요.", '소리 나는 대로 씀'),
    R('희안', '희한', "'희한하다'가 바른 말이에요. '드물 희(稀), 드물 한(罕)'이에요.", '헷갈리는 단어'),
    R('깨끗히', '깨끗이', "'-하다'가 붙는 말이라도 받침이 'ㅅ'으로 끝나면 '-이'를 써요. (깨끗이, 따뜻이, 느긋이)", '-이/-히'),
    R('따뜻히', '따뜻이', "받침 'ㅅ' 뒤에는 '-이'를 써요. (깨끗이, 따뜻이, 느긋이)", '-이/-히'),
    R('느긋히', '느긋이', "받침 'ㅅ' 뒤에는 '-이'를 써요. (깨끗이, 따뜻이, 느긋이)", '-이/-히'),
    R('일일히', '일일이', "같은 말이 반복되는 단어 뒤에는 '-이'를 써요. (일일이, 집집이, 틈틈이)", '-이/-히'),
    R('틈틈히', '틈틈이', "같은 말이 반복되는 단어 뒤에는 '-이'를 써요. (일일이, 틈틈이, 곳곳이)", '-이/-히'),
    R('곰곰히', '곰곰이', "'곰곰이'가 바른 말이에요. 반복되는 말 뒤에는 '-이'를 써요.", '-이/-히'),
    R('꼼꼼이', '꼼꼼히', "'꼼꼼하다'처럼 '-하다'가 붙고 '히'로 소리 나면 '-히'를 써요.", '-이/-히'),
    R('솔직이', '솔직히', "'솔직하다'처럼 '-하다'가 붙고 '히'로 소리 나면 '-히'를 써요.", '-이/-히'),
    R('조용이', '조용히', "'조용하다'처럼 '-하다'가 붙고 '히'로 소리 나면 '-히'를 써요.", '-이/-히'),
    R('가만이', '가만히', "'가만하다'처럼 '-하다'가 붙고 '히'로 소리 나면 '-히'를 써요.", '-이/-히'),
    R('열심이', '열심히', "'열심히'가 바른 말이에요. '히'로 소리 나면 '-히'를 써요.", '-이/-히'),
    R('천천이', '천천히', "'천천히'가 바른 말이에요. '히'로 소리 나면 '-히'를 써요.", '-이/-히'),
    R('오랫만', '오랜만', "'오랜만'은 '오래간만'을 줄인 말이라 'ㄴ' 받침을 써요.", '소리 나는 대로 씀'),
    R('역활', '역할', "'역할'이 바른 말이에요. '부릴 역(役), 나눌 할(割)'이에요.", '헷갈리는 단어'),
    R('어떻해', '어떡해', "'어떡해'는 '어떻게 해'를 줄인 말이에요. '어떻해'라는 말은 없어요.", '헷갈리는 단어'),
    R('어떻하', '어떡하', "'어떡하다'는 '어떻게 하다'를 줄인 말이에요.", '헷갈리는 단어'),
    R('할께', '할게', "'-ㄹ게'는 소리가 [께]로 나도 '게'라고 써요. (할게, 갈게, 줄게)", '-ㄹ게(께)'),
    R('갈께', '갈게', "'-ㄹ게'는 소리가 [께]로 나도 '게'라고 써요. (할게, 갈게, 줄게)", '-ㄹ게(께)'),
    R('줄께', '줄게', "'-ㄹ게'는 소리가 [께]로 나도 '게'라고 써요. (할게, 갈게, 줄게)", '-ㄹ게(께)'),
    R('볼께', '볼게', "'-ㄹ게'는 소리가 [께]로 나도 '게'라고 써요. (할게, 갈게, 볼게)", '-ㄹ게(께)'),
    R('올께', '올게', "'-ㄹ게'는 소리가 [께]로 나도 '게'라고 써요. (할게, 올게, 줄게)", '-ㄹ게(께)'),
    R('먹을께', '먹을게', "'-ㄹ게'는 소리가 [께]로 나도 '게'라고 써요. (할게, 먹을게)", '-ㄹ게(께)'),
    R('있을께', '있을게', "'-ㄹ게'는 소리가 [께]로 나도 '게'라고 써요. (할게, 있을게)", '-ㄹ게(께)'),
    R('할껄', '할걸', "'-ㄹ걸'은 소리가 [껄]로 나도 '걸'이라고 써요.", '-ㄹ게(께)'),
    R('할꺼', '할 거', "'할 거야'의 '거'는 '것'을 줄인 말이에요. 소리는 [꺼]지만 '거'라고 쓰고 띄어 써요.", '거(것)'),
    R('갈꺼', '갈 거', "'갈 거야'의 '거'는 '것'을 줄인 말이에요. 소리는 [꺼]지만 '거'라고 쓰고 띄어 써요.", '거(것)'),
    R('볼꺼', '볼 거', "'볼 거야'의 '거'는 '것'을 줄인 말이에요. 소리는 [꺼]지만 '거'라고 쓰고 띄어 써요.", '거(것)'),
    R('먹을꺼', '먹을 거', "'먹을 거야'의 '거'는 '것'을 줄인 말이에요. 소리는 [꺼]지만 '거'라고 쓰고 띄어 써요.", '거(것)'),
    R('내꺼', '내 거', "'내 거'의 '거'는 '것'을 줄인 말이에요. '거'라고 쓰고 띄어 써요.", '거(것)'),
    R('니꺼', '네 거', "'네 거'가 바른 말이에요. '거'는 '것'을 줄인 말이라 띄어 써요.", '거(것)'),
    R('거에요', '거예요', "받침 없는 말 뒤에는 '-예요'를 써요. (거예요, 나무예요) 받침이 있으면 '-이에요'예요.", '-예요/-이에요'),
    R('바램', '바람', "'바라다'에서 온 말이라 '바람'이 맞아요. ('바래다'는 색이 바랜다는 뜻)", '헷갈리는 단어'),
    R('설레임', '설렘', "'설레다'에서 온 말이라 '설렘'이 맞아요.", '헷갈리는 단어'),
    R('^구지(?![가-힣])', '굳이', "'굳이'는 '굳다'에서 온 말이라 '굳이'라고 써요. 소리만 [구지]예요.", '소리 나는 대로 씀'),
    R('벌래', '벌레', "'벌레'는 'ㅔ'로 써요. 'ㅐ'와 'ㅔ'는 소리가 거의 같아서 단어째 기억해 두어야 해요.", 'ㅐ/ㅔ'),
    R('늦김', '느낌', "'느끼다'에서 온 말이라 '느낌'이라고 써요. 소리가 [늗낌]처럼 들려도 받침 없이 써요.", '소리 나는 대로 씀'),
    R('도라(?=[가갔간갈감와왔온올오봐봤본보볼서섰선설다녀눕누])', '돌아', "'돌다'에 '-아'가 붙은 '돌아'예요. 받침 ㄹ이 뒤로 넘어가 [도라]로 소리 나도 '돌아'로 써요. (돌아가다, 돌아오다, 돌아보다)", '받침 (소리가 넘어감)'),
    R('일부로', '일부러', "'일부러'가 바른 말이에요.", '헷갈리는 단어'),
    R('엇그제', '엊그제', "'엊그제'는 '어제그제'를 줄인 말이라 'ㅈ' 받침을 써요.", '소리 나는 대로 씀'),
    R('짜집기', '짜깁기', "'짜깁기'가 바른 말이에요. '깁다(꿰매다)'에서 왔어요.", '헷갈리는 단어'),
    R('할려고', '하려고', "'하다'에는 'ㄹ' 받침이 없으므로 '-려고'만 붙여 '하려고'라고 써요.", '-려고'),
    R('갈려고', '가려고', "'가다'에는 'ㄹ' 받침이 없으므로 '-려고'만 붙여 '가려고'라고 써요.", '-려고'),
    R('볼려고', '보려고', "'보다'에는 'ㄹ' 받침이 없으므로 '-려고'만 붙여 '보려고'라고 써요.", '-려고'),
    R('먹을려고', '먹으려고', "'먹다' 뒤에는 '-으려고'를 붙여요. 'ㄹ'을 더 넣지 않아요.", '-려고'),
    R('할려면', '하려면', "'하다'에는 'ㄹ' 받침이 없으므로 '하려면'이라고 써요.", '-려고'),
    R('있슴', '있음', "'-음'으로 끝나는 말은 '있음, 없음, 했음'처럼 '음'을 써요.", '-음/-슴'),
    R('없슴', '없음', "'-음'으로 끝나는 말은 '있음, 없음, 했음'처럼 '음'을 써요.", '-음/-슴'),
    R('했슴', '했음', "'-음'으로 끝나는 말은 '있음, 없음, 했음'처럼 '음'을 써요.", '-음/-슴'),
    R('어디던지', '어디든지', "선택을 나타낼 때는 '-든지'를 써요. '-던지'는 과거의 일을 회상할 때 써요.", '-든지/-던지'),
    R('뭐던지', '뭐든지', "선택을 나타낼 때는 '-든지'를 써요. '-던지'는 과거의 일을 회상할 때 써요.", '-든지/-던지'),
    R('누구던지', '누구든지', "선택을 나타낼 때는 '-든지'를 써요. '-던지'는 과거의 일을 회상할 때 써요.", '-든지/-던지'),
    R('언제던지', '언제든지', "'아무 때나'라는 뜻이면 '-든지'를 써요.", '-든지/-던지'),
    R('넓직', '널찍', "'널찍하다'가 바른 말이에요. 소리 나는 대로 써요.", '소리 나는 대로 씀'),
    R('문안하', '무난하', "'무난하다'가 바른 말이에요. '없을 무(無), 어려울 난(難)'이에요.", '헷갈리는 단어'),
    R('않하', '안 하', "'안'은 '아니'를 줄인 말이에요. 움직임을 나타내는 말 앞에는 '안'을 쓰고 띄어 써요.", '안/않'),
    R('않해', '안 해', "'안'은 '아니'를 줄인 말이에요. 움직임을 나타내는 말 앞에는 '안'을 쓰고 띄어 써요.", '안/않'),
    R('않했', '안 했', "'안'은 '아니'를 줄인 말이에요. 움직임을 나타내는 말 앞에는 '안'을 쓰고 띄어 써요.", '안/않'),
    R('않되(?![가-힣])', '안 돼', "'안 돼'는 '안 되어'를 줄인 말이에요. '안'은 앞에 오고 띄어 쓰며, 말이 끝날 때는 '돼'를 써요.", '안/않'),
    R('안되(?![가-힣])', '안 돼', "'안 돼'는 '안 되어'를 줄인 말이에요. 띄어 쓰고, 말이 끝날 때는 '돼'를 써요.", '안/않'),
    R('않돼', '안 돼', "'안 돼'의 '안'은 '아니'를 줄인 말이라 앞에 오고 띄어 써요.", '안/않'),
    R('않되', '안 되', "'안 되다'의 '안'은 '아니'를 줄인 말이라 앞에 오고 띄어 써요.", '안/않'),
    R('않갔', '안 갔', "'안'은 '아니'를 줄인 말이라 단어 앞에 오고 띄어 써요. '않'은 '-지 않다'처럼 뒤에 와요.", '안/않'),
    R('않가', '안 가', "'안'은 '아니'를 줄인 말이라 단어 앞에 오고 띄어 써요. '않'은 '-지 않다'처럼 뒤에 와요.", '안/않'),
    R('않먹', '안 먹', "'안'은 '아니'를 줄인 말이라 단어 앞에 오고 띄어 써요. '않'은 '-지 않다'처럼 뒤에 와요.", '안/않'),
    R('않와', '안 와', "'안'은 '아니'를 줄인 말이라 단어 앞에 오고 띄어 써요. '않'은 '-지 않다'처럼 뒤에 와요.", '안/않'),
    R('않왔', '안 왔', "'안'은 '아니'를 줄인 말이라 단어 앞에 오고 띄어 써요. '않'은 '-지 않다'처럼 뒤에 와요.", '안/않'),
    R('않좋', '안 좋', "'안'은 '아니'를 줄인 말이라 단어 앞에 오고 띄어 써요. '않'은 '-지 않다'처럼 뒤에 와요.", '안/않'),
    R('안됀', '안 된', "'된'은 '되다'에서 온 말이에요. '안'은 띄어 써요.", '안/않'),
    R('안되', '안 되', "'안 되다'는 '안'과 '되다'를 띄어 써요. (아주 나쁘다는 뜻의 '안되다'는 붙여 써요)", '안/않'),
    R('안돼', '안 돼', "'안 돼'는 '안'과 '돼'를 띄어 써요.", '안/않'),
    R('안됐', '안 됐', "'안 됐다'는 '안'과 '됐다'를 띄어 써요. (불쌍하다는 뜻의 '안됐다'는 붙여 써요)", '안/않'),
  ];

  const TWO = WORDS.filter(r => / /.test(r.re.source));
  const ONE = WORDS.filter(r => !/ /.test(r.re.source));
  /* ---------- 2) 띄어쓰기 ---------- */
  const SPACE = [
    // ㄹ/ㄴ 받침 + 수 + 있/없
    { re: /([가-힣])(수)(있|없|밖에)/g, test: m => /[ㄹ]/.test(jong(m[1]) || ''), cat: '띄어쓰기: 수·것·때·줄·적', f: m => m[1] + ' 수 ' + (m[3] === '밖에' ? '밖에' : m[3]), why: "'수'는 '방법'이라는 뜻의 단어이라 띄어 써요. (할 수 있다, 갈 수 없다)" },
    { re: /([가-힣])수(?=도|가|는|를|$)/g, test: m => jong(m[1]) === 'ㄹ', cat: '띄어쓰기: 수·것·때·줄·적', f: m => m[1] + ' 수', why: "'수'는 '방법'이라는 뜻의 단어이라 띄어 써요. (할 수도 있다)" },
    { re: /([가-힣])(것)/g, test: m => /[ㄹㄴ]/.test(jong(m[1]) || ''), cat: '띄어쓰기: 수·것·때·줄·적', f: m => m[1] + ' 것', why: "'것'은 혼자서도 쓰이는 단어이라 앞말과 띄어 써요. (먹을 것, 좋은 것)" },
    { re: /([가-힣])(때)/g, test: m => jong(m[1]) === 'ㄹ', cat: '띄어쓰기: 수·것·때·줄·적', f: m => m[1] + ' 때', why: "'때'는 시간을 뜻하는 단어이라 띄어 써요. (갈 때, 어릴 때)" },
    { re: /([가-힣])(줄)(알|몰)/g, test: m => jong(m[1]) === 'ㄹ', cat: '띄어쓰기: 수·것·때·줄·적', f: m => m[1] + ' 줄 ' + m[3], why: "'줄'은 '방법'을 뜻하는 단어이라 띄어 써요. (할 줄 알다)" },
    { re: /([가-힣])(적)(이|있|없)/g, test: m => jong(m[1]) === 'ㄴ', cat: '띄어쓰기: 수·것·때·줄·적', f: m => m[1] + ' 적' + (m[3] === '이' ? '이' : ' ' + m[3]), why: "'적'은 '때'를 뜻하는 단어이라 띄어 써요. (가 본 적이 있다)" },
    { re: /([가-힣])지(않|못)/g, test: () => true, cat: '띄어쓰기: -지 않다/못하다', f: m => m[1] + '지 ' + m[2], why: "'-지 않다', '-지 못하다'는 '지' 뒤를 띄어 써요." },
    { re: /^(우리)(집|반|엄마|아빠|학교|동네|가족|선생님)/g, test: () => true, cat: '띄어쓰기: 단어 사이', f: m => m[1] + ' ' + m[2], why: "'우리'와 뒤의 단어은 따로따로라서 띄어 써요. (우리 집, 우리 엄마)" }
  ];

  /* ---------- 4) 사전 검사 결과에 붙일 이유 ---------- */
  const PAIRS = [
    [['ㅐ', 'ㅔ'], "'ㅐ'와 'ㅔ'는 소리가 거의 같아서 헷갈리기 쉬워요."],
    [['ㅒ', 'ㅖ'], "'ㅒ'와 'ㅖ'는 소리가 비슷해서 헷갈리기 쉬워요."],
    [['ㅙ', 'ㅚ'], "'ㅙ'와 'ㅚ'는 소리가 비슷해요. '되어'를 줄이면 '돼'처럼 'ㅙ'가 돼요."],
    [['ㅞ', 'ㅚ'], "'ㅞ'와 'ㅚ'는 소리가 비슷해서 헷갈리기 쉬워요."],
    [['ㅙ', 'ㅞ'], "'ㅙ'와 'ㅞ'는 소리가 비슷해서 헷갈리기 쉬워요."],
    [['ㅢ', 'ㅣ'], "'ㅢ'는 [이]로 소리 날 때가 많아서 헷갈리기 쉬워요."],
    [['ㅓ', 'ㅗ'], "'ㅓ'와 'ㅗ'는 모양이 비슷해요. 천천히 다시 보세요."],
    [['ㅏ', 'ㅓ'], "'ㅏ'와 'ㅓ'는 방향만 달라요. 천천히 다시 보세요."],
    [['ㅗ', 'ㅜ'], "'ㅗ'와 'ㅜ'는 방향만 달라요. 천천히 다시 보세요."]
  ];
  function explain(o, f) {
    if (o.replace(/ /g, '') === f.replace(/ /g, '')) return "띄어쓰기가 달라요. 단어과 단어 사이는 띄어 써요.";
    const a = [...o], b = [...f];
    if (a.length === b.length) {
      const diffs = [];
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diffs.push(i);
      if (diffs.length === 1) {
        const i = diffs[0], x = dec(a[i]), y = dec(b[i]);
        if (x && y) {
          if (x[0] === y[0] && x[2] === y[2]) {
            for (const [p, why] of PAIRS) if (p.includes(x[1]) && p.includes(y[1])) return why;
            return `'${a[i]}'이(가) 아니라 '${b[i]}'예요. 모음을 혼동한 경우예요.`;
          }
          if (x[1] === y[1] && x[2] === y[2]) return `'${a[i]}'이(가) 아니라 '${b[i]}'예요. 첫소리가 비슷해서 헷갈리기 쉬워요.`;
          if (x[0] === y[0] && x[1] === y[1]) {
            if (!y[2]) return `'${b[i]}'에는 받침이 없어요.`;
            if (!x[2]) return `'${b[i]}'에는 '${y[2]}' 받침이 있어요. 소리가 뒤로 넘어가서 빠뜨리기 쉬워요.`;
            return `받침이 '${x[2]}'이(가) 아니라 '${y[2]}'예요. 뒤에 '-아/-어'를 붙여 발음하면 받침을 구별할 수 있어요.`;
          }
        }
      }
      if (diffs.length === 2 && diffs[1] === diffs[0] + 1) {
        const i = diffs[0];
        const x1 = dec(a[i]), x2 = dec(a[i + 1]), y1 = dec(b[i]), y2 = dec(b[i + 1]);
        if (x1 && x2 && y1 && y2 && x1[2] === '' && x2[0] === 'ㅇ' && y1[2] && y2[0] === 'ㅇ') return `'${b[i]}'의 받침 '${y1[2]}'이(가) 뒤로 넘어가서 소리 나요. 소리 나는 대로 쓰지 말고 원래 모양을 써요.`;
        if (x1 && x2 && y1 && y2 && x1[2] && y1[2] === '' && y2[0] === 'ㅇ') return `'${b[i]}'에는 받침이 없어요. 소리 나는 대로 쓰면 헷갈리기 쉬워요.`;
      }
    }
    return "사전에 없는 단어이에요. 아래 후보 중에서 의도한 단어를 고르세요.";
  }

  const jamo = w => [...w].map(c => (dec(c) || [c, '', '']).join('')).join('');
  function jdist(a, b) {
    a = jamo(a); b = jamo(b);
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function explainCat(o, f) {
    if (o.replace(/ /g, '') === f.replace(/ /g, '')) return '띄어쓰기: 단어 사이';
    const a = [...o], b = [...f];
    if (a.length === b.length) {
      const diffs = [];
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diffs.push(i);
      if (diffs.length === 1) {
        const x = dec(a[diffs[0]]), y = dec(b[diffs[0]]);
        if (x && y) {
          if (x[0] === y[0] && x[2] === y[2]) {
            const v = [x[1], y[1]].sort().join('');
            const map = { 'ㅐㅔ': 'ㅐ/ㅔ', 'ㅒㅖ': 'ㅒ/ㅖ', 'ㅙㅚ': '되/돼', 'ㅚㅞ': 'ㅙ/ㅚ/ㅞ', 'ㅙㅞ': 'ㅙ/ㅚ/ㅞ', 'ㅢㅣ': 'ㅢ/ㅣ' };
            if (map[v]) return map[v];
            if (['ㅏㅓ', 'ㅗㅜ', 'ㅓㅗ', 'ㅏㅗ', 'ㅓㅜ'].includes(v)) return '모음 방향 (ㅏㅓㅗㅜ)';
            return '모음';
          }
          if (x[1] === y[1] && x[2] === y[2]) return '첫소리 자음';
          if (x[0] === y[0] && x[1] === y[1]) return '받침';
        }
      }
      if (diffs.length === 2 && diffs[1] === diffs[0] + 1) return '받침 (소리가 넘어감)';
    }
    return '사전에 없는 단어';
  }

  /* ---------- 5) 소리·모양이 비슷한 단어 후보 ----------
     사전 제안이 엉뚱할 때를 위해, 소리가 비슷하게 나는 쪽으로 글자를 조금씩 바꿔 가며
     사전에 있는 단어를 찾아요. 바꾸는 비용이 낮은 순서(더 비슷한 순서)로 보여 줘요. */
  const CH = [...CHO], JU = [...JUNG];
  const comp = (c, v, j) => String.fromCharCode(H0 + (CH.indexOf(c) * 21 + JU.indexOf(v)) * 28 + JONG.indexOf(j));
  const groups = (list) => { const m = {}; for (const [g, cost] of list) for (const a of g) for (const b of g) if (a !== b) (m[a] = m[a] || []).push([b, cost]); return m; };
  const CHO_SIM = groups([[['ㄱ', 'ㅋ', 'ㄲ'], .4], [['ㄷ', 'ㅌ', 'ㄸ'], .4], [['ㅂ', 'ㅍ', 'ㅃ'], .4], [['ㅈ', 'ㅊ', 'ㅉ'], .4], [['ㅅ', 'ㅆ'], .4], [['ㄴ', 'ㄹ'], .7], [['ㅇ', 'ㅎ'], .7]]);
  const JU_SIM = groups([[['ㅐ', 'ㅔ'], .3], [['ㅒ', 'ㅖ'], .3], [['ㅚ', 'ㅙ', 'ㅞ'], .3], [['ㅢ', 'ㅣ'], .4], [['ㅟ', 'ㅣ'], .5], [['ㅏ', 'ㅓ'], .5], [['ㅗ', 'ㅜ'], .5], [['ㅓ', 'ㅕ'], .5], [['ㅝ', 'ㅓ'], .5], [['ㅘ', 'ㅏ'], .5], [['ㅏ', 'ㅑ'], .6], [['ㅗ', 'ㅛ'], .6], [['ㅜ', 'ㅠ'], .6], [['ㅡ', 'ㅜ'], .6], [['ㅡ', 'ㅓ'], .6], [['ㅕ', 'ㅖ'], .6], [['ㅑ', 'ㅕ'], .6]]);
  const JO_SIM = groups([[['ㄷ', 'ㅅ', 'ㅆ', 'ㅈ', 'ㅊ', 'ㅌ', 'ㅎ'], .3], [['ㄱ', 'ㄲ', 'ㅋ', 'ㄳ', 'ㄺ'], .3], [['ㅂ', 'ㅍ', 'ㅄ', 'ㄼ', 'ㄿ'], .3], [['ㄴ', 'ㄵ', 'ㄶ'], .3], [['ㄹ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㅀ', 'ㄻ', 'ㄺ'], .4], [['ㅁ', 'ㄻ'], .3], [['ㄴ', 'ㅇ', 'ㅁ'], .6]]);
  const OBS = 'ㄱㄷㅂㅅㅆㅈㅊㅌㅍㅎㄲㅋ';
  const ADD_J = ['ㅅ', 'ㅆ', 'ㅈ', 'ㄷ', 'ㅌ', 'ㅊ', 'ㄱ', 'ㅂ', 'ㅍ', 'ㅎ', 'ㄴ', 'ㄹ', 'ㅁ', 'ㅇ'];
  const SPLIT = { 'ㄳ': ['ㄱ', 'ㅅ'], 'ㄵ': ['ㄴ', 'ㅈ'], 'ㄶ': ['ㄴ', 'ㅎ'], 'ㄺ': ['ㄹ', 'ㄱ'], 'ㄻ': ['ㄹ', 'ㅁ'], 'ㄼ': ['ㄹ', 'ㅂ'], 'ㄽ': ['ㄹ', 'ㅅ'], 'ㄾ': ['ㄹ', 'ㅌ'], 'ㄿ': ['ㄹ', 'ㅍ'], 'ㅀ': ['ㄹ', 'ㅎ'], 'ㅄ': ['ㅂ', 'ㅅ'] };
  const PAL = 'ㅣㅕㅑㅛㅠ';
  // 각 바꿈: [새 글자들, 비용, 발음이 그대로인지]
  function neighbors(S) {
    const out = [];
    const put = (i, c, v, j, cost, p) => { const T = S.slice(); T[i] = [c, v, j]; out.push([T, cost, !!p]); };
    const put2 = (i, a, b, cost, p) => { const T = S.slice(); T[i] = a; T[i + 1] = b; out.push([T, cost, !!p]); };
    const TENSE = { 'ㄲ': 'ㄱ', 'ㄸ': 'ㄷ', 'ㅃ': 'ㅂ', 'ㅆ': 'ㅅ', 'ㅉ': 'ㅈ' };
    const NEU = 'ㄷㅅㅆㅈㅊㅌㅎ';
    for (let i = 0; i < S.length; i++) {
      const [c, v, j] = S[i];
      const n = i + 1 < S.length ? S[i + 1] : null, nextC = n ? n[0] : null;
      const prevJ = i > 0 ? S[i - 1][2] : '';
      // 첫소리: 된소리되기 되돌림 (마싣따 → 마싣다, 일꼬 → 일고)
      if (TENSE[c] && prevJ && prevJ !== 'ㅇ') put(i, TENSE[c], v, j, .2, true);
      for (const [b, k] of CHO_SIM[c] || []) put(i, b, v, j, k);
      // ㄹ이 [ㄴ]으로 소리 남 (종노 → 종로, 심니 → 심리)
      if (c === 'ㄴ' && (prevJ === 'ㅇ' || prevJ === 'ㅁ')) put(i, 'ㄹ', v, j, .2, true);
      // ㄴ이 [ㄹ]로 소리 남 (실라 → 신라)
      if (c === 'ㄹ' && prevJ === 'ㄹ') put(i, 'ㄴ', v, j, .3, true);
      if (PAL.includes(v)) { if (c === 'ㅊ') put(i, 'ㅌ', v, j, .3); if (c === 'ㅈ') put(i, 'ㄷ', v, j, .3); if (c === 'ㅌ') put(i, 'ㅊ', v, j, .3); if (c === 'ㄷ') put(i, 'ㅈ', v, j, .3); }
      for (const [b, k] of JU_SIM[v] || []) put(i, c, b, j, k, k <= .3);
      if (j) {
        for (const [b, k] of JO_SIM[j] || []) put(i, c, v, b, k, k <= .3 && nextC && nextC !== 'ㅇ' && NEU.includes(j) === NEU.includes(b));
        put(i, c, v, '', OBS.includes(j) && nextC && nextC !== 'ㅇ' ? .5 : .6);
        // 받침이 뒤 글자로 넘어가는 소리 (붙이 → 부티)
        if (nextC === 'ㅇ') {
          const sp = SPLIT[j];
          if (sp) put2(i, [c, v, sp[0]], [sp[1], n[1], n[2]], .2, true);
          else if (CH.includes(j) && j !== 'ㅇ') put2(i, [c, v, ''], [j, n[1], n[2]], .2, true);
        }
        // 콧소리되기 되돌림 (궁물 → 국물, 민는 → 믿는, 밤물 → 밥물)
        if (nextC === 'ㄴ' || nextC === 'ㅁ') {
          if (j === 'ㅇ') put(i, c, v, 'ㄱ', .2, true);
          if (j === 'ㅁ') put(i, c, v, 'ㅂ', .2, true);
          if (j === 'ㄴ') for (const b of 'ㄷㅅㅆㅈㅊㅌ') put(i, c, v, b, .25, true);
        }
        // 유음화 되돌림 (설랄 → 설날)
        if (j === 'ㄹ' && nextC === 'ㄹ') put(i, c, v, 'ㄴ', .3, true);
        // 같은 소리가 겹침: 안났다 → 않았다
        if ((j === 'ㄴ' || j === 'ㄹ') && nextC === j) put2(i, [c, v, j === 'ㄴ' ? 'ㄶ' : 'ㅀ'], ['ㅇ', n[1], n[2]], .2, true);
      } else {
        // 뒤 첫소리와 같은 자리에서 나는 받침은 소리가 묻혀서 빠뜨리기 쉬워요 (부디쳐 → 부딪쳐)
        const PL = nextC && ('ㄷㅌㄸㅈㅊㅉㅅㅆ'.includes(nextC) ? 'ㄷㅅㅆㅈㅊㅌ' : 'ㄱㅋㄲ'.includes(nextC) ? 'ㄱㄲㅋ' : 'ㅂㅍㅃ'.includes(nextC) ? 'ㅂㅍ' : '');
        for (const b of ADD_J) put(i, c, v, b, PL && PL.includes(b) ? .2 : .6, PL && PL.includes(b) && 'ㄸㅉㅆㄲㅃ'.includes(nextC));
        // 뒤 글자 첫소리를 받침으로 되돌림 (부티 → 붙이, 마시 → 맛이)
        if (nextC && nextC !== 'ㅇ' && JONG.includes(nextC)) put2(i, [c, v, nextC], ['ㅇ', n[1], n[2]], .2, true);
        // 구개음화 되돌림 (해도지 → 해돋이, 가치 → 같이)
        if ((nextC === 'ㅈ' || nextC === 'ㅊ') && (n[1] === 'ㅣ' || n[1] === 'ㅕ')) put2(i, [c, v, nextC === 'ㅈ' ? 'ㄷ' : 'ㅌ'], ['ㅇ', n[1], n[2]], .2, true);
        if (nextC === 'ㅊ' && n[1] === 'ㅣ') put2(i, [c, v, 'ㄷ'], ['ㅎ', n[1], n[2]], .3, true);
      }
      if (nextC) {
        // 'ㅎ' 받침과 뒤 첫소리가 합쳐 거센소리가 남 (어떻게 → [어떠케])
        const AS = { 'ㄱ': 'ㅋ', 'ㄷ': 'ㅌ', 'ㅈ': 'ㅊ' }, RA = { 'ㅋ': 'ㄱ', 'ㅌ': 'ㄷ', 'ㅊ': 'ㅈ' };
        if ((j === 'ㅎ' || j === 'ㄶ' || j === 'ㅀ') && AS[nextC]) put2(i, [c, v, j === 'ㅎ' ? '' : j === 'ㄶ' ? 'ㄴ' : 'ㄹ'], [AS[nextC], n[1], n[2]], .2, true);
        if (RA[nextC] && (!j || j === 'ㄴ' || j === 'ㄹ')) put2(i, [c, v, !j ? 'ㅎ' : j === 'ㄴ' ? 'ㄶ' : 'ㅀ'], [RA[nextC], n[1], n[2]], .2, true);
        // 겹받침이 뒤로 넘어가는 소리 (업써서 → 없어서, 안자서 → 앉아서)
        const DJ = { 'ㄱㅅ': 'ㄳ', 'ㄱㅆ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅉ': 'ㄵ', 'ㄹㄱ': 'ㄺ', 'ㄹㄲ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ', 'ㄹㅃ': 'ㄼ', 'ㄹㅌ': 'ㄾ', 'ㄹㅅ': 'ㄽ', 'ㄹㅍ': 'ㄿ', 'ㅂㅅ': 'ㅄ', 'ㅂㅆ': 'ㅄ' };
        const d2 = DJ[j + nextC];
        if (d2) put2(i, [c, v, d2], ['ㅇ', n[1], n[2]], .2, true);
        // 모음 앞에서 소리 나지 않는 'ㅎ' 받침 (조아서 → 좋아서, 시러서 → 싫어서)
        if (nextC === 'ㅇ' && (!j || j === 'ㄴ' || j === 'ㄹ')) put(i, c, v, !j ? 'ㅎ' : j === 'ㄴ' ? 'ㄶ' : 'ㅀ', .3, true);
        // 겹받침 중 하나만 소리 남 (일고 → 읽고, 널따 → 넓다, 안꼬 → 앉고)
        if (j === 'ㄹ' && 'ㄱㄲ'.includes(nextC)) put(i, c, v, 'ㄺ', .2, true);
        if (j === 'ㄹ' && 'ㄷㄸㄲㅉㅆ'.includes(nextC)) put(i, c, v, 'ㄼ', .3, true);
        if (j === 'ㄴ' && 'ㄱㄲㄷㄸㅈㅉ'.includes(nextC)) put(i, c, v, 'ㄵ', .3, true);
        if (j === 'ㄱ' && nextC !== 'ㅇ') put(i, c, v, 'ㄺ', .3, true);
        if (j === 'ㅁ' && nextC !== 'ㅇ') put(i, c, v, 'ㄻ', .3, true);
        if (j === 'ㅂ' && nextC !== 'ㅇ') put(i, c, v, 'ㅄ', .3, true);
      }
      // 글자 순서 바뀜
      if (n) put2(i, n, S[i], .6);
      // 'ㅇ'으로 시작하는 군글자 빼기 (가이다 → 가다)
      if (c === 'ㅇ' && !j && S.length > 2) { const T = S.slice(); T.splice(i, 1); out.push([T, .7, false]); }
    }
    return out;
  }
  const WHY_SOUND = (o, f) => `발음은 같지만 표기가 달라요. [${o}]처럼 소리 나도 적을 때는 원래 모양대로 '${f}'라고 써요. 받침이 뒤로 넘어가거나 소리가 바뀌는 곳을 조심하세요.`;
  function soundAlikes(word, speller, max, budget, timeMs) {
    const S0 = [...word].map(ch => dec(ch));
    if (S0.some(x => !x)) return [];
    const key = S => S.map(([c, v, j]) => comp(c, v, j)).join('');
    const seen = new Map([[word, 0]]), found = [];
    // 비용은 0.1 단위라서 칸(바구니)별로 담아 두고 낮은 칸부터 꺼내요
    const LIMIT = budget || 1.2, MAXPOP = 3000, B = [], t0 = Date.now(), TMAX = timeMs || 400;
    for (let i = 0; i <= Math.round(LIMIT * 10); i++) B.push([]);
    B[0].push([S0, true]);
    let pops = 0;
    for (let b = 0; b < B.length && pops < MAXPOP && found.length < (max || 5); b++) {
      const cost = b / 10;
      while (B[b].length && pops < MAXPOP && found.length < (max || 5)) {
        if ((pops & 63) === 0 && Date.now() - t0 > TMAX) return found;
        const [S, pr] = B[b].pop();
        const w = key(S);
        if (seen.get(w) < cost) continue;
        pops++;
        if (cost > 0) { let ok = false; try { ok = speller.spell(w); } catch (e) { } if (ok && !found.some(f => f[0] === w)) found.push([w, cost, pr]); }
        for (const [T, k, p] of neighbors(S)) {
          const nb = b + Math.round(k * 10);
          if (nb >= B.length) continue;
          const w2 = key(T), c2 = nb / 10;
          const p2 = pr && p;
          if (seen.has(w2) && (seen.get(w2) < c2 || (seen.get(w2) === c2 && !p2))) continue;
          seen.set(w2, c2); B[nb].push([T, p2]);
        }
      }
    }
    return found;
  }

  /* 사전에 없지만 바른 말 (표준 준말, 칭호 + 님 등) */
  const ALLOW = new Set(['어디선가', '했던가', '였던가', '그랬던가', '삐뚤빼뚤', '삐뚤빼뚤하다', '삐뚤빼뚤했다', '삐뚤빼뚤했지만', '그럼요', '그렇다던데', '그렇대요', '어떡해', '어떡해요', '어떡하지', '꿰서', '둘이서', '셋이서', '넷이서', '걔네들', '얘네들', '갖다줘', '갖다주다']);
  function allowed(w, speller) {
    const ok = x => { try { return speller.spell(x); } catch (e) { return true; } };
    if (ok(w) || ALLOW.has(w)) return true;
    // '켜다'의 지난 일: 켰다, 켰어, 켰는데 …
    if (/켰/.test(w) && ok(w.replace(/켰/g, '켜었'))) return true;
    // 수를 세는 말 (열두, 스물세 …)
    if (/^(열|스물|서른|마흔|쉰|예순|일흔|여든|아흔)(한|두|세|네|다섯|여섯|일곱|여덟|아홉)?(번|명|개|살|시|권|장|칸|마리|가지|째|번째)?(.*)$/.test(w)) { const m0 = w.match(/^(열|스물|서른|마흔|쉰|예순|일흔|여든|아흔)(한|두|세|네|다섯|여섯|일곱|여덟|아홉)?(번|명|개|살|시|권|장|칸|마리|가지|째|번째)?(.*)$/); if (!m0[4] || ok('사람' + m0[4]) || ok('나무' + m0[4])) return true; }
    // 붙여 쓰는 뒷말: 한 번뿐이야, 한 칸씩, 세 번째, 열 명쯤
    const sx = w.match(/^(.+?)(뿐|씩|쯤|째|짜리|끼리|님)(.*)$/);
    if (sx && ok(sx[1]) && (!sx[3] || ok('선생님' + sx[3]) || ok('나무' + sx[3]))) return true;
    // 칭호·직위 + 님 (세종대왕님이, 사장님께서): 앞말이 사전에 있고 뒤 조사도 바르면 맞아요
    const m = w.match(/^(.{2,})님(.*)$/);
    if (m && ok(m[1]) && ok('선생님' + m[2])) return true;
    return false;
  }
  /* ---------- 공통 ---------- */
  const PUNCT_END = /[.?!…~]$/;
  // 한 번 찾은 후보는 다시 교정할 때도 그대로 써요 (같은 글을 고치고 다시 교정하면 훨씬 빨라요)
  const MEMO = new Map();
  function check(text, speller, ignore) {
    const out = [];
    const taken = (s, e) => out.some(x => x.s < e && s < x.e);
    const add = (s, e, f, type, why, alts, cat) => {
      if (s >= e || taken(s, e)) return false;
      const o = text.slice(s, e);
      if (f !== null && o === f) return false;
      out.push({ s, e, o, f, type, why, alts: alts || [], cat: cat || type });
      return true;
    };

    // 어절(띄어쓰기 단위) 목록
    const toks = [];
    const tre = /[^\s]+/g; let m;
    while ((m = tre.exec(text))) toks.push({ s: m.index, e: m.index + m[0].length, w: m[0] });

    // 3) 문장부호 (먼저 위치가 작은 것)
    // 부호 앞 띄어쓰기
    for (const mm of text.matchAll(/([가-힣a-zA-Z0-9])( +)([.,?!])(?=\s|$)/g)) {
      const s = mm.index, e = s + mm[0].length;
      add(s, e, mm[1] + mm[3], '문장부호', "마침표, 쉼표, 물음표, 느낌표는 앞 글자에 붙여 써요.", null, '부호 앞뒤 띄어쓰기');
    }
    // 부호 뒤 띄어쓰기 빠짐
    for (const mm of text.matchAll(/([가-힣])([.,?!])([가-힣])/g)) {
      const s = mm.index, e = s + 3;
      add(s, e, mm[1] + mm[2] + ' ' + mm[3], '문장부호', "문장부호 다음에는 한 칸 띄우고 다음 말을 써요.", null, '부호 앞뒤 띄어쓰기');
    }
    // 쉼표/마침표 겹침
    for (const mm of text.matchAll(/,{2,}|\.,|,\./g)) add(mm.index, mm.index + mm[0].length, mm[0][0] === ',' && mm[0].length > 1 && !mm[0].includes('.') ? ',' : '.', '문장부호', "문장부호는 하나만 써요.", null, '부호 겹침');
    // 물음 말 + 마침표
    for (const mm of text.matchAll(/([가-힣]*(?:니|냐|까|나요|가요|래요|을까|ㄹ까))\./g)) {
      const w = mm[1];
      if (!/(니|냐|까)$/.test(w)) continue;
      if (/(으니|하니|다니|보니|었니까|으니까|니까)$/.test(w) && !/[었았했]니$/.test(w)) continue; // '-니까' 등 이유
      const s = mm.index + w.length;
      add(mm.index + w.length - 1, s + 1, w.slice(-1) + '?', '문장부호', "묻는 문장 끝에는 물음표(?)를 써요.", null, '물음표');
    }
    // 큰따옴표 짝
    {
      let line0 = 0;
      for (const line of text.split('\n')) {
        const qs = [...line.matchAll(/["“”]/g)];
        const straight = qs.filter(q => q[0] === '"').length;
        const open = qs.filter(q => q[0] === '“').length, close = qs.filter(q => q[0] === '”').length;
        if (straight % 2 === 1 || open !== close) {
          const last = qs[qs.length - 1];
          // 마지막 따옴표 이후 줄 끝에 닫는 따옴표 제안 (여는 따옴표가 하나 남은 경우)
          const lastIsOpen = straight % 2 === 1 ? true : open > close;
          if (lastIsOpen) {
            const endIdx = line0 + line.replace(/\s+$/, '').length;
            const s = Math.max(line0 + last.index + 1, endIdx - 1);
            const piece = text.slice(s, endIdx);
            add(s, endIdx, piece + (last[0] === '“' ? '”' : '"'), '문장부호', "여는 따옴표에는 닫는 따옴표가 짝으로 있어야 해요. 닫는 위치가 맞는지 확인하세요.", null, '따옴표 짝');
          } else {
            add(line0 + last.index, line0 + last.index + 1, null, '문장부호', "닫는 따옴표만 있어요. 대사가 시작되는 곳에 여는 따옴표를 넣으세요.", null, '따옴표 짝');
          }
        }
        line0 += line.length + 1;
      }
    }
    // 문장 끝 마침표 빠짐 (줄 끝, 또는 문장이 끝난 뒤 다음 문장이 바로 이어질 때)
    const ENDQ = /(니|냐|까)$/;
    const ENDS = /(다|요|죠|네|자|라|어|아|지|야|해|게|래|걸|군|구나|거든|잖아)$/;
    const ENDS_STRONG = /(었다|았다|였다|했다|ㅆ다|니다|어요|아요|해요|예요|에요|죠|거든요|네요|래요|군요|구나|잖아|였어|었어|았어|했어)$/;
    const ENDQ_STRONG = /(었니|았니|했니|였니|었냐|았냐|했냐|였냐|느냐|나요|까요|을까요|ㄹ까요)$/;
    const WHY_END = "여기서 문장이 끝나는 것 같아요. 문장이 끝나면 마침표(.)를 찍어요.";
    const WHY_Q = "묻는 말로 끝나는 문장이에요. 묻는 문장 끝에는 물음표(?)를 써요.";
    const WHY_QUOTE = "대사도 문장이 끝나면 부호를 찍어요. 부호는 닫는 따옴표 앞에 와요.";
    const WHY_QUOTE_Q = "묻는 대사예요. 닫는 따옴표 앞에 물음표(?)를 써요.";
    // 제목 줄: 글의 첫 줄이 짧고(세 어절 이하) 그 다음이 빈 줄이거나 글 끝이면 건너뜀
    const firstLineEnd = (() => { const m0 = text.match(/^\s*/)[0].length; const nl = text.indexOf('\n', m0); return nl < 0 ? text.length : nl; })();
    const firstLine = text.slice(0, firstLineEnd).trim();
    const titleLike = firstLine.split(/\s+/).length <= 3 && /^\s*(\n|$)/.test(text.slice(firstLineEnd + 1)) && !/[.?!]$/.test(firstLine);
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      const core = t.w.replace(/["'”’)\]]+$/, '');
      if (!core || !isH(core[core.length - 1])) continue;
      const after = text.slice(t.e, t.e + 2);
      const lineEnd = after === '' || after[0] === '\n';
      const quoteClose = /["”’']$/.test(t.w);
      const at = t.s + core.length - 1;
      const isQ = ENDQ.test(core) && !/(니까|으니|하니|보니|다니)$/.test(core);
      if (titleLike && t.e <= firstLineEnd) continue;
      if (quoteClose) {
        // 대사 끝: "어디 가니" → "어디 가니?"
        if (isQ) add(at, at + 1, core.slice(-1) + '?', '문장부호', WHY_QUOTE_Q, null, '물음표');
        else if (ENDS.test(core)) add(at, at + 1, core.slice(-1) + '.', '문장부호', WHY_QUOTE, null, '마침표 빠짐');
      } else if (lineEnd) {
        // 줄의 첫 어절 하나뿐이면 제목일 수 있으니 건너뜀
        const lineStart = text.lastIndexOf('\n', t.s - 1) + 1;
        if (lineStart === t.s) continue;
        if (isQ) { if (add(at, at + 1, core.slice(-1) + '?', '문장부호', WHY_Q, null, '물음표')) continue; }
        else if (ENDS.test(core)) add(at, at + 1, core.slice(-1) + '.', '문장부호', WHY_END, null, '마침표 빠짐');
      } else if (core === t.w) {
        const next = toks[i + 1];
        if (!next || !/^[가-힣"“]/.test(next.w) || /^(하고|라고|며|고|면서|는데|라며|하며|하는|하던|한|할)/.test(next.w)) continue;
        if (ENDQ_STRONG.test(core)) add(at, at + 1, core.slice(-1) + '?', '문장부호', WHY_Q, null, '물음표');
        else if (ENDS_STRONG.test(core) || (core.length >= 2 && core.endsWith('다') && jong(core[core.length - 2]) === 'ㅆ')) add(at, at + 1, core.slice(-1) + '.', '문장부호', WHY_END, null, '마침표 빠짐');
      }
    }

    // 1) 자주 틀리는 표기 & 2) 띄어쓰기 — 어절별
    for (let ti = 0; ti < toks.length; ti++) {
      const t = toks[ti];
      // '몇 일', '어의가 없' 처럼 두 어절 규칙
      if (ti + 1 < toks.length && /\s/.test(text[t.e]) && text[t.e] !== '\n') {
        const two = text.slice(t.s, toks[ti + 1].e);
        for (const r of TWO) {
          r.re.lastIndex = 0; const mm = r.re.exec(two);
          if (mm) add(t.s + mm.index, t.s + mm.index + mm[0].length, r.f, '맞춤법', r.why, null, r.cat);
        }
      }
      for (const r of ONE) {
        r.re.lastIndex = 0; let mm;
        while ((mm = r.re.exec(t.w))) {
          if (r.f === '돼요' && /되요(?=일)/.test(t.w)) continue;
          add(t.s + mm.index, t.s + mm.index + mm[0].length, r.f, /^(안|않|할꺼|갈꺼|볼꺼|먹을꺼|내꺼|니꺼)/.test(mm[0]) || / /.test(r.f) ? '띄어쓰기' : '맞춤법', r.why, null, r.cat);
        }
      }
      for (const r of SPACE) {
        r.re.lastIndex = 0; let mm;
        while ((mm = r.re.exec(t.w))) {
          if (!r.test(mm, t.w, mm.index)) continue;
          add(t.s + mm.index, t.s + mm.index + mm[0].length, r.f(mm), '띄어쓰기', r.why, null, r.cat);
        }
      }
      // 앞 어절이 '-지'로 끝나고 '안았/안아' 가 오면 '않'
      if (ti > 0 && /지$/.test(toks[ti - 1].w) && /^안(았|아|고|는|을|게|기|은)/.test(t.w)) {
        add(t.s, t.s + 1, '않', '맞춤법', "'-지 않다'처럼 뒤에 올 때는 '않'을 써요. '않'은 '아니하'를 줄인 말이에요.", null, '안/않');
      }
    }

    // 3-1) 사전에 있는 다른 말과 모양이 같아서 사전 검사로는 못 잡는, 소리 나는 대로 쓴 말
    const SOUND_FIX = { '어떠케': '어떻게', '어떡게': '어떻게', '일거': '읽어', '일거서': '읽어서', '마니': '많이', '마자': '맞아' };
    const VERBISH = /^(가|갔|가자|가요|놀|먹|하|했|해|살|다니|웃|걷|보|봤|자|잤|공부|타|탔|만들|만들|오|왔|와|뛰|달리|싸우|싸웠|지내|쓰|썼|읽|그리|그렸|해야|할)/;
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i], lead = t.w.match(/^[^가-힣]*/)[0].length;
      const core = t.w.slice(lead).replace(/[^가-힣]+$/, ''), s0 = t.s + lead;
      if (!core) continue;
      const prev = i > 0 ? toks[i - 1].w.replace(/[^가-힣]+$/, '') : '', next = i + 1 < toks.length ? toks[i + 1].w.replace(/^[^가-힣]+/, '') : '';
      const prevEnd = i > 0 && !/[.?!…"”]$/.test(toks[i - 1].w);
      if (SOUND_FIX[core]) { add(s0, s0 + core.length, SOUND_FIX[core], '맞춤법', WHY_SOUND(core, SOUND_FIX[core]), null, '소리 나는 대로 씀'); continue; }
      // 가치 놀았다 / 친구랑 가치 → 같이
      if (core === '가치' && (VERBISH.test(next) || (prevEnd && /(랑|이랑|와|과|하고|함께|모두|다)$/.test(prev)))) { add(s0, s0 + 2, '같이', '맞춤법', "'함께'라는 뜻이면 '같이'라고 써요. 소리는 [가치]로 나지만 '같다'에서 온 말이라 'ㅌ' 받침을 써요. ('가치'는 값어치라는 뜻이에요)", null, '소리 나는 대로 씀'); continue; }
      // 할 수 업다 → 할 수 없다
      if (prev === '수' && prevEnd && /^업(다|어|었|는|고|지|을|으|겠|기|네|잖)/.test(core)) { add(s0, s0 + 1, '없', '맞춤법', "'할 수 없다'의 '없다'예요. 소리는 [업따]로 나지만 받침은 'ㅄ'이에요. ('업다'는 등에 업는다는 뜻)", null, '받침'); continue; }
      // 먹고 이따 → 먹고 있다
      if (/^이따$/.test(core) && prevEnd && /[가-힣]고$/.test(prev)) { add(s0, s0 + 2, '있다', '맞춤법', "'-고 있다'의 '있다'예요. 소리는 [읻따]로 나지만 '있다'라고 써요. ('이따'는 '조금 뒤에'라는 뜻)", null, '소리 나는 대로 씀'); continue; }
      // 정답을 맞췄다 → 맞혔다
      if (prevEnd && /^(정답|답|문제|퀴즈|수수께끼|과녁)(을|를|도)?$/.test(prev) && /^맞(췄|추|춰|춘|출)/.test(core)) { const m2 = core.match(/^맞(췄|추|춰|춘|출)/)[1]; const to = { '췄': '혔', '추': '히', '춰': '혀', '춘': '힌', '출': '힐' }[m2]; add(s0 + 1, s0 + 2, to, '맞춤법', "정답을 알아내는 건 '맞히다'예요. '맞추다'는 서로 맞대어 비교하거나 짝을 맞출 때 써요.", null, '헷갈리는 단어'); continue; }
      // 받침 있는 말 + 이였다 → 이었다 (다행이였다 → 다행이었다)
      { const k = core.indexOf('이였'); if (k > 0 && jong(core[k - 1])) { add(s0 + k, s0 + k + 2, '이었', '맞춤법', "받침 있는 말 뒤에는 '이었다'를 써요. ('이' + '었다') 받침이 없으면 '였다'예요. (학생이었다, 친구였다)", null, '-이었다/-였다'); continue; } }
      // -ㄹ께 / -ㄹ껄 → -ㄹ게 / -ㄹ걸
      { const m3 = core.match(/([가-힣])(께|껄)(요)?$/); if (m3 && jong(m3[1]) === 'ㄹ' && core.length >= 2 && !/(을께|할께|갈께|줄께|볼께|올께)$/.test(core.slice(0, m3.index + 2)) ) { const k = s0 + m3.index + 1; add(k, k + 1, m3[2] === '께' ? '게' : '걸', '맞춤법', "'-ㄹ게', '-ㄹ걸'은 소리가 [께], [껄]로 나도 '게', '걸'로 써요. (만들게, 할걸)", null, '-ㄹ게(께)'); } }
    }

    // 4) 사전 검사
    if (speller) {
      const started = Date.now(), timeLeft = 2500, memo = MEMO;
      if (MEMO.size > 3000) MEMO.clear();
      for (const t of toks) {
        const lead = t.w.match(/^[^가-힣]*/)[0].length;
        const coreFull = t.w.slice(lead).replace(/[^가-힣]+$/, '');
        if (!coreFull || /[^가-힣]/.test(coreFull)) continue; // 한글만 있는 단어만
        const s = t.s + lead, e = s + coreFull.length;
        if (taken(s, e)) continue;
        if (ignore && [...ignore].some(st => coreFull.startsWith(st))) continue;
        if (coreFull.length < 2) continue;
        if (allowed(coreFull, speller)) continue;
        // 같은 단어를 여러 번 썼으면 한 번 찾은 후보를 다시 써요
        let sug = [], score, pron = new Set();
        if (memo.has(coreFull)) [sug, score, pron] = memo.get(coreFull);
        else {
        try { sug = speller.suggest(coreFull).filter(x => x && x !== coreFull).slice(0, 6); } catch (er) { }
        // 칭호·직위 뒤 '님'은 붙여 써요: 띄우라는 제안은 빼요
        sug = sug.filter(x => !/ 님/.test(x));
        // 자주 틀리는 표기 규칙에 걸리는 후보(예: 되서)는 빼요
        const badForm = x => ONE.some(r => { r.re.lastIndex = 0; return r.re.test(x); });
        sug = sug.filter(x => !badForm(x));
        // 사전 제안 + 소리·모양이 비슷한 단어 후보를 '비슷한 순서'로 합침
        score = new Map();
        sug.forEach((x, k) => score.set(x, / /.test(x) ? (x.replace(/ /g, '') === coreFull ? .65 : 1.2) : .25 + .35 * jdist(coreFull, x) + k * .01));
        const left = timeLeft - (Date.now() - started);
        if (left > 0) {
          // 먼저 가까운 후보만 빠르게 찾고, 없을 때만 더 멀리 찾아요
          let near = soundAlikes(coreFull, speller, 5, .7, Math.min(120, left));
          if (!near.length && Date.now() - started < timeLeft) near = soundAlikes(coreFull, speller, 5, 1.2, Math.min(250, timeLeft - (Date.now() - started)));
          for (const [x, c0, pr] of near.filter(n => !badForm(n[0]))) { const c = pr ? c0 - .1 : c0; if (pr) pron.add(x); if (!score.has(x) || score.get(x) > c) score.set(x, c); }
        }
        sug = [...score.entries()].sort((a, b) => a[1] - b[1]).map(e => e[0]).slice(0, 5);
        memo.set(coreFull, [sug, score, pron]);
        }
        if (!sug.length) { if (add(s, e, null, '확인', "사전에 없는 단어이에요. 인물·지명 같은 고유명사라면 '고유명사로 등록'을 누르세요.", [], '사전에 없는 단어')) out[out.length - 1].dict = true; continue; }
        const nameLike = / (이|가|는|은|을|를|의|도|만|야|아|랑|와|과|에게|한테)[가-힣]{0,2}$/.test(sug[0]);
        // 비슷한 후보가 둘 이상 붙어 있으면 하나로 정하지 않고 고르게 해요
        const close = sug.length > 1 && score.get(sug[1]) - score.get(sug[0]) < (pron.has(sug[0]) && !pron.has(sug[1]) ? .1 : .2);
        const sounds = pron.has(sug[0]);
        const sure = !nameLike && !close && (sounds || jdist(coreFull, sug[0]) <= 1 || sug[0].replace(/ /g, '') === coreFull);
        // ㅐ/ㅔ, 받침처럼 한 곳만 다른 경우는 원래 유형 설명을 쓰고, 여러 곳이 다르면 '발음은 같지만 표기가 달라요'
        if (sure && sounds && (jdist(coreFull, sug[0]) > 1 || explainCat(coreFull, sug[0]) === '사전에 없는 단어' || explain(coreFull, sug[0]).startsWith('사전에 없는'))) {
          if (add(s, e, sug[0], '맞춤법', WHY_SOUND(coreFull, sug[0]), sug, '소리 나는 대로 씀')) { out[out.length - 1].dict = true; out[out.length - 1].pron = [...pron]; }
          continue;
        }
        if (add(s, e, sug[0], sure ? (sug[0].replace(/ /g, '') === coreFull ? '띄어쓰기' : '맞춤법') : '확인', sure ? explain(coreFull, sug[0]) : (score.get(sug[0]) <= .8 ? "사전에 없는 말이에요. 소리나 모양이 비슷한 단어 후보 중에서 쓰려던 단어를 골라 보세요. 맞는 게 없으면 직접 고쳐 쓸 수 있어요. 인물·지명 같은 고유명사라면 '고유명사로 등록'을 누르세요." : "사전에 없는 단어이에요. 아래 후보 중 의도한 단어가 있는지 확인하세요. 맞는 게 없으면 직접 고쳐 쓸 수 있어요. 인물·지명 같은 고유명사라면 '고유명사로 등록'을 누르세요."), sug, sure ? explainCat(coreFull, sug[0]) : '사전에 없는 단어')) { out[out.length - 1].dict = true; out[out.length - 1].pron = [...pron]; }
      }
    }
    out.sort((a, b) => a.s - b.s);
    return out;
  }
  const PART = /(이에게|에게서|이한테|한테|에게|이랑|이와|이는|이가|이의|이를|이도|이만|이야|이네|이에요|이었다|이었|는|은|가|의|를|을|이|도|만|야|아|랑|와|과|께서|께|에서|로|으로)$/;
  function stem(w) { const st = w.replace(PART, ''); return st.length >= 1 ? st : w; }
  root.KoChecker = { check, explain, explainCat, stem, soundAlikes, WHY_SOUND };
})(typeof self !== 'undefined' ? self : globalThis);
