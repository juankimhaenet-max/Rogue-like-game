# 네온러시 로비 대사

[중년기사 김봉식의 공식 소개](https://play.google.com/store/apps/details?hl=ko&id=com.maf.moneyhero)와 [플레이 기록](https://www.readonly.wiki/w/중년기사%20김봉식)을 참고해 전투 도중 짧게 혼잣말하는 흐름을 잡았다. 세 대원의 대사와 사건, 도구 별명은 네온러시를 위해 썼다.

대원당 100개 중 60개는 일상과 팀 이야기를 담은 `personal`에, 40개는 참고 자료별로 `facts`에 담았다. 아래 문서는 각 대사의 기술적 배경을 확인하는 용도다. 수치 예시는 설명용이고, 인물의 경험과 도구를 써 본 소감은 허구다. 실제 도구의 지원 범위는 버전과 이용 조건에 따라 달라질 수 있다.

[대사 순서](src/domain/dialogue.ts)는 대원별로 각 묶음을 섞어 다섯 번에 두 번 상식이 나오게 한다. 자동 출력과 터치가 같은 순서를 사용한다. 화면 이동과 대원 교체 중에는 순서를 유지하고, 새로고침하면 다시 섞는다. [로비](src/presentation/dialogue.ts)에서 대사를 보거나 넘겨도 게임 진행도는 변하지 않는다. 대사 설정만 이 브라우저에 저장한다.

## 장면이 바뀔 때

첫 등반 중 각 장의 5·15구역을 넘기면 [동료 무전](src/data/radio.json) 한 쌍이 열립니다. 무전 중 대원을 누르면 바로 그 대원의 일상 대사로 넘어갑니다. 자동 대사를 끄면 무전도 멈춥니다. 같은 구역에서 메뉴를 다녀와도 첫 문답을 반복하지 않습니다. 진행이 막히면 전원 차단에 쓸 단서를 말합니다. 첫 공연 이후에는 같은 장소를 다시 지날 때 그날의 기억을 떠올립니다.

## 키온 · 테겐남 · 개발자

로그부터 확인하는 현실파. 걱정된다는 말 대신 동료들 기기에 비상 호출 키를 달아 줬다. 키온은 개발 도구의 이름보다 자신이 겪은 오류와 상황을 먼저 이야기한다.

[대사 100개](src/data/dialogue/keyon.json)

| 자료 키 | 대사 수 | 참고한 기능과 출처 |
| --- | ---: | --- |
| `token` | 4 | [OpenAI · 토큰과 띄어쓰기, 언어별 토큰 수](https://help.openai.com/en/articles/4936856-understanding-and-counting-tokens) |
| `predict` | 2 | [Google · 언어 모델의 다음 토큰 예측](https://developers.google.com/machine-learning/crash-course/llm/transformers) |
| `attention` | 2 | [Google Research · 셀프 어텐션과 병렬 학습](https://research.google/blog/transformer-a-novel-neural-network-architecture-for-language-understanding/) |
| `hallucinate` | 2 | [OpenAI · 환각과 추측을 보상하는 평가](https://openai.com/index/why-language-models-hallucinate/) |
| `cache` | 3 | [OpenAI · 프롬프트 캐시의 공통 접두부](https://developers.openai.com/api/docs/guides/prompt-caching) |
| `embedding` | 2 | [OpenAI · 임베딩과 의미적 거리](https://developers.openai.com/api/docs/guides/embeddings) |
| `retrieval` | 2 | [OpenAI · 의미 검색과 벡터 저장소의 자동 색인](https://developers.openai.com/api/docs/guides/retrieval) |
| `search` | 1 | [OpenAI · 파일 검색에서 키워드와 의미 검색의 조합](https://developers.openai.com/api/docs/guides/tools-file-search) |
| `training` | 5 | [Google · 학습률, 배치와 에포크](https://developers.google.com/machine-learning/crash-course/linear-regression/hyperparameters) |
| `overfit` | 2 | [Google · 훈련과 검증 오차로 보는 과적합](https://developers.google.com/machine-learning/crash-course/overfitting/overfitting) |
| `validation` | 4 | [Google · 훈련, 검증, 시험 데이터 분리](https://developers.google.com/machine-learning/crash-course/overfitting/dividing-datasets) |
| `metrics` | 6 | [Google · 정확도, 정밀도, 재현율과 오분류](https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall) |
| `monitor` | 3 | [Google · 학습과 서비스 간 차이, 정답 누수 감시](https://developers.google.com/machine-learning/crash-course/production-ml-systems/monitoring) |
| `drift` | 2 | [Google · 정적 학습과 동적 재학습](https://developers.google.com/machine-learning/crash-course/production-ml-systems/static-vs-dynamic-training) |

## 틴트 · 에겐녀 · 디자이너

스쳐 가는 풍경에도 색 이름을 붙인다. 마음이 여린 만큼, 동료들이 낙담하면 가장 먼저 붓을 든다. 헉스필드 ABC댄스는 Higgsfield의 Seedance, 헉스필드 시네마는 Cinema Studio, 나노빠나나는 Nano Banana다. 런어웨이 알레푸는 Runway Aleph, 미드소풍은 Midjourney, 포도샵은 Photoshop, 반딧플라이는 Firefly, 일러수다는 Illustrator다.

[대사 100개](src/data/dialogue/tint.json)

| 자료 키 | 대사 수 | 참고한 기능과 출처 |
| --- | ---: | --- |
| `seed` | 2 | [Higgsfield · Seedance 2.0 영상 및 소리 참조](https://higgsfield.ai/seedance/2-0) |
| `seedmedia` | 3 | [ByteDance · Seedance 2.0 카메라 동선, 멀티모달 입력과 여러 컷](https://seed.bytedance.com/en/blog/seedance-2-0-official-launch) |
| `extend` | 2 | [Higgsfield · Seedance 2.6 시작과 끝 프레임, 영상 연장](https://higgsfield.ai/blog/seedance-2-6-on-higgsfield) |
| `cinema` | 2 | [Higgsfield · Cinema Studio 4.0 렌즈와 조리개](https://higgsfield.ai/blog/cinema-studio-4-0-complete-guide) |
| `banana` | 3 | [Google · Nano Banana 스케치와 흑백사진 편집, 의상 변경](https://blog.google/products-and-platforms/products/gemini/nano-banana-tips/) |
| `banana2` | 2 | [Google · Nano Banana 2 번역과 등장인물의 일관성](https://blog.google/innovation-and-ai/technology/ai/nano-banana-2/) |
| `banana3` | 2 | [Google · Nano Banana 3 투명 배경과 레이어 분리](https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/) |
| `gen` | 2 | [Runway · Gen-4 References와 장면 구성](https://help.runwayml.com/hc/en-us/articles/40042718905875-Creating-with-Gen-4-Image-References) |
| `aleph` | 2 | [Runway · Aleph 2.0 프레임 편집과 재조명](https://help.runwayml.com/hc/en-us/articles/52150503729171-Aleph-2-0-Prompting-Guide) |
| `style` | 3 | [Midjourney · Style Reference 코드와 영향도](https://docs.midjourney.com/hc/en-us/articles/32180011136653-Style-Reference) |
| `omni` | 2 | [Midjourney · Omni Reference 입력과 스타일 참조 병용](https://docs.midjourney.com/hc/en-us/articles/36285124473997-Omni-Reference) |
| `fill` | 2 | [Adobe Photoshop · 생성형 채우기와 원본 보존](https://helpx.adobe.com/photoshop/desktop/create-open-import-images/create-images/edit-images-with-generative-fill.html) |
| `board` | 2 | [Adobe Firefly · 보드와 무드보드 구성 요소](https://www.adobe.com/products/firefly/features/moodboard.html) |
| `color` | 2 | [Adobe Illustrator · 벡터 아트 다시 칠하기](https://helpx.adobe.com/au/illustrator/desktop/use-generative-ai/recolor-artwork-with-generative-recolor.html) |
| `svg` | 2 | [MDN · SVG 벡터와 텍스트 형식](https://developer.mozilla.org/en-US/docs/Web/SVG) |
| `rgb` | 4 | [Adobe Photoshop · 화면과 인쇄의 색상 모드](https://helpx.adobe.com/photoshop/desktop/adjust-color/choose-colors/color-modes-in-photoshop.html) |
| `letter` | 3 | [Adobe Illustrator · 커닝과 트래킹](https://helpx.adobe.com/illustrator/desktop/design-with-text/edit-format-text/adjust-line-and-character-spacing.html) |

## 리프 · 테토녀 · 작곡가

길거리가 곧 무대인 행동파. 마음에 걸리는 일은 일단 크게 외치고, 진심은 몰래 녹음해 둔다. 수노래는 Suno, 리라라는 Lyria, 열한뮤직은 Eleven Music, 모이자는 Moises, 로켓프로는 Logic Pro다.

[대사 100개](src/data/dialogue/riff.json)

| 자료 키 | 대사 수 | 참고한 기능과 출처 |
| --- | ---: | --- |
| `warp` | 2 | [Suno Studio 1.2 · 효과 제거와 타이밍 조정](https://suno.com/blog/studio1_2) |
| `metro` | 2 | [Suno Studio 1.2 · 박자표와 워프 마커](https://help.suno.com/en/articles/10625089) |
| `stem` | 2 | [Suno · 스템 분리](https://help.suno.com/en/articles/13925185) |
| `vocals` | 1 | [Suno · 반주에 보컬 추가](https://help.suno.com/en/articles/6882817) |
| `section` | 1 | [Suno · 곡의 일부 교체](https://help.suno.com/en/articles/3271873) |
| `studio` | 2 | [Suno Studio 2.0 · 오디오와 미디 효과](https://help.suno.com/en/articles/13670529) |
| `lyria` | 3 | [Google · Lyria 3 사진과 영상 입력, 연주곡 생성](https://blog.google/products-and-platforms/products/gemini/tips-prompting-lyria-3/) |
| `eleven` | 3 | [Eleven Music · 곡 구간별 추가, 삭제와 스타일 편집](https://elevenlabs.io/docs/eleven-creative/products/music) |
| `moises` | 3 | [Moises · 악기별 음소거와 독주, 키 변경](https://moises.ai/features/) |
| `metronome` | 2 | [Moises · 템포를 따라가는 메트로놈과 속도 조절](https://moises.ai/features/smart-metronome/) |
| `chords` | 2 | [Moises · 코드 감지와 코드표 내보내기](https://moises.ai/features/chord-finder/) |
| `extra` | 1 | [Moises · 기존 템포에 맞춰 새 악기 파트 생성](https://moises.ai/features/stem-generation/) |
| `logic` | 3 | [Apple · Logic Pro 세션 플레이어와 스템 분리](https://www.apple.com/newsroom/2024/05/logic-pro-takes-music-making-to-the-next-level-with-new-ai-features/) |
| `bpm` | 3 | [Ableton · 분당 박수와 템포](https://learningmusic.ableton.com/make-beats/beat-and-tempo.html) |
| `bar` | 2 | [Ableton · 박과 마디](https://learningmusic.ableton.com/make-beats/bars.html) |
| `beat` | 1 | [Ableton · 백비트](https://learningmusic.ableton.com/make-beats/backbeats.html) |
| `effect` | 3 | [Ableton Live · 컴프레서와 리버브](https://www.ableton.com/en/live-manual/12/live-audio-effect-reference/) |
| `sample` | 2 | [Apple Logic Pro · 샘플레이트](https://support.apple.com/en-az/guide/logicpro/lgcpce0958b8/mac) |
| `velocity` | 2 | [Ableton Live · 미디 벨로시티](https://www.ableton.com/en/live-manual/11/editing-midi-notes-and-velocities/) |
