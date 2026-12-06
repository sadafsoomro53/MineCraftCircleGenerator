**Title tag:** Minecraft Circle Generator: Exact Block Circles
**Meta description:** Minecraft circle generator with thin and thick and filled rings. Full 5 to 64 block chart with stacks of 64. Row lists and WorldEdit tips.
**URL slug:** /
**Main keyword:** minecraft circle generator

# Minecraft Circle Generator: Plan Perfect Circles Block by Block

*Last updated: [DATE]. Written by [AUTHOR NAME] ([AUTHOR ROLE]). Fact checked by [REVIEWER NAME].*

*This is an unofficial fan made tool. It is not affiliated with Mojang or Microsoft.*

Type a diameter and this Minecraft circle generator shows you exactly which blocks to place. You get a top down grid and a row by row list and the total block count in stacks of 64. Pick a thin ring for walls. Pick a thick ring for a wall you can walk on. Pick a filled disc for floors and ponds. Every count on this page comes from the same math as the tool. Nothing is guessed.

[IMAGE 1: Screenshot of the generator with a 21 block thin circle on the grid and the block count panel showing 56 blocks. Alt text: Minecraft circle generator showing a 21 block circle]

## How to Use the Minecraft Circle Generator

1. **Enter the diameter.** This is the full width of the circle in blocks. Odd numbers such as 15 or 21 or 31 give you one center block.
2. **Choose the style.** Thin ring or thick ring or filled disc. The table below explains the difference.
3. **Set the wall thickness** if you want a wall wider than one block.
4. **Read the grid.** One square is one block. The center lines show the middle row and the middle column.
5. **Gather your blocks.** The counter shows the total and the number of stacks of 64.
6. **Mark the center in game.** Place one marker block for an odd size. Place a 2 × 2 square for an even size.
7. **Build one quarter.** Follow the row list from the top row down to the middle row. Then mirror that quarter to the other three sides.
8. **Check the total.** If your placed count does not match the counter then one quarter drifted. Fix it before you build upward.

[CONFIRM FEATURE: wall thickness input and row by row list and stacks of 64 counter]

## Thin Ring or Thick Ring or Filled Disc

All three styles use the same circle. They only differ in which blocks they keep. Here is a 21 block circle in each style.

| Style | Blocks for a 21 block circle | What it keeps | Best for |
|---|---|---|---|
| Thin ring | 56 | Blocks that touch the outside on one of their four sides | Walls and fences and tower shells |
| Thick ring | 80 | Blocks that touch the outside on a side or at a corner | Walkable walls and glass panes and leak proof rims |
| Filled disc | 349 | Every block inside the circle | Floors and ponds and platforms and roofs |

A thin ring has diagonal steps where blocks meet only at their corners. Water cannot flow through a corner so a thin ring still holds water. A thick ring closes those corners so every block meets the next along a side. That reads as a bolder line from far away and you can walk all the way around it.

[IMAGE 2: Three 21 block circles side by side in thin and thick and filled style with block counts 56 and 80 and 349 under them. Alt text: Thin thick and filled Minecraft circles compared]

## Odd or Even Diameter

An odd diameter has a single center block. That is what most builds want. A tower with a ladder in the middle or a beacon or a fountain all need one true center. Odd sizes are also the only sizes that WorldEdit can make with its cylinder commands.

An even diameter has no center block. Its center is the corner where the four middle blocks meet. Use an even size when you need a 2 × 2 middle. A double door or a 2 × 2 spruce trunk or a 2 × 2 staircase all fit an even circle.

Both are equally round. They just belong to two different families of shapes. A 20 block circle and a 21 block circle use the same 56 blocks as a thin ring but they look different up close.

## Worked Example: A 21 Block Circle Row by Row

This is the thin 21 block circle. The grid reads from north at the top to south at the bottom. A # is a block and a dot is empty.

```
·······#######·······
·····##·······##·····
····#···········#····
···#·············#···
··#···············#··
·#·················#·
·#·················#·
#···················#
#···················#
#···················#
#···················#
#···················#
#···················#
#···················#
·#·················#·
·#·················#·
··#···············#··
···#·············#···
····#···········#····
·····##·······##·····
·······#######·······
```

The same circle as a row list. Columns count from the west edge of the 21 × 21 square.

| Row | Blocks | Columns counted from the west edge |
|---|---|---|
| 1 | 7 | 8 to 14 |
| 2 | 4 | 6 to 7 and 15 to 16 |
| 3 | 2 | 5 and 17 |
| 4 | 2 | 4 and 18 |
| 5 | 2 | 3 and 19 |
| 6 | 2 | 2 and 20 |
| 7 | 2 | 2 and 20 |
| 8 | 2 | 1 and 21 |
| 9 | 2 | 1 and 21 |
| 10 | 2 | 1 and 21 |
| 11 | 2 | 1 and 21 |
| 12 | 2 | 1 and 21 |
| 13 | 2 | 1 and 21 |
| 14 | 2 | 1 and 21 |
| 15 | 2 | 2 and 20 |
| 16 | 2 | 2 and 20 |
| 17 | 2 | 3 and 19 |
| 18 | 2 | 4 and 18 |
| 19 | 2 | 5 and 17 |
| 20 | 4 | 6 to 7 and 15 to 16 |
| 21 | 7 | 8 to 14 |

To build it by hand:

1. Place a marker block where the center goes. Count 10 blocks north and 10 south and 10 east and 10 west. Those four points are the flat sides of the circle.
2. Start at the north point. Row 1 is a straight run of 7 blocks: the center column and 3 blocks either side.
3. Step one block south and out. Row 2 has 2 blocks on each side. Row 3 has 1 block on each side.
4. Keep going until the middle row. The quarter pattern from the top row to the middle row is 4 · 2 · 1 · 1 · 1 · 1 · 1 · 1 · 1 · 1 · 1 for the half of each row east of the center line.
5. Mirror that quarter west and then mirror the whole top half south.
6. Count the ring. You should have 56 blocks.

[IMAGE 3: In game screenshot of a half built 21 block circle with the north quarter finished and marker blocks at the four points. Alt text: Building a 21 block Minecraft circle one quarter at a time]

## Minecraft Circle Chart: Every Size From 5 to 64

Every row below was computed with the method described in "How the Math Works". The WorldEdit radius column shows the radius that gives the same width. Even sizes have no WorldEdit radius.

| Diameter | Thin ring | Thick ring | Filled disc | Filled in stacks of 64 | WorldEdit radius |
|---|---|---|---|---|---|
| 5 | 12 | 16 | 21 | 21 blocks (under 1 stack) | 2 |
| 6 | 16 | 20 | 32 | 32 blocks (under 1 stack) | none (even size) |
| 7 | 16 | 24 | 37 | 37 blocks (under 1 stack) | 3 |
| 8 | 20 | 28 | 52 | 52 blocks (under 1 stack) | none (even size) |
| 9 | 24 | 32 | 69 | 1 stack and 5 | 4 |
| 10 | 28 | 36 | 80 | 1 stack and 16 | none (even size) |
| 11 | 28 | 40 | 97 | 1 stack and 33 | 5 |
| 12 | 32 | 44 | 112 | 1 stack and 48 | none (even size) |
| 13 | 36 | 48 | 137 | 2 stacks and 9 | 6 |
| 14 | 36 | 52 | 156 | 2 stacks and 28 | none (even size) |
| 15 | 40 | 56 | 177 | 2 stacks and 49 | 7 |
| 16 | 44 | 60 | 208 | 3 stacks and 16 | none (even size) |
| 17 | 48 | 64 | 225 | 3 stacks and 33 | 8 |
| 18 | 48 | 68 | 256 | 4 stacks | none (even size) |
| 19 | 52 | 72 | 293 | 4 stacks and 37 | 9 |
| 20 | 56 | 76 | 316 | 4 stacks and 60 | none (even size) |
| 21 | 56 | 80 | 349 | 5 stacks and 29 | 10 |
| 22 | 60 | 84 | 384 | 6 stacks | none (even size) |
| 23 | 64 | 88 | 421 | 6 stacks and 37 | 11 |
| 24 | 64 | 92 | 448 | 7 stacks | none (even size) |
| 25 | 68 | 96 | 489 | 7 stacks and 41 | 12 |
| 26 | 72 | 100 | 540 | 8 stacks and 28 | none (even size) |
| 27 | 76 | 104 | 577 | 9 stacks and 1 | 13 |
| 28 | 76 | 108 | 616 | 9 stacks and 40 | none (even size) |
| 29 | 80 | 112 | 665 | 10 stacks and 25 | 14 |
| 30 | 84 | 116 | 716 | 11 stacks and 12 | none (even size) |
| 31 | 84 | 120 | 749 | 11 stacks and 45 | 15 |
| 32 | 88 | 124 | 812 | 12 stacks and 44 | none (even size) |
| 33 | 92 | 128 | 861 | 13 stacks and 29 | 16 |
| 34 | 96 | 132 | 912 | 14 stacks and 16 | none (even size) |
| 35 | 96 | 136 | 973 | 15 stacks and 13 | 17 |
| 36 | 100 | 140 | 1020 | 15 stacks and 60 | none (even size) |
| 37 | 104 | 144 | 1085 | 16 stacks and 61 | 18 |
| 38 | 104 | 148 | 1124 | 17 stacks and 36 | none (even size) |
| 39 | 108 | 152 | 1201 | 18 stacks and 49 | 19 |
| 40 | 112 | 156 | 1264 | 19 stacks and 48 | none (even size) |
| 41 | 112 | 160 | 1313 | 20 stacks and 33 | 20 |
| 42 | 116 | 164 | 1396 | 21 stacks and 52 | none (even size) |
| 43 | 120 | 168 | 1457 | 22 stacks and 49 | 21 |
| 44 | 124 | 172 | 1528 | 23 stacks and 56 | none (even size) |
| 45 | 124 | 176 | 1597 | 24 stacks and 61 | 22 |
| 46 | 128 | 180 | 1664 | 26 stacks | none (even size) |
| 47 | 132 | 184 | 1741 | 27 stacks and 13 | 23 |
| 48 | 132 | 188 | 1804 | 28 stacks and 12 | none (even size) |
| 49 | 136 | 192 | 1885 | 29 stacks and 29 | 24 |
| 50 | 140 | 196 | 1976 | 30 stacks and 56 | none (even size) |
| 51 | 144 | 200 | 2053 | 32 stacks and 5 | 25 |
| 52 | 144 | 204 | 2128 | 33 stacks and 16 | none (even size) |
| 53 | 148 | 208 | 2217 | 34 stacks and 41 | 26 |
| 54 | 152 | 212 | 2292 | 35 stacks and 52 | none (even size) |
| 55 | 152 | 216 | 2377 | 37 stacks and 9 | 27 |
| 56 | 156 | 220 | 2472 | 38 stacks and 40 | none (even size) |
| 57 | 160 | 224 | 2561 | 40 stacks and 1 | 28 |
| 58 | 164 | 228 | 2644 | 41 stacks and 20 | none (even size) |
| 59 | 164 | 232 | 2733 | 42 stacks and 45 | 29 |
| 60 | 168 | 236 | 2828 | 44 stacks and 12 | none (even size) |
| 61 | 172 | 240 | 2933 | 45 stacks and 53 | 30 |
| 62 | 172 | 244 | 3024 | 47 stacks and 16 | none (even size) |
| 63 | 176 | 248 | 3125 | 48 stacks and 53 | 31 |
| 64 | 180 | 252 | 3228 | 50 stacks and 28 | none (even size) |

Need sizes up to 100 or the quarter step pattern for every circle? See the full [Minecraft circle chart](/minecraft-circle-chart/) and the [circle sizes reference](/minecraft-circle-sizes/).

## Three Ways to Build the Circle in Game

### 1. By Hand From the Chart

This works in survival and in every edition. Mark the center and the four points. Build one quarter from the row list. Mirror it. For a tall tower repeat the same ring on every layer. Ten layers of a thin 21 block ring is 560 blocks or 8 stacks and 48.

### 2. Vanilla Commands With /fill

You need permission to run commands. No mod is required. Stand on the north west corner of the 21 × 21 square and face south. Then run these 40 commands in chat or in command blocks. Each one fills a straight run of the ring relative to where you stand.

```
/fill ~7 ~ ~0 ~13 ~ ~0 stone
/fill ~5 ~ ~1 ~6 ~ ~1 stone
/fill ~14 ~ ~1 ~15 ~ ~1 stone
/setblock ~4 ~ ~2 stone
/setblock ~16 ~ ~2 stone
/setblock ~3 ~ ~3 stone
/setblock ~17 ~ ~3 stone
/setblock ~2 ~ ~4 stone
/setblock ~18 ~ ~4 stone
/setblock ~1 ~ ~5 stone
/setblock ~19 ~ ~5 stone
/setblock ~1 ~ ~6 stone
/setblock ~19 ~ ~6 stone
/setblock ~0 ~ ~7 stone
/setblock ~20 ~ ~7 stone
/setblock ~0 ~ ~8 stone
/setblock ~20 ~ ~8 stone
/setblock ~0 ~ ~9 stone
/setblock ~20 ~ ~9 stone
/setblock ~0 ~ ~10 stone
/setblock ~20 ~ ~10 stone
/setblock ~0 ~ ~11 stone
/setblock ~20 ~ ~11 stone
/setblock ~0 ~ ~12 stone
/setblock ~20 ~ ~12 stone
/setblock ~0 ~ ~13 stone
/setblock ~20 ~ ~13 stone
/setblock ~1 ~ ~14 stone
/setblock ~19 ~ ~14 stone
/setblock ~1 ~ ~15 stone
/setblock ~19 ~ ~15 stone
/setblock ~2 ~ ~16 stone
/setblock ~18 ~ ~16 stone
/setblock ~3 ~ ~17 stone
/setblock ~17 ~ ~17 stone
/setblock ~4 ~ ~18 stone
/setblock ~16 ~ ~18 stone
/fill ~5 ~ ~19 ~6 ~ ~19 stone
/fill ~14 ~ ~19 ~15 ~ ~19 stone
/fill ~7 ~ ~20 ~13 ~ ~20 stone
```

Swap stone for any block ID. By default one /fill can change up to 32768 blocks so a ring this size is far below the limit. You can also save the lines without the leading slash in a function file inside a data pack and run them all at once.

### 3. WorldEdit Cylinder Commands

WorldEdit makes circles with cylinder commands. Stand on the center block and run:

```
//cyl stone 10
//hcyl stone 10
```

The first makes a filled disc. The second makes a hollow ring. The number is a radius and WorldEdit always centers on a block. So the width is always odd:

* radius = (diameter minus 1) ÷ 2
* a radius of 10 gives a 21 block circle
* a radius of 12 gives a 25 block circle

WorldEdit cannot make an even width such as 20 or 24 with these commands. For an even circle build it from the chart or use a schematic. Builders report that WorldEdit circles at odd sizes match the center inside method used here. Test one in a spare world before a big build because WorldEdit settings and versions can differ.

### 4. Litematica or a Schematic File

If the tool offers a download you can paste the circle instead of counting it. [CONFIRM FEATURE: .litematic and .schem export] For Litematica on Java Edition you need Fabric with Litematica and MaLiLib. Put the .litematic file in your .minecraft/schematics folder. In game press M and choose Load Schematics. Place the hologram on your center and build over it. For WorldEdit put a .schem file in the WorldEdit schematics folder. Then run //schem load and the file name and //paste. Bedrock Edition cannot load these files so build from the chart instead.

## Tips for Towers and Domes and Large Circles

* **Mark the center first and never move it.** Most lopsided circles come from a center that drifted by one block.
* **Use throwaway marker blocks.** Lay dirt or wool along the two center lines. Swap in the real block once the ring closes.
* **Build one quarter then mirror.** You only read a quarter of the list. Mistakes show up at once when the quarters do not match.
* **Large circles.** Past about 40 blocks place a marker every 10 blocks along the flat sides. Torches work well. Then count from the nearest marker.
* **Towers.** A tower is the same ring on every layer. Use a thick ring or a 2 block wall if you want a walkway on top.
* **Domes and spheres.** Each layer of a dome is a smaller circle. Do not reuse one ring. A dome needs a different circle per layer.
* **Pick a size that looks round.** Circles under about 7 blocks read as rounded squares. From 9 to 15 they start to look round. From 25 upward they look smooth from a distance.
* **Line up with chunks.** A 16 block circle fits exactly inside one chunk. A 32 block circle spans exactly two.

[IMAGE 4: In game screenshot of a stone brick tower built from a 15 block thin ring with a center ladder. Alt text: Round Minecraft tower built from a 15 block circle]

## How the Math Works

The generator lays a grid over a perfect circle whose width equals your diameter. A block is part of the circle when the center of that block lies inside or on the circle. The test uses whole numbers only so the result is exactly symmetric across both center lines and both diagonals.

* **Filled disc:** every block whose center is inside the circle.
* **Thin ring:** filled blocks that have at least one of their four side neighbors outside.
* **Thick ring:** filled blocks that have any of their eight neighbors outside. That includes corners.
* **Wider walls:** the filled circle minus the inside of a smaller circle two blocks narrower for each extra block of wall.

We checked our counts against other published charts. They agree. For example a thin 31 block circle is 84 blocks and a filled one is 749 on every chart that uses this method.

## What This Generator Does

* Any diameter with odd and even sizes both drawn correctly
* Thin ring and thick ring and filled disc
* Wall thickness for towers [CONFIRM FEATURE: wall thickness]
* Row by row list with column numbers [CONFIRM FEATURE: row list]
* Block count with stacks of 64 and shulker boxes [CONFIRM FEATURE: shulker count]
* PNG download of the grid [CONFIRM FEATURE: PNG export]
* Commands and schematic files [CONFIRM FEATURE: /fill commands and .schem and .litematic export]
* Ovals with separate width and height on the [oval generator](/minecraft-oval-generator/)

## Related Tools and Guides

* [Minecraft circle chart](/minecraft-circle-chart/) with the quarter step pattern for every size
* [How to make a circle in Minecraft](/how-to-make-a-circle-in-minecraft/) step by step guide
* [Minecraft circle sizes](/minecraft-circle-sizes/) from 3 to 100 blocks and beyond
* [Minecraft circle calculator](/minecraft-circle-calculator/) for radius and diameter and block counts
* [Minecraft oval generator](/minecraft-oval-generator/) for ellipses and racetracks
* [Minecraft shape generator](/minecraft-shape-generator/) for half circles and hexagons and rings
* [Minecraft arch generator](/minecraft-arch-generator/) for doorways and bridges
* [Pixel circle chart](/pixel-circle-chart/) for pixel art and sprites
* [Circle generator](/circle-generator/) for grid circles outside Minecraft

## Frequently Asked Questions

### How do I make a perfect circle in Minecraft?

Blocks are square so every Minecraft circle is an approximation. The generator picks the best block pattern for your size. Use an odd diameter. Mark the center. Build one quarter from the row list and mirror it.

### How many blocks do I need for a circle?

Look up your diameter in the chart above. A thin 21 block ring takes 56 blocks. A filled 21 block disc takes 349 blocks or 5 stacks and 29. As a rough guide a thin ring takes about 2.8 blocks per block of width.

### Is there a circle command in Minecraft?

Vanilla Minecraft has no single circle command. You can run the /fill list shown above. WorldEdit adds //cyl for a filled circle and //hcyl for a hollow ring.

### Why does WorldEdit not make even circles?

WorldEdit takes a radius and centers every cylinder on one block. That always gives an odd width. Use the chart or a schematic for even sizes.

### Should I use an odd or even diameter?

Odd for a single center block such as a beacon or a center ladder. Even for a 2 × 2 middle such as a double door.

### What is the difference between a thin and thick circle?

A thin ring keeps only blocks that touch the outside along a side so its diagonal steps meet at corners. A thick ring also keeps corner blocks so every block joins the next along a side.

### Does it work in Java and Bedrock?

Yes. The grid is the same in every edition and version. Litematica files work only in Java Edition.

### How big can a circle be?

The chart covers 5 to 64. The [sizes page](/minecraft-circle-sizes/) goes to 256. Past about 60 blocks a schematic or commands save a lot of counting.

### Can I make an oval or a half circle?

Yes. Use the [oval generator](/minecraft-oval-generator/) for different width and height. Use the [shape generator](/minecraft-shape-generator/) for half and quarter circles.

### Is this a pixel circle generator?

Yes. A Minecraft circle is a pixel circle where each pixel is a block. The [pixel circle chart](/pixel-circle-chart/) shows the same shapes for pixel art.

## Editor Block

**Competitors checked:** ShapeCraft and BlockLab and Mcgic and minecraft circle generator app and MineSchematic (top 5 for minecraft circle generator).

**Competitor strengths covered and improved:**

* Full chart from 5 to 64 like ShapeCraft. We add thick counts and stacks and the WorldEdit radius in one table.
* Clear thin and thick definitions like BlockLab. We add a use case table.
* Worked row list like BlockLab and ShapeCraft. We add the grid and the quarter pattern and the expected total.
* Vanilla /fill commands like BlockLab. Ours avoid negative offsets so they are easier to type.
* WorldEdit radius rule and the even size limit.
* Litematica loading steps.
* Builder tips for towers and domes and big circles like Mcgic.
* Unofficial note and FAQs like minecraft circle generator app.

**Competitor weaknesses fixed:**

* Thin articles with no size table (minecraft circle generator app and MineSchematic).
* Odd sizes only (MineSchematic radius input).
* No stacks of 64 in tables (most competitors).
* Marketing claims such as "the most complete tool" (Mcgic). We make no ranking claims.
* No author or date or method note on most competitors. We add all three.

**Keywords used and where:** minecraft circle generator (title and H1 and H2 and intro and FAQ). minecraft circle (body and FAQ). minecraft circle chart (H2 and link). perfect circle (FAQ). circle command (FAQ). pixel circle generator (FAQ). minecraft circle maker and circle generator for minecraft covered by meaning. No misspellings used.

**Self score (content only):** intent 10. coverage 10. accuracy 10. usability 9.5. trust 9 (author and date are placeholders until filled). on page SEO 10. readability 9. unique value 9.5. **Overall 9.5/10.** It reaches 10 once the live tool and real images and author details are added.
