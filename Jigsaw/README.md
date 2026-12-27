# Wooden Map of Thailand (จิ๊กซอว์ไม้แผนที่ไทย) – web game

A jigsaw of Thailand as a 3D wooden model: the 77 provinces, or the districts (อำเภอ, and เขต in Bangkok) of any one of them, 928 in all. Each one is a flat piece of wood with saw-cut sides and its name burnt in; the pieces go from a box into a framed tray that lies on indigo cloth. The game opens in Thai; the EN button switches it to English, and the choice is remembered.

Open `GA-jigsaw.html` in a browser; there is no build step. `three.min.js` (three.js 0.159.0, MIT licence) and `districts.js` (the district maps) must stay beside it. On the site it is at https://thesiamtimes.com/Jigsaw/GA-jigsaw.html. It works offline apart from the text fonts (Trirong, IBM Plex Sans Thai), which come from Google Fonts and fall back to system fonts.

## Playing

- **Province maps**: the whole country (77 pieces) or one region: North 9, Northeast 20, Central 22, East 7, West 5, South 14 (the six geographical regions).
- **District maps**: every province, from 3 pieces (Phuket, Samut Sakhon, Samut Songkhram) to 50 (Bangkok), found by region or by typing part of the name. Nakhon Ratchasima, Chaiyaphum, Buri Ram and Surin can also be laid together (นครชัยบุรินทร์, 88 pieces). Where two pieces of a map share a name, the box adds the province (Chaloem Phra Kiat) or, in English, the Thai name (the two Bang Sai of Ayutthaya).
- **Levels**: Easy (borders and names marked in the tray), Medium (borders only), Hard (an empty tray, and pieces without names).
- Drag a piece from the box to its place, or tap the piece and then tap the tray. A piece in the wrong place goes back to the box and counts as misplaced; on Easy the game says which way to go. Dropping a piece back on the box costs nothing.
- **Hint** (ใบ้) lights up the place of the chosen piece, or of one picked for you, and names its neighbours.
- On the two whole maps each region (or province) has its own wood, and the buttons above the box show one at a time. On the other maps, neighbouring pieces get different woods.
- Pinch, the mouse wheel or + and − zoom; drag the tray to move about; the cube switches between the tilted and the straight-down view; right-drag or Shift + drag turns the tray. Zoom in for the small provinces round Bangkok.
- Tap a piece that is in place for its name and neighbours. When the map is whole, drag to turn the model.
- Keyboard: Tab to a piece, Enter to pick it up, arrow keys to move it (Shift for bigger steps), Enter to lay it down, Esc to put it back; + − 0 zoom.

The puzzle in progress, the best time for each map and level, the language and the sound setting are kept in the browser's local storage (`tst-jigsaw-1`).

## The maps

The province outlines come from `thailand.json` in the root of this repository, simplified so that neighbours share one border line, with islands under 60 km² left out:

```
mapshaper thailand.json snap -clean gap-fill-area=20km2 -filter-islands min-area=60km2 -simplify weighted interval=1800 keep-shapes -clean -o map.json format=topojson quantization=5000
```

The result is in the page (`<script id="map">`), one line for each province: Thai name, English name (`|` marks where a second line may start), region (`n ne c e w s`) and its border arcs. Who borders whom is read from the shared arcs, with three corrections in the code where the source outline is too coarse (Chaiyaphum–Lop Buri, Satun–Phatthalung, Trang–Songkhla). The district outlines are in `districts.js`, in the same format, grouped by province (`sets`: official province code, the province's place in the list above, its districts). They come from the Common Operational Dataset of administrative boundaries for Thailand: Royal Thai Survey Department, published by [UN OCHA on HDX](https://data.humdata.org/dataset/cod-ab-tha) under CC BY-IGO, which asks for the credit shown under the district maps in the menu. The copy used is the one in the npm package `thai-geolocate` 1.0.3 (`assets/accuracy_level_2/amphoe`), joined and simplified with mapshaper. The finest detail kept is 1/420 of the province's longer side (`span`, in km), at least 60 m, so small provinces keep as much shape as large ones:

```
mapshaper province_TH*.json combine-files -merge-layers force -join spans.csv keys=ADM1_PCODE,code -each 'iv=Math.max(60,span*1000/420)' -clean gap-fill-area=1km2 -simplify weighted variable interval=iv keep-shapes -clean -o districts.json format=topojson quantization=80000
```

- All 2,530 pairs of neighbouring districts are the same before and after.
- Islets smaller than (span / 60)² km² are left out, unless they are the district's main island.
- Four names cut short or incomplete in the source were put right: ป้อมปราบศัตรูพ่าย, เมืองประจวบคีรีขันธ์, เมืองสุราษฎร์ธานี, เมืองนครศรีธรรมราช.
- In the game, districts follow the provinces in one list of pieces, and saved games refer to pieces by number. Keep the order of `sets` (30, 31, 32 and 36 first), and add anything new at the end.
- Only the chosen province is worked out, and it is scaled to fill its tray.

The outlines are for play, not for measuring or legal boundaries.

## How it works

- Wood grain, cloth, lettering and the compass are drawn on canvas when the page opens; there are no image files. The pictures of the pieces in the box are taken with the same 3D scene.
- The scene is drawn only when something changes, to spare the battery.
- Sounds are made with Web Audio: a wooden knock, and ranat bars tuned to seven equal steps an octave.
