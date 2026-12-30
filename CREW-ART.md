# 네온러시 대원 스타일

내장 이미지 생성 도구 `image_gen`으로 제작했다. 각 원화는 3행 3열 투명 이미지이며 게임에 사용하는 WebP 4장에 대원과 등급 순서대로 배치했다. 첫째 행은 키온, 둘째 행은 틴트, 셋째 행은 리프다. 각 행은 왼쪽부터 일반에서 영원까지다.

| 용도 | 파일 | 크기 |
| --- | --- | --- |
| 의상 | [src/presentation/crew-outfits.webp](src/presentation/crew-outfits.webp) | 1728 × 528 |
| 표정과 헤어 액세서리 | [src/presentation/crew-expression.webp](src/presentation/crew-expression.webp) | 1944 × 648 |
| 신발 | [src/presentation/crew-footwear.webp](src/presentation/crew-footwear.webp) | 1008 × 264 |
| 고유 무기 | [src/presentation/crew-tools.webp](src/presentation/crew-tools.webp) | 2016 × 384 |

장비창, 로비와 전투 모두 같은 그림과 관절을 쓴다. 의상은 [착용 등급 계산](src/domain/gearCatalog.ts)과 [대원별 의상 이름 및 색상](src/presentation/wardrobe.ts)을 따른다. 머리 장식 높이가 바뀌어도 턱선이 목에서 떨어지지 않도록 얼굴을 맞추고, 무기 끝과 손잡이 위치는 각각 고정했다.

| 의상 등급 | 키온 | 틴트 | 리프 |
| --- | --- | --- | --- |
| C | 주니어 개발자 | 공대 새내기 | 골목 버스커 |
| R | 앱 개발자 | 디자인 인턴 | 카페 싱어 |
| SR | 풀스택 개발자 | 컬러리스트 | 인디 로커 |
| SSR | 시니어 개발자 | 스타일리스트 | 라이징 스타 |
| LR | 테크 리드 | 패션 디자이너 | 데뷔 무대 |
| ★ | 수석 개발자 | 런웨이 뮤즈 | 록스타 |
| ★★ | 시스템 설계자 | 아트 디렉터 | 차트 1위 |
| ★★★ | 코드의 거장 | 오트 쿠튀르 | 월드 투어 |
| ★★★★ | 천재 개발자 | 스타일 아이콘 | 슈퍼 아이돌 |

## 원화 제작 프롬프트

[기존 대원 그림](src/presentation/crew-neon.webp)을 첫 번째 참조로 사용했다. 표정, 신발, 무기에는 [완성된 의상](src/presentation/crew-outfits.webp)을 두 번째 참조로 추가했다. 각 항목의 공통 지시문 뒤에 대원별 지시문을 붙여 총 12회 생성했다. 모두 투명 배경으로 요청했다.

### 의상

공통 지시문

```text
Use case: identity-preserve. Production art for a Korean mobile game with animated paper-doll rigs. Make a single square 3 by 3 SPRITE ATLAS on genuine transparent alpha. The uploaded image is my own game's identity and painting style reference. Draw exactly 9 ISOLATED WEARABLE TORSO pieces, front view perfectly upright, each floating in its own equal cell, meant to attach to an existing head, arms and animated legs. Image should contain ONLY nine torso costumes, each independent. No people, no mannequin, no heads, no hair, no skin, NO HANDS, NO ARMS, no long sleeves, NO LEGS, no trousers below the waist, no shoes, no weapons or handhelds. From collar to belt/short hem. Close the neck with a small dark inner collar. A short shoulder cap is fine. Each is a very squat chunky chibi cartoon game costume, broader than tall, each centered at centers of a mathematical 3 x 3 square grid. Identical scale and compact width across all 9. Clear horizontal and vertical blank gutters between items, fully contained. NO text, no gridlines, no rounded tiles, no borders around the cells, no backgrounds or shadows, no floating particles. Bright professional hand-painted 2D cel-shaded sticker artwork like the reference, very bold near-black plum ink outline, curvy silhouettes, vivid colors, jewel highlights and crisp graphic chunky details that read at 36 pixels. Rewarding progression through nine ranks of THE SAME CHARACTER, from simple to exquisite, outfits must feel different at a glance. Read left to right, row by row.
```

키온

```text
Focus on the black-haired male developer Keyon on the left. Legendary programmer career progression, charming IT details, a recurring V collar and electric cyan and red. Stay a software engineer, never a fantasy knight. The 9 crop tops are:
Row one: (1) the exact original junior office worker simple folded white SHIRT with a thick red necktie, tiny black belt with brass buckle and teal backpack straps. (2) turquoise rolled zip hoodie open over a white undershirt with a tiny employee ID lanyard. (3) cool cobalt bomber varsity jacket over dark t-shirt with a bright cyan angle bracket code symbol Dev badge like </>.
Row two: (4) charcoal senior developer tailored open blazer with large sky cyan lapels, slim red tie, white shirt and chain. (5) warm off-white project lead double-breasted techwear uniform with orange and gold shoulder accents over a high black collar. (6) asymmetrical crimson high collar hacking jacket with black diagonal zipped panel, ivory trim and luminous aqua circuit.
Row three: (7) brilliant turquoise and graphite cyber architect technical jacket with an angular mint circuit print and small layered waist straps. (8) deep royal midnight violet luxury innovator tailcoat, ivory lapels, gold vest, violet gem closure, stars. (9) ultimate software architect white and black long-tailed formal tech suit, glorious thick gold piping, winged folded lapels, large luminous cyan diamond power circuit brooch with red silk cravat. Each design ends near belt height.
```

틴트

```text
Focus on Tint, the adult female designer with round glasses, red beret, brown hair in the middle of the reference. She becomes an exceptionally stylish trendsetting art director, from practical engineering college clothes via contemporary Seoul fashion to glamorous couture, with artist and paint motifs. Modest cute full coverage throughout. Only torso and very short flared hem at waist.
Row one: (1) original canary yellow artist bib-overall top over white T-shirt, twin gold buckles, big front pocket with turquoise and pink paint splats, a pencil. (2) sage mint art-student hoodie under dark denim bib pinafore, yellow pin. (3) strawberry pink cropped varsity cardigan over cream blouse, beribboned sailor collar and tiny colored enamel pin.
Row two: (4) stylish French red and black sculpted tailored jacket over white shirt with big ruby bow, thin gold trim. (5) elegant lemon and ivory flower-petal peplum designer blouse with layered frills, teal ribbon and gilded center. (6) vivid cherry red high-fashion short ruffled wrap dress with a black waist bow and white polka dot accent, rose and gold buttons.
Row three: (7) striking opal teal and white geometric asymmetric cocktail couture top, sculptural origami lapels and paintbrush pin. (8) stunning lavender iris floral layered couture dress bodice with pearl chains, big purple plum ribbon and sculptured pleated hem, short at waist. (9) showstopping white and rose-pink art director's couture bodice with dramatic gilded layered butterfly petals, multicolored paint-swatch jewels and a large pink diamond bow. No gown or long skirts.
```

리프

```text
Focus on Riff, the young adult female singer guitarist with pink hair on the right of the reference. Rags-to-stardom progression from amateur indie cafe singer to global K-pop idol. Keep her iconic single lightning bolt and star motifs. Cute modest full coverage outfits. Black, white, hot rose pink, concert neons, theatrical idol silhouettes.
Row one: (1) a simple loose faded graphite band tee with a single big distressed magenta lightning bolt on the chest, frayed waist and a small sewn patch. (2) simple cherry red open plaid flannel tied around the waist of a white tee with black star, short waist hem. (3) the original black biker leather jacket with wide lapels and two silver studs over white tee with hot pink lightning bolt.
Row two: (4) indigo and vivid hot pink stage cropped varsity jacket with star patches and silver zipper over black tee. (5) ivory and gold marching band concert jacket with metallic braided front, black high neck and gold star epaulettes. (6) flashy red and black punk rock idol stage top with asymmetric zipper, chain belt and a giant white lightning star.
Row three: (7) aqua and iridescent sapphire popstar jacket with thick ice-blue crystal lapels and black star. (8) radiant dark amethyst glitter stage costume with gold star brooch, fuchsia pleated ruffles, giant violet ribbon and asymmetric metallic decoration. (9) ultimate celestial idol white, hot pink and gold tailored star-shaped stage jacket with dazzling gilded five-point star clasp, wing-like epaulettes and iridescent prism trim, no long skirt.
```

### 표정과 헤어 액세서리

공통 지시문

```text
Use case: identity-preserve. EDIT our original Korean game's single character into a polished 2D expression sprite sheet for nine different costumes. Reference image 1 is the ORIGINAL IDENTITY: match it extremely closely as if cut out directly. Reference image 2 shows the exact costume palette progression only, never draw any clothes in this result. Produce ONLY NINE ISOLATED HEAD sprites for the same ONE character, true transparent alpha, in a precise 3x3 equal-size grid. SQUARE CANVAS. All 9 heads are identical size, exactly centered in their allotted cells with equal clear gutters and generous transparent margins, no overlaps and no clipping. Isolated from the hair tips to bottom of chin. No necks or shoulders, no busts, no body, no hands, no props outside the hair, no captions, NO TEXT, no numbers, no logo, no gridlines or frames, no shadows behind. Preserve IDENTICAL camera across the nine cells, very slight three-quarter view facing slightly to viewer's LEFT exactly as in original, both eyes visible, the ear on the right. Exact same cheek and chin contours, hairstyle, hair volume, complexion, face shape, blush, consistent apparent age and facial proportions, eye spacing, simple black vertical bean eyes as original. Never make the eyes bigger or anime-style. Never add a nose. No changes in maturity or beauty of the face. Character should be immediately recognizable as the same person. Only expression and small fashion accessories evolve. Clean bold dark plum almost-black outline, crisp premium webtoon 2D cel shading with bright highlights, same visual language as reference. No pixel art. Everything reads at small scale. Nine consecutive career stages, row by row left to right:
```

키온

```text
KEYON ONLY, the FIRST hero on the LEFT in reference 1, Korean male programmer, messy near-black hair with prominent curved single upward ahoge, tiny BEIGE RECTANGULAR BAND-AID on his nose IN EVERY CELL, thick eyebrows, peach skin, coral cheek strokes. Preserve the iconic hairstyle, absolutely no glasses. Match the FIRST row of clothes in image 2, but only draw heads. The character always looks left as in original.
Row 1: 1. EXACT original determined pout with puffed cheek, plain hair. 2. thoughtful frown with one eyebrow raised, plain hair and simple turquoise earbud. 3. focused closed flat mouth, tiny bright cobalt wireless earbud.
Row 2: 4. Cool senior engineer slight one-sided smile, slim gunmetal headphone on right ear with cyan indicator. 5. Confident team lead with firm closed-mouth smile, white-and-orange ergonomic earpiece. 6. Mischievous grin with a red-black hacker headset, little angular scarlet flashes.
Row 3: 7. Confident half-smile, dark and cyan high-tech headset with a small cyan code angle bracket emblem on ear. 8. Warm winning grin, midnight purple and gold premium headset with a purple gem. 9. Supreme confident smile showing a little white teeth, brilliant white and gold hi-tech earpiece with a luminous turquoise diamond and small gold wing fins. No tiaras. Never cover his face.
```

틴트

```text
TINT ONLY, the SECOND character in the MIDDLE of reference 1, female designer, same warm brown short bouncy bob with full curved bangs, big round gold earrings, red beret, warm cheek blush, same vertical black bean eyes. Her expression softens as she becomes a celebrated designer. Match the MIDDLE row of clothes in image 2, only draw heads. ALWAYS looks slightly to the left. VERY IMPORTANT GLASSES RULE: only FIRST FOUR wear her round black glasses (top three + middle left). All remaining FIVE heads are WITHOUT GLASSES, the same face, never enlarge eyes. Do not draw a paintbrush. Level and upright.
Top row ALL WITH GLASSES: 1. EXACTLY the original Tint with her red beret, round glasses, gold pencil and her signature small determined frown. 2. Thoughtful slight pout, mint beret, round glasses. 3. Sweet small closed smile, pink beret, round glasses, little hair bow.
Middle row: 4 LEFT. Round glasses and a dark wine red beret with black ribbon, closed confident smile. 5 CENTER. NO GLASSES for the first time! Chic elegant soft smile, small lemon beret with a gold and white daisy, tiny turquoise ribbon. 6 RIGHT. No glasses, playful open smile, red silk rose and small black bow to right side of the same bob, no hat.
Bottom row all WITHOUT GLASSES OR BERET, same bangs, hair volume, tiny simply shaped black eyes, do NOT change her features. 7. Calm proud closed-mouth smile, beautiful opalescent turquoise pleated origami bow on right side of hair. 8. Cheerful graceful smile, gorgeous lavender blossom accessory and tiny pearl chain in her hair. 9. Radiant joyful open smile, golden butterfly hair ornament with hot pink diamond, small elegant pearly gold tiara integrated into hair. Stylish but same character face.
```

리프

```text
RIFF ONLY, the THIRD character on RIGHT in reference 1, Korean rocker musician with a cheerful defiant streak, distinctive hot pink wavy hair, pink ahoge sweeping upwards then back, gold star hair clip on viewer's right, two silver hoop piercings on the right ear. Same simple oval black eyes, keep eyebrows, cheek blush and rose pink hair in EVERY SINGLE CELL. NO glasses, no guitar, no microphones outside the head. Match THIRD row of clothes in reference 2, only draw heads. Her journey is from a rookie who's a bit nervous to an exuberant K-pop superstar singing for the fans.
Row one: (1) restrained nervous tight-lip almost-smile as a rookie street musician, tiny yellow star pin only, no stage accessories. (2) small playful half smile and gold star pin. (3) Match the EXACT original grinning defiant expression showing a row of white teeth, yellow star pin, earrings.
Row two: (4) joyfully singing with open mouth, fuchsia enamel star and small earpiece. (5) confident cheerful grin and two gold star clips, white and gold in-ear monitor with a thin short headset mic to cheek. (6) cheeky stage grin with one eye winking, black and red star hairpin, rock headset mic.
Row three: (7) energized wide open mouth mid singing, blue prism star and glossy silver headset mic. (8) beaming bright perfectly happy smile, both eyes happy upside-down U shape, gorgeous purple and gold asymmetrical ribbon with tiny golden stars and stage mic. (9) World star champagne gold asymmetrical MINI CROWN pinned at right side of her hair with a hot pink star jewel, two small golden shooting star clips and white, gold and pink stage mic. Her brightest joyful open-mouth performance smile, energetic open black bean eyes with little white dots for glints. Do not cover face, everything fits within each square.
```

### 신발

공통 지시문

```text
Use case: identity-preserve. Animated dress-up assets for my original Korean mobile game. Reference image 1 is the character art, for drawing style. Image 2 is my costume sheet arranged in three horizontal rows with nine ranks per hero, for palette only. Make ONE TRANSPARENT SQUARE SPRITE SHEET containing EXACTLY NINE SINGLE SHOES in a precise 3-column x 3-row evenly spaced GRID, left to right, top to bottom. Each cell displays ONE single independent chibi character sneaker or ankle boot; never a pair. Each shoe points to the RIGHT and matches the exact same side view, level sole and squat horizontal 1.65 to 1 proportion. They will be mirrored by the game. Chunky and round as in reference 1, huge rounded capped toes on right, feet planted, about 1/3 of each shoe is a big cream platform sole with a plum-black outline, short thick ankle opening on the top at left so a moving leg can emerge. No perspective, no tilt. Entire shoes fully contained, even blank gutters separating cells, no dividers. True isolated alpha without cast shadow. Highly polished hand-drawn chibi cel-shading with clean plump shapes, thick very dark plum cartoon outlines, colored shadow planes, white gloss rim highlights, saturated colors, professional miniature 2D game readability. Extremely few and bold details. NO feet or bodies, no people, no jackets, no ground, no labels, no text, no symbols outside the shoes, no floating fx and no boxes. Every cell must show exactly one shoe facing RIGHT. No laces dangling. No high heels or boots above the ankle.
```

키온

```text
For the FIRST character developer Keyon, match the FIRST horizontal row of outfits from the second reference. Three rows of shoes. Top row (1) his exact original white and yolk yellow simple sneaker; (2) cyan teal and white soft sneaker; (3) cobalt varsity shoe. Middle row (4) luxurious charcoal dress shoe with cyan cap stripe; (5) warm ivory and gold high top with orange details; (6) sharp black and scarlet high tech runner. Last row (7) dark navy futuristic armored shoe with electric cyan highlights; (8) violet and black elegant shoes with gold trim and violet diamond; (9) radiant white tech high tops with black, rich gold trim and cyan diamond.
```

틴트

```text
For the SECOND character designer Tint, match the MIDDLE horizontal row of outfits from the second reference. Three rows of shoes, feminine stylish dressing. Top row (1) original bright yellow and white sneakers; (2) mint green and denim sneakers; (3) pink and white shoe with ribbon. Middle row (4) black and red mary jane with gold buckle; (5) ivory and lemon yellow ankle shoe with flower clip; (6) vivid ruby red and black shoe with rose and black ribbon. Last row (7) ice white iridescent teal ankle shoe with teal glass bow; (8) lavender and white princess sneaker with pearls and violet bow; (9) white and rose pink with glorious gold butterfly details and bright pink gemstone.
```

리프

```text
For the THIRD character musician Riff, match the LAST horizontal row of outfits from second reference. Three rows, charming rock band and pop idol shoes. Top row (1) almost-black charcoal worn canvas sneaker with white toe and one tiny stitched patch; (2) red and black plaid sneaker; (3) chunky black biker leather sneaker with white laces and silver studs. Middle row (4) midnight purple and hot pink varsity sneaker with star patch; (5) white and black ankle boot with gold star decorations; (6) scarlet and black punk platform shoe with large silver lightning bolt. Last row (7) icy neon iridescent cyan and silver crystal shoe; (8) deep purple and fuchsia platform stage shoe with gold stars; (9) pink, white and glorious gold winged idol sneaker with pink and gold star jewel.
```

### 고유 무기

공통 지시문

```text
Use case: stylized-concept. Create one production sprite sheet, landscape 3:2 aspect ratio, true transparent alpha. The supplied pictures are style references from my own game. Image 1 shows the characters and their original props. Image 2 shows matching costume colors, NOT to be included. Draw ONLY NINE isolated horizontal weapons of the specified type, arranged in a precise **3 columns by 3 rows** grid, one centered in each cell. Even spacing. All items must fully fit, with generous blank gutters. Bright premium Korean mobile cartoon RPG chibi art, clean and juicy, thick nearly black plum outlines, rich cel-shading, glossy highlights, tiny gleam in the metal, convincing volume, clear readable silhouettes designed to appear just 56 pixels long. No characters, hands, labels, no text, no lettering, no border, no cell backgrounds, no shadow and no floating effects. Items exactly HORIZONTAL, NEVER DIAGONAL, no perspective or foreshortening, full side elevation, identical length. Each has unique silhouette and color, going from ordinary to exquisite. Read the descriptions left to right, row by row.
```

키온

```text
Keyon's NINE CHUNKY COMPUTER KEYBOARDS only. All are keyboard weapons but shape is like a real compact flat horizontal rectangular gaming keyboard, about 2.7 times wider than high, with three neat rows of eight oversized chunky individual keycaps and a long light bar space key. Keys facing us, no key markings. Each new case is more impressive, remaining highly recognizable keyboards. Top row: 1 standard office white keys on navy board, single yellow escape key and blue space bar like image 1; 2 teal and mint rounded keyboard with cream keycaps, translucent light green spacebar; 3 cobalt arcade mechanical board with red striped corners, white keycaps. Middle row: 4 carbon charcoal keyboard with glowing cyan keys, sleek surface; 5 ivory engineering board with gold edge and orange keycaps; 6 scarlet and black blackhat keyboard with a sharp red lightning casing and red glowing escape key. Bottom row: 7 brilliant cyan and black transparent futuristic keyboard with beveled circuit board ends; 8 royal purple gem keyboard with faceted violet keys and gold styled corners; 9 supreme ultimate legendary white, black and brilliant gold keyboard with luminous turquoise spacebar, diamond centerpiece and ornate golden wing edges. No cables or other props, only keyboards.
```

틴트

```text
TINT's NINE BIG ARTIST PAINTBRUSHES ONLY. Each brush is perfectly horizontal, a straight visible long handle on the LEFT (about 60 percent of prop length), shiny metal ferrule in middle right, plump paint-loaded pointed bristle tuft on RIGHT (about 32 percent of total length). Thick cartoon chibi brush with big expressive swoopy wet paint tip. Total length about 3.7 times tip height. Same length for all. Top row: 1 classic wooden paintbrush with simple silver ferrule and blueberry sky cyan wet paint on cream bristles like the reference; 2 mint green handle with gold button ring and fresh mint paint tip; 3 vibrant bubblegum pink brush with ribbon ferrule and candy pink tip. Middle row: 4 sculptural black and red lacquer handle with gold-trimmed ferrule and shimmering cherry red paint; 5 elegant daisy yellow brush with a white flower clasp, white and yellow paint; 6 deep black and crimson rose stem paintbrush, gold leaves and a red rose wrapped around the ferrule, scarlet pointed paint. Bottom row: 7 opalescent turquoise glass handle with prismatic white-silver and aqua bristles; 8 violet crystal handle with petite gold trim, lilac blossom at ferrule and silver lavender bristles; 9 legendary pearl white and glorious gold handle with pink diamond butterfly-wing ferrule and beautiful rainbow gradient pink, yellow and turquoise bristles. No loose droplets.
```

리프

```text
RIFF's NINE ROCK STAR ELECTRIC GUITARS ONLY. Each lies perfectly HORIZONTAL, on its side, guitar body ALWAYS on the LEFT, long thin fretted neck and tuning head on the RIGHT. Strings parallel with the horizon. No tilt. Guitar BODY should fill LEFT 40 PERCENT, NOT MORE, long neck takes up rest, bridge and string line visibly go through vertical middle. Show whole guitars. Neck with two white strings, no straps. Top row: 1 humble sunburst brown worn rounded garage-sale electric guitar with a rough beige tape patch and small pink lightning sticker; 2 cute small red electric guitar with a black plaid pickguard; 3 classic crimson red flying V with white pickguard and a yellow star like original. Middle row: 4 hot pink and indigo asymmetric sharp guitar with gold star; 5 ivory white and black star guitar with gold edge and golden headstock; 6 black and scarlet jagged lightning bolt rocker guitar with silver studs. Bottom row: 7 neon cyan crystal jagged wing electric guitar with icy prism points; 8 deep purple and fuchsia shooting star glam guitar, gold edges and purple gem star; 9 legendary ultimate spectacular magical white and gold five-pointed star guitar with hot pink gem and tiny opalescent angel wings on the sides of the body, bright gold headstock.
```
