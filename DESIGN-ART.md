# 네온러시 화면 원화

내장 이미지 생성 도구 `image_gen`으로 제작하고 게임에 맞춰 WebP로 인코딩했다. 시작 화면에는 [이전 버전의 표지](https://github.com/juankimhaenet-max/Rogue-like-game/blob/14c83f4920e5f8a0b54d76b81ab1cd5a1ca8f104/src/presentation/welcome.webp)를 참고했다. 그 밖의 세 장은 새로 생성했다. 아래의 파일명은 배포용 이미지와 원화의 대응을 나타낸다.

[대원 의상·표정·무기 원화](CREW-ART.md)와 [앱 아이콘 벡터](public/neon-mark.svg)는 별도로 관리한다. UI에 쓰이는 글자와 수치는 원화에 굽지 않는다. 동작과 레이아웃은 로컬 미리보기에서 `node mobile-design.test.mjs`로 검사한다. 환경 준비는 [재검사 절차](RETEST.md)를 따른다.

## 첫 화면

[welcome.webp](src/presentation/welcome.webp) · `exec-b025ff43-2810-4426-bca7-f9d97a3cb2a6.png`

키온의 키보드, 틴트의 붓, 리프의 기타가 전투에서도 이어진다. 로고와 로그인은 브라우저에서 별도로 그린다.

```text
Edit the supplied ORIGINAL Neon Rush mobile game cover art in place. Keep the same 9:16 vertical full bleed composition with the upper 19 percent empty dark blue starry sky for our separate logo and the lower 19 percent empty dark road for our login buttons. Keep this exact cast, existing faces, proportions, cheek blush, graphic neon cartoon language, chunky dark ink, all scenery, city, crowned villain, gear and clothes. A single important continuity edit: the center office programmer hero charging forward must be visibly wielding an actual comically oversized COMPUTER KEYBOARD in his hand on the viewer's LEFT instead of that tiny brown club handle. The keyboard is a long rectangular midnight navy mechanical computer keyboard with thick cyan bumper and multiple neat rows of large clearly outlined chunky ivory and light blue square keycaps, one long space bar and one bright red enter key. The keycaps face us, the hero grips the keyboard by the rightmost end, the rest of the board stretches out to screen left tilted slightly up or foreshortened toward us like he's winding up a swing. His fingers must actually grasp the keyboard, no handle, no stick, no bat. Do not obstruct his cute face, nose bandage or the paintbrush girl's face or the red tie. Make the keyboard silhouette and rows of keys immediately readable at thumbnail size. The female artist on the left keeps round glasses, yellow overalls and red beret with turquoise wet paint brush; the pink-haired guitarist at right holds her red angular guitar. Keep only these 3 heads, normal anatomy and authentic motion. Preserve rich luminous indigo night, golden exploding energy behind the characters. Keep wide clear margins of sky and road. No letters, no text, no logo, no watermark, no frame, no border.
```

## 메뉴

[streets.webp](src/presentation/streets.webp) · `exec-52236426-2831-4db8-8fd8-e556c6e04af4.png`

위에서부터 상점, 랭킹, 주간 서버, 도감이다. 제목과 잔액은 어두운 공간 위에 따로 표시한다.

```text
Original premium 2D Korean mobile action game Neon Rush. Produce ONE seamless sprite atlas filling the entire canvas with EXACTLY FOUR rectangular ultra-wide background illustrations. Canvas aspect ratio 3:2 LANDSCAPE. Divide the canvas into exactly FOUR horizontal strips, stacked edge to edge, identical heights and widths. Each strip is 100% of the width and 25% of the height with hard horizontal cuts exactly at 25%, 50%, 75%, no spacing, no borders, no black lines between panels. Each strip an INDEPENDENT parallel wide angle night illustration. No words, no numbers, no legible markings, no logos, no UI, no buttons, no typography in the image. No characters except the indicated iconic objects. Design language: rich indigo night, hyper clean thick dark navy linework like polished chibi arcade sticker art, simple instantly recognizable rounded forms, glassy cel shaded highlights, neon turquoise and lemon yellow accents, a hint of hot pink, soft bloom and graphic motion streaks. Consistent with an upbeat neon cartoon about office workers fighting server robots, not gritty, not realistic. The left 45% of EVERY strip is atmospheric darker blue negative space with faint city silhouettes and reflected lights behind the future text. Focus a single big graphic subject at 72% x and exact mid-height of each strip. Keep important parts in the vertical center 70% of each strip so they read on a tiny horizontal banner.
TOP STRIP: warm and welcoming neon night market street kiosk at the right, pink yellow striped awning, shiny pile of gold star coins and a blue gift with hot pink ribbon. Reflected light in the street.
SECOND STRIP: hero arcade champions podium against a night skyline, heart of the scene is a large shining five-point gold medal with turquoise blue ribbon and small wing motifs on the highest of three shiny blue podium steps at the right, sparks and confetti. No numbers.
THIRD STRIP: dramatic purple night server room corridor with ominous rounded black glossy cyber console mainframe, tiny angular red glowing villain eyes, brightly lit small gold crown, cyan data cables, vivid violet and red monitors. Single large server on right.
BOTTOM STRIP: ultra-readable, iconic open bound navy blue and ivory paper field manual book, glowing turquoise hologram of a monster face projected above the pages and small bright yellow star bookmark. Set on a programmer workbench with simple dark keyboards in a navy cyber studio, cinematic perspective.
Do not repeat objects across strips. Exact same heights. No captions, no numbers, NO TEXT anywhere. Full bleed.
```

## 스테이지 지도

[route-districts.webp](src/presentation/route-districts.webp) · `exec-01037566-651a-4c62-a914-ee8ac4d5f68b.png`

가로 5칸, 세로 2칸에 1장부터 10장까지 배치했다. 경로와 구역은 화면에 맞춰 별도로 배치하므로 그림을 바꿔도 터치 위치는 같다.

```text
Design a sprite sheet of exactly 10 different playable district background illustrations for our original Korean cartoon mobile game Neon Rush. Extra-wide LANDSCAPE canvas 2:1. Strict layout: a FIVE COLUMN by TWO ROW grid of TEN equal size rectangular portrait format backgrounds. Five across the top, five across the bottom. Every tile exactly 20% of sheet width, 50% of sheet height. Each covers its rectangle edge to edge. Hard clean cuts between all tiles at x=20,40,60,80% and y=50%. No padding, no spacing, no white separators, no framing, NO TEXT, labels, numbers, UI or icons anywhere. These are EXPLORABLE CITY MAPS viewed from overhead looking down at city blocks at a steep 80 degree angle. No horizon at all. Each is an aerial night-time cartoon illustration, a tiny city with 5-12 distinct buildings or landmarks and dark navy roads snaking between them. Bold smooth dark ink outlines on buildings, dramatically readable silhouettes, cyan edges, punchy cel shading, stylized small city blocks and tiny illuminated windows. Charming, vibrant, tactile mobile game quality. Keep a clear, calm mid-to-dark value field across each district because route markers will be placed over it later. The buildings are cute toy-like miniatures. No tiny noise, no bloom overload, avoid photographic detail. NO numbered circles, routes, map pins, buttons, placeholders, people or interface elements.
TOP ROW LEFT TO RIGHT:
1. Turquoise and blue neon power station district with a glowing yellow electric bolt on a power plant, chimneys, small rooftops.
2. Violet night city with elevated curved twin tracks and a cute streamlined violet commuter train crossing overhead.
3. Dark emerald high tech data center campus, banks of mint glowing server towers connected by light green data cables.
4. Blue underwater canyon on the dark sea floor with an illuminated glass dome lab, submarine cables and blue coral.
5. Orange and amber silicon chip factory, conveyor belts carrying tiny square glossy chips and an industrial robotic arm.
BOTTOM ROW LEFT TO RIGHT:
6. Crimson and amber futuristic maze of connected server buildings around a tall orange cube computer node, dark server corridors, very little orange light except lines.
7. Haunted digital graveyard, chunky lime glowing broken screens standing like tombstones, dark forest, moss and cracked paths.
8. Blue and golden orbital satellite base with segmented solar panels, a huge white satellite dish over dark moon surface, tiny yellow warning lights.
9. Neon fuchsia and violet cyber district, dark futuristic sky bridges connecting tall rectangular AI towers.
10. Final fortress with glowing red crown over black evil round server building. Red and burgundy, deep navy defensive walls, thin magenta electric lanes leading to the gate.
One cohesive, brightly readable, clean cartoon art style for all ten, but distinct palettes. Precisely five illustrations per row and two rows, end to end.
```

## 전투

[field-signs.webp](src/presentation/field-signs.webp) · `exec-53675526-c6ba-4747-9097-89dde4cd9113.png`

위에서부터 무기 강화, 스킬 선택, 일시 정지, 승리다. 색에만 의존하지 않도록 각 화면에 다른 물체와 문구를 쓴다.

```text
Original premium 2D Korean mobile action game Neon Rush. Produce ONE seamless sprite atlas filling the entire canvas with EXACTLY FOUR rectangular ultra-wide background illustrations. Canvas aspect ratio 3:2 LANDSCAPE. Divide the canvas into exactly FOUR horizontal strips, stacked edge to edge, identical heights and widths. Each strip is 100% of the width and 25% of the height with hard horizontal cuts exactly at 25%, 50%, 75%, no spacing, no borders, no black lines between panels. Each strip an INDEPENDENT parallel wide angle night illustration. No words, no numbers, no legible markings, no logos, no UI, no buttons, no typography in the image. No characters except the indicated iconic objects. Design language: rich indigo night, hyper clean thick dark navy linework like polished chibi arcade sticker art, simple instantly recognizable rounded forms, glassy cel shaded highlights, neon turquoise and lemon yellow accents, a hint of hot pink, soft bloom and graphic motion streaks. Consistent with an upbeat neon cartoon about office workers fighting server robots, not gritty, not realistic. The left 45% of EVERY strip is atmospheric darker blue negative space with faint city silhouettes and reflected lights behind the future text. Focus a single big graphic subject at 69% x and exact mid-height of each strip. Keep important parts in the vertical center 70% of each strip so they read on a tiny horizontal banner.
TOP STRIP: black and white mechanical computer keyboard with rows of keycaps and single yellow enter key, striking a black oval angry tiny server drone, large yellow impact burst to right, flying keycaps and golden orange speed lines. One large boldly legible tilted keyboard, absolutely no lettering on keys.
SECOND STRIP: brilliant teal blue crystalline magic energy breaking out from a dark computer keyboard keycap with a single cyan four-point star rune levitating at right-center, two smaller cyan magical sparks and bright trails curving in the air. Different from first strip, one huge keycap. No letters.
THIRD STRIP: dark cobalt-blue roof of a district generator station at night high above a cyber metropolis, a short loose black power cable with a chunky yellow plug head and two silver prongs at a diagonal in foreground on the right, sparks between prongs, city blooming behind; dark and calm, paused.
BOTTOM STRIP: triumphant brilliant sunrise sky through breached server walls. Exploding, defeated and cracked black computer monitor, comical X X glowing eyes and a golden crown pitched up into the air, flying coins, chips, gold lightning energy rays, victory.
Do not repeat objects across strips. Exact same heights. No captions, no numbers, NO TEXT anywhere. Full bleed.
```
