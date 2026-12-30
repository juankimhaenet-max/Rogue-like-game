# 네온러시 유물 일러스트

내장 이미지 생성 도구 `image_gen`으로 제작했습니다. 유물과 금고는 게임에 쓰인 정지 이미지입니다. 뽑기 연출은 포함하지 않습니다. 아래 경로는 프로젝트 루트를 기준으로 합니다.

| 용도 | 게임 파일 | 크기 |
| --- | --- | --- |
| 유물 12종 | [src/presentation/heritage.webp](src/presentation/heritage.webp) | 1448 × 1086, 투명 배경, 4열 3행 |
| 유물 뽑기 금고 | [src/presentation/relic-vault.webp](src/presentation/relic-vault.webp) | 1254 × 1254 |

유물 아이콘은 `relicExhibit.ts`의 위치표로 나눠 표시합니다. 하단 금고 아이콘은 [draw-machine.svg](src/presentation/draw-machine.svg), 전용 티켓은 [relicTickets.ts](src/presentation/relicTickets.ts), 뒤로가기 화살표는 [menuReturn.ts](src/presentation/menuReturn.ts)에서 SVG로 그립니다.

## 유물 12종 최종 프롬프트

```text
Use case: style-transfer. Edit image 1, the transparent 4-column, 3-row relic atlas. Keep ALL 12 items, their silhouettes, gemstone focal motifs, placement and order from image 1. Image 2 is the existing Neon Rush game's main icon set, provided for rendering style ONLY. Image 3 is the game's actual screen for palette and tone ONLY. We need 12 rare tier relics for THIS SAME GAME. Give them image 2's bold, clear ink edges, high gloss highlights, exquisite cartoon cel shading and luminous color. These are the most expensive premium items in the game. Aim midway between first and second inputs: retain beautiful polished GOLD bevels and jewels, but replace the old carved medieval filigree with sharp navy metal corner plates, elegant yellow gold geometric circuitry and neon cyan, mint, magenta and violet accents. Crystal enamel cores in saturated individual colors. BIG readable shapes, glossy metallic edging, bold dark ink outlines, legible at 64px. Make them feel legendary, powerful, elegantly luxurious ancient tech. No cute faces, no people, no mud, no noise, no medieval scrollwork or gritty textures.
Maintain 12 objects, left to right:
1 CRT showing enamel hills and golden sun; 2 blue globe with gold compass needle; 3 a sleek ancient-tech PC tower with cyan screen and wired golden mouse; 4 emerald wastebin with golden scraps.
5 colorful jeweled palette and quill; 6 parchment with neon blue lines and sapphire pen; 7 gold folder with mechanical zipper and crescent; 8 red and pearl capsule with gold star.
9 overlapping emerald and blue chat bubbles with gold edges; 10 crystal floating rooftop mini-home; 11 orange tiger-ear play amulet with white triangle and NO face; 12 grey music player, neon green equalizer, lightning accent.
Output one true transparent alpha sprite texture, 4:3 landscape aspect, exactly FOUR evenly spaced columns, THREE evenly spaced rows, equal square cells. EACH item has a transparent margin all around and does not cross its cell boundaries. No borders around cells, no words, no letters or numbers, no real brand logos. No floating particles or external shadows. No other artwork from refs 2 or 3.
```

## 금고 최종 프롬프트

```text
Use case: style-transfer. Edit the static premium closed treasure chest illustration in image 1. It is the centerpiece art on a mobile RPG's loot menu. Match the playful bold cartoon combat RPG art from the provided game's images 2 (graphics reference only) and 3 (color and setting reference only). Retain image 1's stately centered silhouette and luxurious very high-value gold bevels, floating on a round dais. Make this the NEON RUSH deluxe AI mainframe safe in a server room vault at night. Transform it into a futuristic game item with faceted rich midnight navy enamel armor plates, beautiful broad polished gold edging and chunky metallic latches, glowing thin neon cyan and purple circuit inlays, an oversized cyan diamond lock with a sharp golden lightning bolt like the one from image 2, two tiny amber LEDs. It absolutely radiates expensive premium Legendary-tier quality. Dramatic clean highlights, dark navy ink contours, stylized shiny cel-shaded art like a beautifully crafted arcade RPG, strong readable silhouette, slightly chubby proportions but no face or characters. In the BACKGROUND a futuristic server vault portal with a subtle gold/cyan circular digital circuit ring guides the eye to the chest, and dark navy server racks flank it on both sides with distant vivid purple and teal indicator lights, echoes image 3's arcade night city. Luminous turquoise holographic platform. No medieval stone, no baroque detail. Dark navy soft vignette towards edges. Chest centered at 50% height, 65 percent of the square canvas width. Keep the chest completely closed. ONE STATIC full-bleed square illustration. NO text, NO logos, NO numbers, NO interface, NO UI, NO coins or loose items, no people.
```
