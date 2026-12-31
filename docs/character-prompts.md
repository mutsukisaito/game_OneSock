# かたっぽの旅 キャラクターデザイン用プロンプト

## 使い方

1. 最初に**シマだけ**を生成し、気に入った1枚を決めます。これが全員の絵柄の基準になります。
2. 2人目からは、**決めたシマの画像を必ず添付**して、そのキャラのプロンプトを貼り付けます。絵柄がそろいます。
3. できた画像は、ファイル名を `shima.png` のようにして、PNGのまま Claude に送ってください。背景の切り抜き、ドットの縮小と整形、ゲームへの組み込みは私が行います。

指示が正確に伝わりやすいよう、プロンプトは英語です。背景の緑は切り抜き用なので、そのままで構いません。

**選ぶときの確認点**：4ポーズの大きさがそろっている／模様が4枚とも同じ／小さくしても種類が分かる／右を向いている

**いまの状態**：下のキャラクターの絵は、すべてゲームに入っています。この文章は、描き直すときや、新しいキャラクターを足すときの見本です。名前は、ここにあるとおりに決まりました。届いた絵は `art-src/名前.webp` に置き、`python3 convert.py` で変換します。

## 主人公と仲間

### シマ（主人公・赤白しましまの靴下）

ファイル名：`shima.png`

```text
Pixel art character sheet for a children's RPG (ages 6+), rendered as crisp retro 16-bit style sprites.
Style: chunky visible square pixels, about 40x40 pixels per pose, enlarged with hard edges. No anti-aliasing, no blur, no gradients, no dithering. 1-pixel dark plum outline (#2C1630) around the silhouette. Bright, highly saturated kid-friendly colors, 3 tones per color (light, base, shadow). Light comes from the upper left. Cute, simple, readable at very small size.
Face: two tall oval black eyes with one white highlight pixel on a small white area, tiny mouth, small pink cheeks, placed directly on the object. The object itself is the body: no arms, no human body, no legs.
Layout: exactly 4 poses in one horizontal row, same size, same scale, evenly spaced, all standing on the same ground line, side-facing with the toe or thumb pointing RIGHT:
1) neutral, face visible  2) seen from behind, same silhouette, NO face  3) very happy, eyes closed in smile arcs, open mouth  4) sad and worried
Background: one flat solid pure green (#00FF00), nothing else. No shadow on the ground, no text, no labels, no frame, no props. Do not use green anywhere on the character.
Character: A single left-behind sock. Tall ribbed cuff, clearly bent heel, rounded toe. Bold horizontal stripes of vivid red (#F0263C) and warm white (#FFFAF0), about 5 equal stripes that wrap around the heel, solid red toe. Brave, gentle, slightly shy hero.
```

### シマの相棒（最後に出会う、もう片方）

ファイル名：`aibo.png`

```text
Match the attached reference image exactly in pixel size, outline, eye style, shading and proportions.
Pixel art character sheet for a children's RPG (ages 6+), rendered as crisp retro 16-bit style sprites.
Style: chunky visible square pixels, about 40x40 pixels per pose, enlarged with hard edges. No anti-aliasing, no blur, no gradients, no dithering. 1-pixel dark plum outline (#2C1630) around the silhouette. Bright, highly saturated kid-friendly colors, 3 tones per color (light, base, shadow). Light comes from the upper left. Cute, simple, readable at very small size.
Face: two tall oval black eyes with one white highlight pixel on a small white area, tiny mouth, small pink cheeks, placed directly on the object. The object itself is the body: no arms, no human body, no legs.
Layout: exactly 4 poses in one horizontal row, same size, same scale, evenly spaced, all standing on the same ground line, side-facing with the toe or thumb pointing RIGHT:
1) neutral, face visible  2) seen from behind, same silhouette, NO face  3) very happy, eyes closed in smile arcs, open mouth  4) sad and worried
Background: one flat solid pure green (#00FF00), nothing else. No shadow on the ground, no text, no labels, no frame, no props. Do not use green anywhere on the character.
Character: The matching other sock of the hero in the reference image: identical red (#F0263C) and warm white (#FFFAF0) stripes, identical shape. Only the personality differs: calm, relieved, slightly sleepy eyes, and one tiny yellow darning stitch near the cuff.
```

### ピチャとポチャ（黄色い長靴の左右）

ファイル名：`picha.png`

```text
Match the attached reference image exactly in pixel size, outline, eye style, shading and proportions.
Pixel art character sheet for a children's RPG (ages 6+), rendered as crisp retro 16-bit style sprites.
Style: chunky visible square pixels, about 40x40 pixels per pose, enlarged with hard edges. No anti-aliasing, no blur, no gradients, no dithering. 1-pixel dark plum outline (#2C1630) around the silhouette. Bright, highly saturated kid-friendly colors, 3 tones per color (light, base, shadow). Light comes from the upper left. Cute, simple, readable at very small size.
Face: two tall oval black eyes with one white highlight pixel on a small white area, tiny mouth, small pink cheeks, placed directly on the object. The object itself is the body: no arms, no human body, no legs.
Layout: exactly 4 poses in one horizontal row, same size, same scale, evenly spaced, all standing on the same ground line, side-facing with the toe or thumb pointing RIGHT:
1) neutral, face visible  2) seen from behind, same silhouette, NO face  3) very happy, eyes closed in smile arcs, open mouth  4) sad and worried
Background: one flat solid pure green (#00FF00), nothing else. No shadow on the ground, no text, no labels, no frame, no props. Do not use green anywhere on the character.
Character: A single glossy rubber rain boot, vivid yellow (#FFCF1A) with an orange rim and orange sole (#FF8A00), one long white shine on the shaft. Cheerful and energetic, loves puddles.
```

### ミト（青い手袋）

ファイル名：`mito.png`

```text
Match the attached reference image exactly in pixel size, outline, eye style, shading and proportions.
Pixel art character sheet for a children's RPG (ages 6+), rendered as crisp retro 16-bit style sprites.
Style: chunky visible square pixels, about 40x40 pixels per pose, enlarged with hard edges. No anti-aliasing, no blur, no gradients, no dithering. 1-pixel dark plum outline (#2C1630) around the silhouette. Bright, highly saturated kid-friendly colors, 3 tones per color (light, base, shadow). Light comes from the upper left. Cute, simple, readable at very small size.
Face: two tall oval black eyes with one white highlight pixel on a small white area, tiny mouth, small pink cheeks, placed directly on the object. The object itself is the body: no arms, no human body, no legs.
Layout: exactly 4 poses in one horizontal row, same size, same scale, evenly spaced, all standing on the same ground line, side-facing with the toe or thumb pointing RIGHT:
1) neutral, face visible  2) seen from behind, same silhouette, NO face  3) very happy, eyes closed in smile arcs, open mouth  4) sad and worried
Background: one flat solid pure green (#00FF00), nothing else. No shadow on the ground, no text, no labels, no frame, no props. Do not use green anywhere on the character.
Character: A single knitted mitten standing upright on its wide ribbed cuff, thumb pointing right. Vivid blue (#1F7BF0) with small yellow four-point stars (#FFCF1A), white and blue ribbed cuff. Kind, protective big-sister feeling.
```

### カケル（スニーカー）

ファイル名：`kakeru.png`

```text
Match the attached reference image exactly in pixel size, outline, eye style, shading and proportions.
Pixel art character sheet for a children's RPG (ages 6+), rendered as crisp retro 16-bit style sprites.
Style: chunky visible square pixels, about 40x40 pixels per pose, enlarged with hard edges. No anti-aliasing, no blur, no gradients, no dithering. 1-pixel dark plum outline (#2C1630) around the silhouette. Bright, highly saturated kid-friendly colors, 3 tones per color (light, base, shadow). Light comes from the upper left. Cute, simple, readable at very small size.
Face: two tall oval black eyes with one white highlight pixel on a small white area, tiny mouth, small pink cheeks, placed directly on the object. The object itself is the body: no arms, no human body, no legs.
Layout: exactly 4 poses in one horizontal row, same size, same scale, evenly spaced, all standing on the same ground line, side-facing with the toe or thumb pointing RIGHT:
1) neutral, face visible  2) seen from behind, same silhouette, NO face  3) very happy, eyes closed in smile arcs, open mouth  4) sad and worried
Background: one flat solid pure green (#00FF00), nothing else. No shadow on the ground, no text, no labels, no frame, no props. Do not use green anywhere on the character.
Character: A single low-top sneaker, vivid orange (#FF7A1A) with cobalt blue toe cap and heel (#1F4FD0), thick white sole, white laces tied in a big bow. Fast, confident, impatient.
```

### フワ（スリッパ）

ファイル名：`fuwa.png`

```text
Match the attached reference image exactly in pixel size, outline, eye style, shading and proportions.
Pixel art character sheet for a children's RPG (ages 6+), rendered as crisp retro 16-bit style sprites.
Style: chunky visible square pixels, about 40x40 pixels per pose, enlarged with hard edges. No anti-aliasing, no blur, no gradients, no dithering. 1-pixel dark plum outline (#2C1630) around the silhouette. Bright, highly saturated kid-friendly colors, 3 tones per color (light, base, shadow). Light comes from the upper left. Cute, simple, readable at very small size.
Face: two tall oval black eyes with one white highlight pixel on a small white area, tiny mouth, small pink cheeks, placed directly on the object. The object itself is the body: no arms, no human body, no legs.
Layout: exactly 4 poses in one horizontal row, same size, same scale, evenly spaced, all standing on the same ground line, side-facing with the toe or thumb pointing RIGHT:
1) neutral, face visible  2) seen from behind, same silhouette, NO face  3) very happy, eyes closed in smile arcs, open mouth  4) sad and worried
Background: one flat solid pure green (#00FF00), nothing else. No shadow on the ground, no text, no labels, no frame, no props. Do not use green anywhere on the character.
Character: A single fluffy bunny slipper, hot pink (#FF5FA5), two long floppy bunny ears on top, white fluffy trim, open heel. Sleepy, easygoing, soft.
```

### ゴロウ（ブーツ）

ファイル名：`goro.png`

```text
Match the attached reference image exactly in pixel size, outline, eye style, shading and proportions.
Pixel art character sheet for a children's RPG (ages 6+), rendered as crisp retro 16-bit style sprites.
Style: chunky visible square pixels, about 40x40 pixels per pose, enlarged with hard edges. No anti-aliasing, no blur, no gradients, no dithering. 1-pixel dark plum outline (#2C1630) around the silhouette. Bright, highly saturated kid-friendly colors, 3 tones per color (light, base, shadow). Light comes from the upper left. Cute, simple, readable at very small size.
Face: two tall oval black eyes with one white highlight pixel on a small white area, tiny mouth, small pink cheeks, placed directly on the object. The object itself is the body: no arms, no human body, no legs.
Layout: exactly 4 poses in one horizontal row, same size, same scale, evenly spaced, all standing on the same ground line, side-facing with the toe or thumb pointing RIGHT:
1) neutral, face visible  2) seen from behind, same silhouette, NO face  3) very happy, eyes closed in smile arcs, open mouth  4) sad and worried
Background: one flat solid pure green (#00FF00), nothing else. No shadow on the ground, no text, no labels, no frame, no props. Do not use green anywhere on the character.
Character: A single sturdy work boot, bright caramel orange-brown (#D9701E), vivid red laces, chunky dark sole, one small patch on the side. Old, dependable grandfather with bushy white eyebrows.
```

### モコ（毛糸の靴下）

ファイル名：`moko.png`

```text
Match the attached reference image exactly in pixel size, outline, eye style, shading and proportions.
Pixel art character sheet for a children's RPG (ages 6+), rendered as crisp retro 16-bit style sprites.
Style: chunky visible square pixels, about 40x40 pixels per pose, enlarged with hard edges. No anti-aliasing, no blur, no gradients, no dithering. 1-pixel dark plum outline (#2C1630) around the silhouette. Bright, highly saturated kid-friendly colors, 3 tones per color (light, base, shadow). Light comes from the upper left. Cute, simple, readable at very small size.
Face: two tall oval black eyes with one white highlight pixel on a small white area, tiny mouth, small pink cheeks, placed directly on the object. The object itself is the body: no arms, no human body, no legs.
Layout: exactly 4 poses in one horizontal row, same size, same scale, evenly spaced, all standing on the same ground line, side-facing with the toe or thumb pointing RIGHT:
1) neutral, face visible  2) seen from behind, same silhouette, NO face  3) very happy, eyes closed in smile arcs, open mouth  4) sad and worried
Background: one flat solid pure green (#00FF00), nothing else. No shadow on the ground, no text, no labels, no frame, no props. Do not use green anywhere on the character.
Character: A single thick hand-knitted wool sock, vivid violet (#8A4BE0) with white snowflake pattern and a white pom-pom on the cuff. Tiny and round, a crybaby but warm-hearted.
```

ポチャはピチャの画像を左右反転して使うので、生成は不要です。

## 敵（収集家たち）

### チュウタ（ネズミの子分）

ファイル名：`chuta.png`

```text
Match the attached reference image exactly in pixel size, outline, eye style, shading and proportions.
Pixel art character sheet for a children's RPG (ages 6+), rendered as crisp retro 16-bit style sprites.
Style: chunky visible square pixels, about 40x40 pixels per pose, enlarged with hard edges. No anti-aliasing, no blur, no gradients, no dithering. 1-pixel dark plum outline (#2C1630) around the silhouette. Bright, highly saturated kid-friendly colors, 3 tones per color (light, base, shadow). Light comes from the upper left. Cute, simple, readable at very small size.
Face: two tall oval black eyes with one white highlight pixel tiny mouth, small pink cheeks, placed on the head. Simple rounded body with short limbs, 2 heads tall.
Layout: exactly 4 poses in one horizontal row, same size, same scale, evenly spaced, all standing on the same ground line, three-quarter view, facing RIGHT:
1) neutral, face visible  2) seen from behind, same silhouette, NO face  3) very happy, eyes closed in smile arcs, open mouth  4) surprised at losing, but still cute
Background: one flat solid pure green (#00FF00), nothing else. No shadow on the ground, no text, no labels, no frame, no props. Do not use green anywhere on the character.
Character: A small mischievous mouse standing upright, vivid cornflower blue fur (#5F86E8), pale blue belly, big round pink ears, pink curled tail, two front teeth. Wears ONE orange and cream striped sock as a floppy hat.
```

### おやぶん（ネズミのボス）

ファイル名：`oyabun.png`

```text
Match the attached reference image exactly in pixel size, outline, eye style, shading and proportions.
Pixel art character sheet for a children's RPG (ages 6+), rendered as crisp retro 16-bit style sprites.
Style: chunky visible square pixels, about 40x40 pixels per pose, enlarged with hard edges. No anti-aliasing, no blur, no gradients, no dithering. 1-pixel dark plum outline (#2C1630) around the silhouette. Bright, highly saturated kid-friendly colors, 3 tones per color (light, base, shadow). Light comes from the upper left. Cute, simple, readable at very small size.
Face: two tall oval black eyes with one white highlight pixel tiny mouth, small pink cheeks, placed on the head. Simple rounded body with short limbs, 2 heads tall.
Layout: exactly 4 poses in one horizontal row, same size, same scale, evenly spaced, all standing on the same ground line, three-quarter view, facing RIGHT:
1) neutral, face visible  2) seen from behind, same silhouette, NO face  3) very happy, eyes closed in smile arcs, open mouth  4) surprised at losing, but still cute
Background: one flat solid pure green (#00FF00), nothing else. No shadow on the ground, no text, no labels, no frame, no props. Do not use green anywhere on the character.
Character: A big round boss mouse standing upright, vivid purple fur (#8E5BD0), lilac belly, big pink ears, gold crown with a red gem, short red cape. Proud but lovable, not scary.
```

### ワンダ（公園の犬）

ファイル名：`wanda.png`

```text
Match the attached reference image exactly in pixel size, outline, eye style, shading and proportions.
Pixel art character sheet for a children's RPG (ages 6+), rendered as crisp retro 16-bit style sprites.
Style: chunky visible square pixels, about 40x40 pixels per pose, enlarged with hard edges. No anti-aliasing, no blur, no gradients, no dithering. 1-pixel dark plum outline (#2C1630) around the silhouette. Bright, highly saturated kid-friendly colors, 3 tones per color (light, base, shadow). Light comes from the upper left. Cute, simple, readable at very small size.
Face: two tall oval black eyes with one white highlight pixel tiny mouth, small pink cheeks, placed on the head. Simple rounded body with short limbs, 2 heads tall.
Layout: exactly 4 poses in one horizontal row, same size, same scale, evenly spaced, all standing on the same ground line, three-quarter view, facing RIGHT:
1) neutral, face visible  2) seen from behind, same silhouette, NO face  3) very happy, eyes closed in smile arcs, open mouth  4) surprised at losing, but still cute
Background: one flat solid pure green (#00FF00), nothing else. No shadow on the ground, no text, no labels, no frame, no props. Do not use green anywhere on the character.
Character: A chubby playful dog sitting upright, bright golden-orange fur, big floppy ears, wagging tail, blue bandana. Happily holds ONE shoe in its mouth. Friendly, not aggressive.
```

### ニャンゴロー（屋根の猫）

ファイル名：`nyan.png`

```text
Match the attached reference image exactly in pixel size, outline, eye style, shading and proportions.
Pixel art character sheet for a children's RPG (ages 6+), rendered as crisp retro 16-bit style sprites.
Style: chunky visible square pixels, about 40x40 pixels per pose, enlarged with hard edges. No anti-aliasing, no blur, no gradients, no dithering. 1-pixel dark plum outline (#2C1630) around the silhouette. Bright, highly saturated kid-friendly colors, 3 tones per color (light, base, shadow). Light comes from the upper left. Cute, simple, readable at very small size.
Face: two tall oval black eyes with one white highlight pixel tiny mouth, small pink cheeks, placed on the head. Simple rounded body with short limbs, 2 heads tall.
Layout: exactly 4 poses in one horizontal row, same size, same scale, evenly spaced, all standing on the same ground line, three-quarter view, facing RIGHT:
1) neutral, face visible  2) seen from behind, same silhouette, NO face  3) very happy, eyes closed in smile arcs, open mouth  4) surprised at losing, but still cute
Background: one flat solid pure green (#00FF00), nothing else. No shadow on the ground, no text, no labels, no frame, no props. Do not use green anywhere on the character.
Character: An elegant smug cat standing upright, vivid coral and cream fur, long curled tail, half-closed eyes, wears ONE long violet glove as a scarf. Cool but secretly friendly.
```

### コレクション伯爵（収集が趣味のオバケ）

ファイル名：`count.png`

```text
Match the attached reference image exactly in pixel size, outline, eye style, shading and proportions.
Pixel art character sheet for a children's RPG (ages 6+), rendered as crisp retro 16-bit style sprites.
Style: chunky visible square pixels, about 40x40 pixels per pose, enlarged with hard edges. No anti-aliasing, no blur, no gradients, no dithering. 1-pixel dark plum outline (#2C1630) around the silhouette. Bright, highly saturated kid-friendly colors, 3 tones per color (light, base, shadow). Light comes from the upper left. Cute, simple, readable at very small size.
Face: two tall oval black eyes with one white highlight pixel tiny mouth, small pink cheeks, placed on the head. Simple rounded body with short limbs, 2 heads tall.
Layout: exactly 4 poses in one horizontal row, same size, same scale, evenly spaced, all at the same height, three-quarter view, facing RIGHT:
1) neutral, face visible  2) seen from behind, same silhouette, NO face  3) very happy, eyes closed in smile arcs, open mouth  4) surprised at losing, but still cute
Background: one flat solid pure green (#00FF00), nothing else. No shadow on the ground, no text, no labels, no frame, no props. Do not use green anywhere on the character.
Character: A round floating ghost collector, bright white body with lavender shadows, small purple top hat, monocle, red bow tie, a wavy tail instead of feet. Several mismatched single socks pinned on it like medals. Lonely, polite, cute, not scary.
```
