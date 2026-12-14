# DeepSeek 大鱼西征

《DeepSeek 大鱼西征》包含七个常规关卡、隐藏终章与达利奥决战后的结局动画。使用 Phaser 3.90、TypeScript 和 Vite，适合桌面浏览器。

## 公司关卡

| 关卡 | 办公场景 | 对手 |
| --- | --- | --- |
| 第三关 | Google 园区的接待大厅、原型实验室、Gemini 机房 | Gemini 2.0 Flash、Gemini 2.5 Pro |
| 第四关 | OpenAI 办公室的访客前台、模型评测区、推理实验室 | 测试机器人、o1 |
| 第五关 | Anthropic 办公室的接待区、安全评测室、Claude 机房 | Claude Opus 4.1、Claude Opus 4.5 |
| 第六关 | Anthropic 楼上的开放办公区、评审区、顶层机房 | Claude Opus 4.7 |

清敌后办公室门禁会变绿。有 Boss 样本的房间需要先完成蒸馏。旧存档会进入对应章节的新检查点，换过对手的房间从该场战斗开打。

## 启动

```powershell
npm install
npm run dev
```

打开终端显示的本地地址。默认是 `http://127.0.0.1:5173/`。`npm run build` 会执行 TypeScript 检查并将静态构建写入 `dist/`。

游戏默认跟随浏览器首选语言。简体中文和繁体中文均显示同一套中文文本，其他语言显示英文。标题页可点 **English** 或 **中文** 手动切换，也可以用 `?lang=en` 或 `?lang=zh` 指定语言。移除 `lang` 参数即可恢复自动选择。两种语言共用当前浏览器的存档与设置。

## 前五关的开源过场

[观看 50 秒带声预览](./大鱼西征-开源过场预览.mp4)。

| 通关奖励 | 下一关 | 新镜头 |
| --- | --- | --- |
| V2 | 02 | 巴西老师把生词做成看图选词游戏。开罗的姐姐加了阿语问候，萨米听见自己的名字，笑着要求重来。 |
| V3 | 03 | 萨米画的屋顶变成能跳、能捡金币的关卡。姐弟击掌，爸爸又要玩一局。 |
| R1 | 04 | 孩子们改好计分规则，错加的一分飞回正确的玩家。他们把修好的游戏传给隔壁班。 |
| V3.1 | 05 | 上海的小导演在放映室的旧电脑上剪片，观众鼓掌要求加映。 |
| V3.2 | 06 | 内罗毕的学徒离线找到老收音机的接线图。音乐响起，师徒一起跳舞。 |

镜头和声音的时间点在 `src/story-script.ts`，动画在 `src/community-scenes.ts`。人物反应在同一幕内切换，播完才显示继续提示。

## 操作

- 方向键或 WASD 移动。点按 J 或在游戏画面内点击鼠标左键可单次攻击，按住 J 可连续攻击。
- 吐泡泡的蓄力条满格变绿时，按 K 或点击鼠标右键朝面前发射。发射后自动蓄力。泡泡命中第一个敌人后破裂，伤害与第一下普攻相同。清场后有待蒸馏的样本时，K 和右键改为蒸馏，无需蓄力。
- 起手和收招时可按左、右转身。命中时短按反方向，角色会在收招时转身。出招时如果没有左右输入且只有身后的敌人在攻击范围内，角色会自动回身攻击。
- 序章结束后在硅谷港口开始操作。向右走一小段，GPT-3.5 的陪练机会从画面右侧进入。打完对练并击退增援后，向右前往隔壁泊位挑战 GPT-3.5。
- 每个小兵被击败后都会掉落一张显卡，走近即可拾取。清理当前区域的敌人后，按提示向右走。常规关卡和终章都使用同一套战斗操作。
- 常规关卡的 Boss 倒下时，显卡会抛向周围。拾取场上全部显卡后，靠近 Boss，按 K 或在游戏画面内点击鼠标右键提取样本。三家围攻要在清场并捡完显卡后分别吸收三个样本。
- 蒸馏完成后，版本升级提示会显示约 3 秒。结算动画播完后可按键提前继续。
- Esc 暂停。常规过场每一幕播完后会停在最后一帧，按键或点击画面继续。大结局连续播放，片尾显示「完结」后自动返回标题。
- 继续游戏会载入当前检查点。进度和设置保存在当前浏览器的本地存储。

## 躲招与反击

按住 J 连击时也可以移动。看大鱼脚下的影子，把它移出地面的红色预警区。大多数敌人碰到大鱼也会扣血，尽量隔开一点距离甩尾。Boss 冲刺或落砸后的收招期间可以安全贴近反击。

- 第一关的 GPT-3.5会扇形发弹。看准地上的弹道，上下移动避开。遇到运输机的三排平行弹时，躲进两排之间的空隙。
- 第二关的 GPT-4o 会交替封锁纵列和横排。竖墙亮起就左右走，横线亮起就上下走。
- 第三关的 Gemini 2.5 Pro 会放出交叉光束。沿一个方向直走离开交点，别顺着斜线跑。三排平行弹和三线脉冲都可以从空隙躲过。
- 第四关的 o1 会连续两次瞄准大鱼所在的横排。每次亮线都挪一步，接着站到两片红区之间的安全通道里。
- 第五关的 Opus 4.1 会冲刺和定点爆破。Opus 4.5 连续冲刺两次后会在脚下震地，趁它收招甩尾，红圈亮起时撤开。
- 第六关的三段走廊共用血量，进入 Boss 房间时回满。巡逻兵交替使用斜斩和冲刺，运输兵轮换扇形弹、竖墙和三路弹。Opus 4.7 会跳砸接三重斜斩，或横扫接跳砸。半血后每轮追加一击。它腾空时打不到，落地后看头顶的连招计数，躲过最后一击再反打。
- 第七关的三位对手同场轮流进攻，碰到对手不会扣血。看血条上的「进攻」提示躲招，趁另外两位待机时集中攻击其中一位。
- 终章的达利奥有 560 点生命，每次命中扣 46 点。十字封锁要斜着走出交点，追击每次都会重新锁定脚下，交替电网亮起时要左右换列。看头顶的出招次数，最后一下落地再反击。
- 达利奥半血后会在下一组连招进入第二阶段，预警缩短，追击接十字封锁，电网连续交替三次。V99 Pro 的三连击以金色冲击波收尾，第三击的伤害翻倍，攻击距离也更远。

## 隐藏终章

- 断电后，Kimi 和 GLM 同时接上应急电源，大鱼以 V4.1 Pro 苏醒。
- 黄乐送来 800 台 GB300 服务器机柜。四排机柜分批入位并逐排上电，GLM 和 Kimi 把各自的 B300 也接进来，持续给大鱼输送算力。大鱼依次升到 V16 Pro、V32 Pro、V64 Pro 和 V99 Pro，直接进入达利奥决战。从旧供电机房存档继续会进入 GB300 接力过场。
- 打倒达利奥后自动保存进度并播放终章动画。达利奥化成恶魔蝙蝠，俯冲击倒大鱼。GLM 扶住她，Kimi 挡在前面，OpenAI 和 Gemini 从空中掩护。四位援军合击后，达利奥的血条持续下降，约 4.7 秒后随他坠地归零。
- 胜利后，大鱼在水下大窗前向援军致谢，也给送来机柜的黄乐留了一条语音。天亮后，她开源 DeepSeek-V99 Pro。开罗的萨米用它给全家讲故事，内罗毕的姐弟俩用它写代码，把墙上的草图变成了 VR 元宇宙《鲸背世界》。姐弟俩戴上头显，和开罗、上海、圣保罗的朋友一起在云端追鲸。结局可从标题页重看。旧版已击败达利奥的存档可直接观看新版结局。

## 美术与声音

角色与场景位图使用内置 ImageGen 制作，裁切后的素材在 `public/assets/`。主角普通形态依据用户给出的 `OIP-C.webp` 制作，头像和动作帧使用 `fishgirl*.png`。标题页使用 `title-docks.webp`，战斗中的巡检机与运输机分别使用 `patrol-robot.png` 和 `cargo-robot.png`。主角行走时由立绘的双脚像素生成八帧步态，帧序跟随移动距离。

四张新办公室背景由内置 ImageGen 生成，分别为 `google-campus.png`、`openai-office.png`、`anthropic-office.png` 和 `anthropic-upper.png`。美术提示词共用 16∶9 横版构图、16 位像素风、底部约 35% 为连续战斗地面。Google 用木梁、落地窗和原型工作台。OpenAI 用改建仓库、玻璃会议室和青色评测屏。Anthropic 接待层用浅木、暖陶色和玻璃安全评测室，楼上用旧金山夜景、办公桌和机柜灯。

音乐和音效位于 `public/audio/`。13 段原创立体声配乐按场景加载，31 个音效共用 `effects.ogg`，时间索引在 `src/audio-cues.json`。V2 开罗片段使用 `public/assets/cairo-sami.mp3`，播放时配乐自动降低。首次点击或按操作键后启用声音，按 Esc 可分别调整音乐和音效。

运行和打包游戏时直接使用现成的音频文件。要修改音乐，可以编辑 `tools/audio/score.py` 中的和弦、旋律和速度。重新生成素材时，使用 Python 3 并安装 NumPy、SciPy 和 SoundFile 0.13 或更高版本。

```powershell
python -B tools/audio/music.py port  # 单独生成港口配乐，省略 port 可生成全部配乐
python -B tools/audio/effects.py     # 同时生成音效和时间索引
```

<details>
<summary>前五关开源过场的新增像素画与提示词</summary>

用内置 ImageGen 生成，按游戏场景尺寸缩至 640 × 360，保留原图作人物和场景参考。每条提示词由以下共用开头、对应镜头、共用结尾三段顺序拼接。

**共用开头**

Use case: illustration-story. Asset: a single new full-bleed 16:9 landscape cinematic cut for a 640×360 pixel art game. Image 1 is a character, location and exact pixel art style reference. Keep the exact cast, clothes, ages, faces and palette of that frame. Match chunky crisp hand-placed pixels, retro 16-bit arcade anime cutscene, stepped outlines, rich solid shadow shapes, sparkling highlights, no smoothing.

**`public/assets/family-cheer.png`**　参考 `public/assets/family.png`

Make the NEXT reaction shot at the instant the two children win the home-made game. New camera angle: dynamic medium front view, centered on the children. The girl with red headband on the left and boy with curly hair in a maroon open shirt on the right turn to each other, laugh with eyes squeezed shut, and give each other ONE big high five. Their two raised hands clearly meet palm to palm exactly at image center, one third from top. Just two hands in the high five with small yellow impact rays. Their father on the left and mother on the right are both cheering in the background behind them. Same warm Cairo living room at dusk, patterned sofa, glowing hanging lantern, distant pyramids and city lights beyond a window. Keep the monitor out of view. In the bottom quarter put a desk, game controller, keyboard, tea and plate of dates. Feel elated, playful, warm and spontaneous.

**`public/assets/school-cheer.png`**　参考 `public/assets/school.png`

Make the NEXT reaction shot, tighter front-facing camera angle the instant the two schoolchildren tie in their game. The girl with curly ponytail and yellow bow on the left and the curly haired boy on the right spring up from their chairs, both triumphantly pumping a fist in the air and laughing with eyes squeezed shut, big joyful open mouth smiles, looking toward each other. The SAME smiling teacher with the yellow headband and hoop earrings is clapping for them in the middle in the background. The three faces form a triangle, all in top 58% of the frame. Sun streaming through the open classroom window, Brazilian mountain outside, books and plant on the left, wooden desk with the wired computer mouse and small beige keyboard at the bottom. Camera is right above their monitor, no visible display. Keep the shirts white with green trim. A few comic golden excitement streaks by the kids' fists. A very happy spontaneous moment.

**`public/assets/screening-cheer.png`**　参考 `public/assets/shanghai-screening.png`

Make the NEXT shot, film premiere night. Reverse angle on the same Shanghai community screening room, from the projection screen looking toward the audience. Rows of warm RED cinema chairs now PACKED with a lively audience of delighted families, kids and grandparents smiling, laughing and clapping, lit by the cool blue glow of the movie. Closest to the camera, a waist-up two-shot of the same short-haired little girl with braids, red jacket and white collar on the left and the same little boy in green jacket white collar red scarf on the right. They turn to one another with huge joyful proud smiles, one holding a drawing of a flying girl in a pink dress. Large faces framed mid-image about 40% from top. In the back, small vintage projector casting a luminous cone of light overhead toward camera with dust motes. Shanghai skyline at dusk through the side windows, red velvet curtains and amber wall lights. Charming and celebratory, heartfelt, intimate. No visible projection screen or monitors.

**`public/assets/cairo-rooftops.png`**　参考 `public/assets/family.png`

Create scenery for the game the kids on the couch have made. Reference image 1 gives the Cairo evening color palette only. A gorgeous wide side-scrolling pixel platform game LEVEL BACKDROP of the Cairo in the children's imagination. This time show ONLY the distant view outside the window. Pure exterior. No people, no room, no monitor, no window, no border. Luminous deep indigo starry sky, a pale honey crescent moon high in the center left and two skinny stylized pink clouds. The sky grades to coral orange and gold along the horizon. On the LEFT at the far side of a broad river stand three clear monumental Egyptian pyramids silhouetted in purple and apricot. At the far RIGHT distant domed skyline of Cairo, two elegant minarets with warm windows at sunset, a palm. Far shoreline halfway down the picture. Nile with broken shimmering reflections across the lower half. A magical playful jewel-box world. NO foreground objects or platforms, those are rendered separately. No character, no coins, no ground.

**`public/assets/radio-cheer.png`**　参考 `public/assets/nairobi-radio.png`

The NEXT reaction shot of the SAME teacher and apprentice as they hear music from the radio they have just repaired. A buoyant spontaneous candid shot of them DANCING TOGETHER, having the time of their lives in their repair shop in Nairobi. Wide medium two-shot. On the left the woman mechanic with the bright printed yellow headband and rust orange shirt closes her eyes with a huge laughing smile, swaying with bent elbows and both fists up and shoulders tilted, on the right the younger dark-skinned girl in teal with braids is laughing and mimicking her dance step. A small olive green vintage portable radio with gold dial and silver antenna is sitting centered between them on a workbench in the near foreground around 63 percent down the frame. Sunbeams, acacia branches and skyline outside the window, tidy shelves full of tools. Atmosphere of music, sunshine, pride and delight. Lively diagonal poses. No lettering or symbols.

**共用结尾**

All important action above bottom third, allow the bottom 30% for a game caption added later. No written text, no speech bubbles, no titles, no borders, no watermarks, no panel divisions. Wide horizontal 16:9.

</details>

<details>
<summary>办公室背景的 ImageGen 提示词</summary>

每张图使用以下共用提示词，再接上对应的场景说明。

Use case: stylized-concept. Asset type: a single 16:9 background plate for a 640x360 original retro 16-bit Chinese arcade side scrolling beat-em-up game. Crisp chunky deliberate pixel art clusters, rich dense architectural detail but restrained contrast behind game sprites. Eye-level 2D side-on camera with shallow depth, straight horizontal wall and floor seam at exactly 65% of the image height. Important: the BOTTOM 35% is an uninterrupted plain finished walkable floor across the WHOLE width, with only subtle floor joints, no foreground objects, no stairs and no deep perspective. All furnishings stay above that seam within shallow recesses recessed into the back wall; no characters. Full bleed composition, no HUD, no text, no logos, no watermark, no exterior ground, no transportation motifs. An office interior as it appears in a polished arcade game.

`public/assets/google-campus.png`

Scene: fictional inside Google’s Silicon Valley campus office and Gemini development wing. Sunny bright modern timber and pale concrete lobby, floor-to-ceiling glazing showing soft green trees, ceiling beams, a terracotta lounge and planters tucked in the back, built-in reception counter, clear glass around a shared prototype workbench, subtle workstation panels, small primary red blue yellow and green architecture accents. Muted olive, honey timber, blue window shadows, a dark blue-gray playable tiled floor. Strong horizontal room composition with a representative fully readable silicon valley office at x=50%. Landscape.

`public/assets/openai-office.png`

Scene: fictional OpenAI office in a renovated San Francisco warehouse with an elegant reception area and a reasoning evaluation lab recessed behind glass. Broad masonry walls with fresh teal-gray paint, dark iron beams, narrow rectangular glass meeting room partitions, office desk silhouettes, a wall of teal monitor traces, a pair of dark server cabinets and a lab door. Calming desaturated cyan, muted dark green, charcoal, and creamy warm office fixtures. Broad dark teal rubber tile floor. Looks like a working offices for a team of engineers. Landscape.

`public/assets/anthropic-office.png`

Scene: fictional Anthropic research office with a warm modern reception and a glass-walled safety evaluation lab. Pale warm sandstone / oak architecture, brushed brass fixtures, clay pink wall panels, neat recessed bookshelves, a meeting table seen behind glass, redwood-colored framing, a quiet whiteboard and a recessed bank of evaluation monitors. Soft terracotta, rust, cream, coffee and muted violet shadows. Continuous dark desaturated plum tile floor for combat. Landscape.

`public/assets/anthropic-upper.png`

Scene: fictional upper floor inside Anthropic’s San Francisco office, bright warm white-oak contemporary architecture, terracotta horizontal trims, floor-to-ceiling glass at evening with distant SF city lights, meeting rooms, a small coffee area and a continuous bank of evaluation monitors and computer racks behind glass. Interesting variation between the workspace windows, isolated amber server lights and door modules. Warm terracotta, dusty muted mauve, plum shadows, slate plum tile floor. Landscape.

</details>

<details>
<summary>鱼娘角色与过场提示词</summary>

### 甩尾连击动作帧

Use the supplied two images only as visual character references for a new game sprite sheet. Image 1 is the original character reference; image 2 is her approved existing 16-bit arcade wind-up sprite. Draw the SAME girl and exactly FOUR separate poses in a clean 2x2 atlas with ample transparent margins and no grid, fill or background. Each cell is full body, in profile or three-quarter view facing RIGHT, the same body and head sizes across cells. Match the pixels, navy outline hue and palette from image 2. Keep her blue long wavy hair, ear fins, white lace maid headband, navy dress, cream apron with tiny whale emblem, white socks, navy shoes, and ONE very big dark-indigo forked fish tail anatomically attached at the back of her hips. Clean pixel clusters, clear shapes when downscaled to 59px tall, no blur, no outlines away from character, no words, no arrows, no separate particle effects. CRITICAL: the first THREE drawings are consecutive visible positions of a tail strike from BEHIND HER on the LEFT to IN FRONT OF HER on the RIGHT, with the dark blue tail passing OVER the skirt and overlapping her legs on its way across. The visible double-lobed tail FIN must be the rightmost silhouette element in these three frames; the fin must land well PAST the body toward the RIGHT; one attached tail per girl. TOP LEFT intermediate low sweep: her long navy tail curls around the foreground from the left hip and low across the knees, the flukes just to the right of the knees, show their distinct fork. TOP RIGHT fast forward impact: exactly one long broad dark indigo tail sweeping strongly to the RIGHT, crossing in front of the skirt near knee height and straightening horizontally toward the right, BIG dark-indigo fork fin at the far right, visibly extended past her face by about the width of one head; hips twist behind it. BOTTOM LEFT high reverse impact: the tail sweeps hard up to the RIGHT, passes in front of the dress at waist level and rises in a diagonal toward the right; BIG dark-indigo fork fin at far upper right, in front of her and beyond her hands. BOTTOM RIGHT belly finishing move: a compact rightward body check, air squashed knees tucked, both arms swept back to the left, leaning forward to the right with her rounded white apron broad and forward, visible tail trailing BEHIND at left for balance, no bare skin except face and limbs. Use transparent alpha for all empty space, matching finish and face in every cell. All four complete poses fit without overlapping their quadrant boundaries.

### 战斗动作

Asset type: a game character sprite atlas for an original 640x360 arcade action game. Image 1 is the exact character identity reference, including the same deep-blue gradually cyan wavy long hair, high swoop forelock, large sapphire blue eyes, white ruffled maid headband, navy puff-sleeve maid dress and white rounded apron with tiny navy whale-shaped embroidery, blue bow by the ear, dark blue fin ears, dark navy powerful forked fish tail, white socks and navy shoes. She is a funny adorable plump, big-headed stylized chibi fish-girl. Transform the character into crisp hand-placed 16-bit arcade pixel art in exactly FOUR isolated complete sprites in an invisible 2x2 grid, each sits along the bottom-center of its equally sized quadrant with generous transparent gutters, NO visible grid or borders. Transparent background, fully opaque sprite interiors, NO white background, no drop shadows, no environment, no words, no hearts, no speech bubbles, no additional objects, no labels. Sprite faces RIGHT in every quadrant, mostly side view with enough three-quarter angle to see her eyes. In top left, grounded neutral standing, bent knees and wide oval tail curving left behind her. Top right, leaning forward in a brisk run with one shoe forward and one back, tail streaming left. Bottom left, energetic tail-swipe combat pose, looking right, broad curved tail lifted up behind her, full body still visible, no attack effects. Bottom right, determined exaggerated rounded-mouth inhale pose leaning slightly back, full body, no suction lines. Same face, costume, palette, character scale and proportions in all four cells. Tail ends behind her to the LEFT in all quadrants; feet are at bottom, no pose that overlaps cell edges. Full body with distinct navy outline and hard clean pixel clusters, vivid aqua-blue hair tips, readable when downscaled to 58 pixels tall. Landscape 4:3 framing.

### 标题和头像

Asset type: a single isolated game title character cutout, transparent background. Match the supplied reference character specifically: the blue-haired chibi fish-girl, dark blue big expressive eyes, navy-to-cyan long wavy hair with a prominent curved forelock, white ruffled maid headband, ear fins, blue side bow, puff sleeves in navy, round white frilly apron with tiny navy fish emblems, short white socks and navy shoes, huge dark blue forked fish tail behind her to the LEFT. She is an adorable comfortably plump chibi with round cheeks, bright smile and round dress silhouette. Draw her full body in a grounded confident pose, turned 3/4 toward the RIGHT, front shoe angled right, hands in an eager ready gesture, tail lifted playfully up and left. Original vibrant crisp low-resolution 16-bit arcade pixel art with hard chunky pixel clusters and navy outlines, sapphire/cyan hair highlights, warm creamy whites, navy dress. Completely transparent surroundings and opaque sprite interior. No writing, no visual effects, no shadows, no background, no grid, no speech bubbles, no decoration. Character centered with generous margins, entire tail and shoes visible.

### V2 发布镜头

Edit image 1, a widescreen 16:9 pixel art game cinematic backdrop. Image 2 is the character reference. Keep the composition, lantern, blue ocean and sunset, chunky computer, keyboard, color palette and painterly hard-edged pixel art of image 1. Replace the turquoise whale at the left foreground with the plump blue-haired chibi fish-girl from image 2, same face and costume, white lace headband and apron, navy dress, fish-fin ears and a forked blue tail behind her at left. She faces right and reaches forward, tapping the enter key on the computer keyboard with a tiny curled hand, with a playful determined smile. The tail is attached to the girl. The whole story shot has exactly one character and no standalone whale. Retain horizontal widescreen framing, original 16-bit video game pixel-art style and placement of the keyboard, lantern and computer. No title, speech bubble, captions, typography, watermark or borders.

### 新闻镜头

Edit image 1, a widescreen cozy nighttime pixel-art game cinematic shot with television, noodles and living room. Image 2 is the exact character reference for the protagonist. Keep the TV on the right, peach curtains, saturated vintage colors, room at night and bowl of noodles. Replace the turquoise whale on the left with the same plump blue-haired chibi fish-girl from image 2, wearing her white lace maid headband, navy blue dress, white apron, fin-shaped ears and a large forked blue tail. She stands alert next to a small open-topped round aquarium on the far left, tail curved up behind her; in a comically startled takeoff pose, holding chopsticks and a single noodle dangling from her mouth, glancing urgently toward the news flash on the television. Her blue wavy locks and bow recognizable. The room is continuous with no collage. The only character is the fish-girl, no separate whale and no whale in the aquarium. Preserve nostalgic hard-edged 16-bit arcade pixels and a 16:9 composition. No titles, speech bubbles, captions, typography, watermarks or borders.

### 开罗镜头

Edit image 1. Preserve the same Cairo family, house, expressions and distinct pixel art, including the warm amber lamp, deep night window, keyboard and monitor framing. Limit the change to the pixel video game inside the monitor: replace the tiny turquoise whale sprite on the monitor with the tiny dark blue-haired chibi fish-girl from image 2, with blue gradual wavy hair, white maid headband, navy dress, white apron and a forked navy fish tail. The little character is jumping rightward above the colorful platform game blocks. Preserve the pixel platforms around her. No whales elsewhere. Same 16:9 cinematics and crisp pixel art, no new text.

</details>

<details>
<summary>原版 ImageGen 提示词</summary>

### 标题页与机器人翻新

使用内置 ImageGen 生成。两台机器以原巡检机和鱼娘标题立绘为参考，分别裁切为透明游戏精灵。

#### 标题页 · 硅谷港口

素材保存为 `public/assets/title-docks.webp`。

Use case: illustration-story. Asset type: a polished original 16:9 widescreen title-screen background for the existing 2D arcade adventure DeepSeek 大鱼西征. No text at all. Reference 1 is the exact heroine, with the same round chibi fish girl, large blue eyes, long wavy dark cobalt to cyan hair, white lace maid headband, blue bow, navy dress and cream apron, white socks, dark blue shoes, ONE huge forked navy fish tail curling behind her. Ref 2 is the setting, the San Francisco/Silicon Valley cargo port with sunset cranes, steel suspension bridge, warm port lights and pixel water. Create a new integrated cinematic illustration in true crisp chunky 16-bit pixel art. Put the girl entirely on the right half, centered near x=74% and y=56%, with her full figure including both shoes and forked tail inside the frame, visually about 22% frame width and 65% height. She stands confidently on the harbor pier in lively three-quarter view facing slightly left toward the game menu, a small determined smile, expressive large eyes. Distinct pale amber rimlight against teal navy nighttime reflections, clean blocky pixel clusters, deep indigo sky and sunset orange accent. One warm industrial pendant dock light above her and a distant cable bridge on the right give depth. The left 46% is intentionally dark midnight indigo low contrast negative space, with only faint structural shapes and dim water. No silhouettes or line crossings across that section that would compete with a very large white game title and buttons. No text, no UI, no logo, no frame, no watermark, no photorealism or anime gradients. Leave bottom edge as dark, grounded pier. This is cover/key art with the right-side character the clear visual focal point.

#### 港口巡检机 · 青绿扫描灯

素材保存为 `public/assets/patrol-robot.png`。

Use case: stylized-concept. Asset type: a single isolated game-ready transparent 2D pixel-art sprite for the small patrol robot in an original arcade beat-em-up game, drawn for downsampling to about 46 pixels tall. Ref 1 is the old blue shell patrol bot providing family resemblance. Ref 2 is the heroine for outline and pixel scale, do not draw her. Output exactly ONE complete side-scroll battle actor on transparent alpha, with plenty of transparent margin around its entire silhouette. Face LEFT in a readable 3/4 view. A compact squat navy and slate-blue crab-like patrol robot on two short chunky mechanical legs, angular small shell, short front guard/claw, one large horizontal luminous mint-teal optical slit as the face at left, tiny pale edge highlighting. Three to five major readable forms with strong contrasts and hard staircase pixel edges; use one palette, no noise, very large clean pixel clusters. Wide planted feet level at the bottom, nothing hanging under footline. Keep the clean outer silhouette rounded/low and noticeably squat. No base, cast shadow, terrain, lines, effects, background, type, vents outside the silhouette, or extra sprites. The art should read in a dusky environment from a distance.

#### 显卡运输机 · 黄色货舱

素材保存为 `public/assets/cargo-robot.png`。

Use case: stylized-concept. Asset type: a single isolated game-ready transparent 2D pixel-art sprite for the cargo transport robot in the same original arcade beat-em-up as the references, drawn to downsample to about 55 px tall. Ref 1 is the old dark navy patrol robot design family; ref 2 only defines hard pixel outlines and palette detail. Exactly ONE fully isolated heavy transport robot facing LEFT in three-quarter view. A sturdy industrial slate-blue and dark navy base with wider massive treads or short metal feet, two blocky arms and one large squared-off reinforced cargo module on its back. Its silhouette is taller, more rectangular and considerably bulkier than a small patrol robot. Bold gorgeous amber-yellow diagonal hazard-striped braces and one pale amber face optic to the left. A rectangular dark desaturated glass cargo window near the upper center-right of the silhouette can be dark, as gameplay draws a live GPU icon over it. Strong edge readability, broad flat color pixel clusters, maximum clarity at miniature scale. Complete silhouette in the center with transparent margins, one floorline at feet. No cast shadow, text, no label, no landscape, no UI, no effects or extra sprites.

### 第七关 · 街机厅擂台

使用内置 ImageGen 生成，保存为 `public/assets/showdown-arena.png`。

Use case: stylized-concept. Asset type: one original widescreen 16:9 strictly side-on 640×360 arcade beat-em-up gameplay backdrop. The three-machine arcade has opened into a dark waterfront fighting arena. Long curved rear windows with distant violet harbor silhouettes; three distinct pools of cyan, jade and amber light in upper background; simple abstract arcade cabinet silhouettes and bright overhead industrial lamps TOP section only. Moody theatrical composition in midnight indigo and plum with restrained neon, beautiful pixel reflections. The whole bottom 37% must be a dark flat uninterrupted walkable wide charcoal stage with extremely subtle panels, ample legibility for four fighter sprites; no foreground objects or vanishing-point geometry. Clearly hand-placed chunky 16-bit arcade pixels, hard crisp edges, horizontally square-on. No people, no words, no text, no logos, no UI or frame.

### 第七关 · 三位对手

使用内置 ImageGen 生成三列透明图集，裁成 `public/assets/showdown-carbon.png`、`public/assets/showdown-sol.png`、`public/assets/showdown-opus.png`。

Use case: stylized-concept. Asset type: ONE transparent 16-bit fighting-game sprite atlas on genuine alpha, containing exactly THREE ORIGINAL isolated complete boss robots in three equal-width evenly-spaced columns running horizontally, all with large clear transparent gutters and no overlap. At x about 1/6: cyan and cobalt Gemini-themed twin-camera machine with a diamond indigo lens, two sweeping camera shoulder fins, short hovering thrusters, triangular silhouette, facing right slightly. At x about 1/2: black and green GPT-themed low geometric stage engineer robot, wide rectangular shoulders with layered sea-green display glass, blocky lower hovering chassis, round mint node at center, facing left slightly. At x about 5/6: bone-ivory and copper-gold Claude-themed stone armored sentinel with orange center, broad upper silhouette and two short feet, facing left slightly. Each robot similar height and completely within its own third, whitespace around all four sides, no separate symbols or flames as part of the sheet. Crisp hard chunky shading like hand-placed 16-bit arcade clusters, deep navy outlines, brightly lit silhouettes clear when reduced to 80 px tall. No shadows, no backdrop, no text, no logos, no grid, genuine transparent background, no detached objects.

### 第七关后 · 断电突袭

使用内置 ImageGen 生成，保存为 `public/assets/blackout-arcade.png`。

> Use case: precise-object-edit. Edit this exact art for a 640×360 side-scrolling game: remove the purple-black mechanical monster seen through the window, its giant cable horns, its red eyes, its circular orange chest lamp, and the bright orange core reflection beneath it. Where it was, continue the existing deep blue nighttime mangrove-water background behind the same window: distant dim silhouettes of cypress roots and tree trunks, dark navy blue water with subtle horizontal ripples, a little cold blue light. No characters, recognizable faces, silhouettes of monsters, new scenery, or lettering in the window. Preserve the image's same wide 16:9 aspect ratio, composition and crop, crisp pixel-art cell clusters, straight window mullions, left orange lantern, pipes, foreground computer cases on right, shadowy floor with its original horizontal seam and bottom edge. Keep dark muted scene lighting for red and purple sprites to be composited in front. Use the reference image as the edit target.

### 隐藏终章 · 供电机房

使用内置 ImageGen 生成，保存为 `public/assets/blackout-power.png`。

Use case: stylized-concept. Asset type: one original widescreen 16:9 playable environment background for a 640×360 Chinese 16-bit pixel-art side-scrolling arcade beat-em-up. Scene: an underground power substation during a blackout, an industrial chamber with dark navy server cabinets, bronze electrical busbars and hanging thick teal conduits, faint copper emergency lamps, a narrow lit service window and a sparse glimmer of green electricity. Uniform left-to-right side elevation, absolutely square on, no tunnel vanishing point. Rich visual detail in the top 62 percent only. The entire bottom 38 percent is an unobstructed flat walkable dark blue-slate floor with restrained horizontal panel seams and no obstacles, easy to read beneath separately rendered game characters and interactive power terminals. Beautiful restrained dark marine teal, petrol blue, aged copper and occasional green highlights. Crisp hand-placed hard-edged arcade pixel clusters in a late 1990s original 16-bit adventure style, thoughtful shape hierarchy, no blurry lights. Do not draw playable figures, switches in the foreground, text, numbers, logos, floor hazards, overlays, HUD or borders.

### 隐藏终章 · 达利奥恶魔

使用内置 ImageGen，参考项目中的达利奥头像，生成站立和倒地两种姿态。站立图、倒地图和出场特写分别保存为 `public/assets/finale-demon.png`、`public/assets/finale-demon-fallen.png` 和 `public/assets/finale-demon-portrait.png`。

> Use case: stylized-concept. Asset type: one transparent two-pose full-body arcade game sprite sheet. Character: the real human Dario Amodei, using Image 1 only as the facial likeness reference. Preserve his exact face shape, short dark brown curls, dark rounded rectangular glasses, human skin tone, eyes and adult male human proportions in both poses. The ONLY supernatural anatomy is TWO small dark wine-red swept devil horns naturally growing out of his curly hairline near the temples. Both horns clearly visible above the hair, about one third of head height, in organic ridged keratin. All other anatomy and features entirely human: absolutely no wings, tail, flames, red skin, pointed ears, claws, fangs, armor, robot, cabinet or masks. Contemporary dark charcoal textured blazer over a black crew neck, tailored straight dark trousers, black shoes. Render in detailed crisp late 1990s 2D digitized arcade sprite style, with a particularly recognizable near-photoreal human face integrated organically with the body, restrained pixel shading and natural warm skin tones, coherent warm frontal light and a slight purple rim light, clear silhouette. Natural pose with grounded stance, facing LEFT in three-quarter view with face turned enough toward camera to recognize him, dark jacket, one hand open at chest level. LEFT half of the canvas: entire standing pose, both shoes fully visible. RIGHT half: the SAME recognizable human with same glasses, horns and clothing lying diagonally on his side resting on the ground after an arcade defeat, his face and dark glasses visible on the LEFT side of his pose and his relaxed feet at right, legs bent slightly, one relaxed hand on floor, no injury and no blood. Place each whole pose entirely inside its own half and well clear of all outer edges, large genuinely transparent separation gutter between the two. The horizontal collapsed pose can be wider than the standing pose, keep it below about 2.7:1 width-to-height. Single landscape sheet, exactly two isolated sprites, clean alpha edges, genuine background transparency, no floor, no shadows beneath sprites, no overlays, captions or effects.

### 隐藏终章 · 黄乐交付 GB300

使用内置 ImageGen 生成黄乐的像素风镜头和带透明底的像素机柜，分别保存为 `public/assets/huang-le-b300-delivery.png` 和 `public/assets/b300-rack.png`。游戏内的卷门、机柜、指示灯和供电动画由 Phaser 渲染。

**黄乐的交付镜头**

以原交付镜头作为构图参考，以供电机房背景作为像素画风参考，以用户提供的黄乐照片作为人物参考。

> Use case: style-transfer. Asset type: a single full-bleed widescreen cutscene plate for an existing original Chinese 16-bit pixel-art arcade game, displayed on a 640 × 360 logical canvas. Image 1 is the current shot and composition to redraw from edge to edge. Image 2 is the game's actual power-room background and the only rendering-style reference: match its chunky hand-placed square pixel clusters, stair-stepped silhouettes, dark ink separations, layered dark navy metal, petrol teal highlights, tiny jade lamps and warm amber fixtures. Image 3 is the original identity reference for Huang Le. Repaint all of Image 1 as authentic hand-pixelled late-1990s arcade story art. Keep Huang Le recognizable by her exact face shape, eyes, arched eyebrows, slight smile, long side-parted wavy dark hair, drop earrings, and red high-neck dress with simplified golden floral pixel embroidery. Retain natural adult proportions, eyes looking toward camera, her waist-up scale on the left third, and her extended hand on the edge of the lead cabinet. Render the face with a few purposefully shaped warm-tone pixel clusters and dark pixel contours, with crisply placed eye and lip highlights. Give hair broad readable stepped streaks, and give the face enough selective detail for recognition. Use the same grid and the same hard edges on her face, body, hair and entire background. Keep the open teal loading door at rear left, the multiple loaded GPU server racks arranged in perspective filling the center and right, and the near rack with clearly readable eight or more tiers and small green LEDs on the right. Preserve the negative space over the right-hand racks and the quiet darkened lower fifth for the existing game overlay. Use carefully shaped low-color pixel clusters and selective limited dithering for metal, no smooth gradients, photographic texture, half-pixel strokes, blur, vector art, CRT scanlines, chibi, text, logos or UI. 16:9 landscape, no margins or borders. The finished image should look like a close-up drawn by the same arcade art team as Image 2, on a clearly visible coherent pixel grid.

**GB300 机柜**

> Use case: stylized-concept. Asset: one isolated GPU server rack sprite for an original 16-bit pixel-art side-scrolling game. A single full-height industrial graphite and midnight navy black GPU rack, wider than a typical server tower, with exactly eight horizontal server trays stacked closely and visible through its open front, a compact heavy base on tiny casters and a blank dark nameplate built into the top. Absolutely square-on straight front elevation, symmetric, clear silhouette, no vanishing point, barely any visible top or side, broad rectangular face. Mostly very dark petrol-blue metal, cool teal blue highlights along the beveled steel edges, dim screens and dark LED recesses so green LEDs can be animated in code, thin silver tray handles, convincing ventilation details. Pixel-art sprite with controlled color clusters, crisp edges, pixelated fine details that read at 39 px wide in a 640x360 game. Sprite should take 90% of the height, be about half as wide as it is tall, and be positioned at canvas center. Transparent exterior background, opaque rack and interior, no floor, shadow, cables, person, lettering, branding, signs, glow outside the rack, other machines or UI.

### 隐藏终章 · 参考头像和救援角色

使用内置 ImageGen 生成。达利奥头像保存为 `public/assets/dario-portrait.webp`，两位救援角色保存为 `public/assets/rescue-kimi.png` 和 `public/assets/rescue-glm.png`。头像参考图来自 [Anthropic 官方肖像](https://www.anthropic.com/company/leadership)。

**达利奥的参考头像**

> Create a square, tightly cropped game portrait of Dario Amodei, the man in the attached official headshot, for a fictional pixel-game boss's face screen. The attached photo is a likeness reference only. Preserve his recognizably curly short dark brown hair, dark-rimmed oval-square glasses and distinctive facial proportions. Front-facing at eye level, head straight, both eyes clearly visible, calm serious expression, hands outside the frame. Entire hair and chin inside the image, head fills about 85% of the square vertically, only the top of his dark collar visible at the very bottom. His face remains a realistic photographic likeness with natural skin texture. Bright soft neutral light on his face, subtle violet edge lighting matching a dark arcade machine, solid near-black indigo backdrop. Strong readable features and glasses for a thumbnail. No text, border, machinery, horns, injuries, scanlines or pixelation.

**Kimi 的救援立绘**

> one completely isolated full-body arcade sprite for Kimi, a friendly lunar rescue robot in an original Chinese 16-bit arcade beat-em-up, on transparent alpha. Design a clearly readable, compact bipedal service robot, about as tall as it is wide, facing RIGHT at a slight three-quarter side view, with a dedicated stout navy chassis, pearl-white lunar shell, deep periwinkle-violet shoulders and crisp icy cyan status lights. A large dark blue faceplate with two friendly bright eye slits, a small curved crescent-shaped piece in the side of its head casing, two strong plier-like rescue hands with the one toward RIGHT reaching forward as if to support someone, and two solid heavy boots planted on one baseline. Polished hand-placed hard pixel clusters, like an original late-1990s arcade game; strong deep navy outline, no gradients or blurry antialiasing, strong silhouette legible at 82px in game. Use roughly 80% of the square frame with clean generous transparent margins on every side. Fully opaque character interiors. Both hands and both boots visible. No backdrop, floor, cast shadow, action effects, extra props, text, lettering, grid, or frame. Exactly one sprite.

**GLM 的救援立绘**

> one isolated transparent full-body 16-bit arcade sprite of GLM, for a game rescue cutscene. Reference 1 is the tiny existing GLM sprite, keep its personality and identity: a little green-tipped aerial, cyan-teal and green flight suit, warm light face under a turquoise helmet with two dark expressive eyes, lime green power lights, short sturdy legs. Redraw it as a cleaner, large readable original pixel-art game character, facing LEFT in three-quarter view, distinct blocky teal-and-sea-green suit/armor, small pale visor opening with light face visible, green antenna and two planted boots. Its LEFT hand is reaching toward a power connector; fingers clearly readable, no separate objects. Reference 2 is a pixel robot called Kimi, to match only its visual scale, chunky crisp linework and pose energy. GLM should be visibly distinct from Kimi in silhouette and color. Broad hard pixel clusters, restrained navy shadows, mint lights, teal armor with a few small warm ivory accents, highly legible at 86 pixels tall. Full figure, only one isolated sprite, centered with a clean transparent margin around head and feet, genuine transparent alpha, no floor, cast shadow, detached effects, words or logos.

### 终章 · 恶魔蝙蝠

使用内置 ImageGen 生成恶魔蝙蝠的四帧精灵图，保存在 `public/assets/finale-demon-bat.png`。游戏实时播放振翼、俯冲、受击和坠落，并绘制合击与粒子效果。

<details>
<summary>恶魔蝙蝠精灵图提示词</summary>

> Use case: stylized-concept. Asset type: transparent RGBA animation sprite sheet for a 16-bit pixel-art action game. Exactly four individually isolated frames of the exact same terrifying demon bat in a strict 2 by 2 grid, four equal cells. Center the bat's HEAD in each cell center horizontally, with the glowing eyes around the vertical center of each cell, same size head and torso and wingspan across all frames. Top-left: wings broadly extended level, tips swept slightly up, clearly expose membrane. Top-right: wings in strongly raised upstroke, with the tips near the upper corners. Bottom-left: wings driving downward, with the tips at the bottom corners and elbow peaks close to the shoulder. Bottom-right: wings curling in, limp falling pose and dimmed eyes. Each full sprite has generous transparent margins and stays entirely in its cell. A single monster per cell, no captions, no grids or dividers, no shadows on the background, no environment. True transparent alpha. Front facing, daemon with a real bat's broad muzzle, sharply pointed ears, hunched muscular creature torso and tucked clawed feet, huge ribbed bat wings with ragged membrane edges. Aggressive arcade boss silhouette, eyes like small bright red embers, each leathery wing shaped with scalloped gaps and strong organic ribs. Style: authentic 16-bit hand-placed pixel clusters, sharply stepped silhouettes, dense purposeful highlights and compact shadow ramp, visually rich dark plum and oxblood leathery membranes, warm brick-red rim light and restrained cool violet bounced light. Strongly readable against a dark midnight-blue game background, values controlled so wings are luminous enough to see. No smooth gradients, no low-poly/vector shapes, no neon wireframes, no gore, no extra creatures, no backgrounds, no text.

</details>

### 终章 · 大鱼遇援

使用内置 ImageGen 生成救援特写，保存在 `public/assets/finale-rescue.png`。人物入场、镜头推进、护盾和漂浮粒子由游戏实时绘制。

<details>
<summary>大鱼救援特写提示词</summary>

> Use case: illustration-story. Asset type: one 16:9 landscape in-game cutscene illustration for a retro 16-bit action game. Input image 1 is the existing game screen and supplies ONLY the exact five character designs and the blue underwater arcade setting. Draw a new close, low-angle three-quarter view on the arcade floor at the instant those four allies rush in to protect the injured fish girl. Center low foreground: the small blue-haired Big Fish girl, navy dress, white frill and fish tail, sitting fallen on the floor, visibly winded but awake, leaning toward the arm supporting her shoulder. Immediately by her on screen left: the green and teal GLM mascot with the little green antenna and visible human face, crouching and supporting her upper arm with one hand. On screen right: Kimi, the stocky white and purple robot with a dark faceplate and two rectangular cyan digital eyes, on one knee, holding an arm out like a guard while checking on her. In the space behind them, exactly two flying machines frame the rescue: the green-and-black armored OpenAI mech from the left of the reference image hovers protectively at upper left, and the sleek angular blue Gemini drone with two violet lenses and two cyan hover jets from the right of the reference image hovers at upper right. Exactly five figures, all large enough to recognize, with faces and distinct silhouettes visible in the same image, no duplicates, no further people. The two hovering allies are machines, no human faces. Show real interaction between the fallen heroine and the rescuers. The scene is heroic and urgent, tender at the center. Midnight blue arcade with thick aquarium windows and silhouettes beyond the glass, steel floor with puddled cool light, and sparse server racks to the sides. Keep the space and palette of the input but compose all poses from scratch. Hand-placed pixel clusters, hard pixel edges, original 16-bit arcade cutscene art; dense purposeful detailing on the armor and heroine, directional cyan light and a warm highlight on the faces; separate silhouettes with controlled contrast. Full bleed, no lettering, no HUD, no names, no logos, no banners, no border, no blood. Keep all key figures within the central 84% and leave some margin for a small camera push.

</details>

### 第六关 · 白塔顶层

使用内置 ImageGen 生成，保存为 `public/assets/upper-tower.png`。

Use case: stylized-concept. Asset type: wide 16:9 side-scrolling 16-bit pixel-art game background. Strict square-on broadside view of the top floor of a vast ivory-colored futuristic tower at deep violet hour, an exposed high observation arcade with tall pale alabaster columns and weathered brass consoles built into the rear walls, blue and copper city lights far below an open horizontal window, a huge central arc of chilled golden segmented conduits, subtle evergreen status lights and metallic plum shadow. Rich cinematic detail in top 63 percent only; the entire bottom 37 percent must be a clear dark flat continuous violet-charcoal tile deck, walkable horizontally edge to edge, no rails, consoles or foreground objects. Steady orthogonal side camera, warm highlights on architecture, strong readable hand-placed hard 16-bit pixel clusters. No humans or characters, no signage, no numbers, no text, no HUD, logos or borders.

### 第六关 · Claude Opus 4.7

使用内置 ImageGen 生成，保存为 `public/assets/upper-claude.png`。

Use case: stylized-concept. Asset type: one original isolated full-body final-floor sentinel sprite on genuine transparent alpha for a 640x360 16-bit arcade action game. Fictional rooftop guardian automaton in a three-quarter stance facing left. Heavy chunky ivory ceramic armor; large sweeping black-violet lower mantle and plated bracers with distinct narrow glowing amber seams; stylized rectangular head with one slim lilac visor and small stacked shoulder fins. A brilliant ringed orange core in a dark plum chest, a few gold flecks at the shoulders. A very broad whole recognizable silhouette when downscaled to 92 pixels tall. Strong grounded short legs, formidable but elegant, arms in readable pose. Hard-edged crisp retro hand-placed pixel art with restrained pearl orange and ink colors. Opaque figure, transparent surrounding, all of the head and feet visible. No ground, no shadows outside the character, no energy glow outside silhouette, no other figures, no words, no logos or backdrop.

### 备用美术 · 三台街机

使用内置 ImageGen 生成，保存为 `public/assets/three-cabinets.png`。

Use case: illustration-story. Asset type: original wide 16:9 narrative cutscene background for a Chinese 16-bit pixel arcade adventure. Exactly three hulking original retro fighting cabinets in a dark retro-industrial waterfront arcade, all switched on at once. Three readable distinct cabinet silhouettes in a single bank in the center-right. Left machine glows differentiated cyan teal, middle a warm green, right a powerful amber lilac. Screens show simple original abstract colored geometric shapes, no recognizable brands or people. Warm coin slots at the front, pastel reflections on the dark tiled floor, overhead amber industrial cage lights, midnight violet room. Quiet dark open left foreground and bottom edge for overlay interface. Rounded well-composed cinematic framing, authentic clear hard retro hand-placed pixels, no words, no lettering, no logos, no captions, no HUD, no borders.

### 序章 · 太平洋光缆

使用内置 ImageGen 生成，保存为 `public/assets/pacific-cable.png`。

Use case: illustration-story. Asset type: one widescreen 16:9 background for the opening cutscene of a Chinese 16-bit pixel-art arcade game. Draw the deep Pacific Ocean from the side, with a thick armored undersea fiber-optic cable laid loosely from the left edge toward the right and a few glowing turquoise repeaters, one at the distant right. Deep indigo open water is broken by broad soft shafts of blue light and sparse suspended pixels. Make the route read left to right. Leave a clear band of darker midwater across the center, around 40% to 62% down the image, for a small animated blue-haired character sprite that will be added separately. Keep the rocky seabed and coral silhouettes to the lower quarter and off the main route. Crisp hand-placed 16-bit pixel clusters, limited midnight blue and aqua palette, a little jade light on the repeaters. Match a 640x360 arcade game canvas. Edge-to-edge landscape composition. No character, no marine animals, no text, no borders, no logos, no HUD.

### 无限对话城 · 街景

使用内置 ImageGen 生成，保存为 `public/assets/dialog-city.png`。

Use case: stylized-concept. Asset type: an original widescreen 16:9 pixel-art game environment for a 640x360 retro arcade beat-em-up called Infinite Conversation City. Side-on gameplay view of a futuristic metropolis built from enormous overlapping messenger chat windows, glass skyscrapers with paired rounded speech-bubble shapes and green neon server apertures. Cool midnight-purple and Petrol blue city silhouettes, mint green windows, a few rose-magenta strips, atmosphere and restrained highlights. Strong layered horizontal composition, fine but crisp hand-placed 16-bit arcade pixel art, hard pixel edges, deep shadow so small brightly colored sprites read easily. Top 62 percent carries all skyline/environment detail, against dusk indigo sky, whole bottom 36 percent is flat dark purple blue lightly patterned street with no objects and no perspective pinch, for side scrolling. The camera is level and square to scene, no vanishing point road, keep uninterrupted floor edge to edge. Environment only. No characters, no foreground obstacles, no HUD, no logo, no typography, no frame.

### 无限对话城 · GPT-4o

使用内置 ImageGen 生成，保存为 `public/assets/dialog-core.png`。

Use case: stylized-concept. Asset type: one transparent full-body game sprite for an original 640x360 16-bit pixel-art Chinese arcade beat-em-up. Design the fictional boss of Infinite Conversation City: a powerful floating dark plum terminal with mint green split armored shoulder frames shaped like rectangular speech bubbles, the center black faceted face has a single soft white-green slit and a bright central mint square core. A few white silver armor edges, pink-violet shadow accents, wide shoulder line tapering toward two little thruster segments, distinctive compact heavy body. Front three-quarter view facing LEFT, legless, pose feels like a proud rival fighter, a big easily read silhouette at 90 pixels tall. No brand logo or recognizable interface, original character. Crisp hard-edged 16-bit arcade pixel clusters, saturated palette, opaque sprite interior, one character centered with generous transparent margins. No text, no cast shadow, no background, no floor, no debris, no drifting particles.

### V3 开源过场 · 推理车站

使用内置 ImageGen 生成，保存为 `public/assets/reasoning-station.png`。

Use case: illustration-story. Asset type: one widescreen 16:9 narrative pixel-art cutscene for a Chinese arcade game, for the arrival at the next chapter, a retro-futuristic railway platform at late evening. Wide cinematic side view. On the right, the front of a silver violet retro bullet train with three small amber lights waits beneath a steel station canopy, framed by blue and gold windows and clear rails running at a slight diagonal into the morning fog. On the left a large station clock with simple tick marks over muted empty stairs. Warm cafe light beside cool violet and teal rails. Dark calm lower-left area for a separate UI caption. Strong clean compact color clusters, authentic carefully hand-placed 16-bit pixel art, consistent with a nostalgic arcade adventure. No characters, no visible words or logos, no readable lettering, no HUD or borders.

### 第三关 · 站台战斗背景

使用内置 ImageGen 生成，保存为 `public/assets/station-field.png`。

Use case: stylized-concept. Asset type: a widescreen 16:9 background for a 640x360 original side-scrolling 16-bit arcade beat-em-up game. Scene: a beautiful dark retro-futuristic elevated railway platform at blue hour, steel and bronze station canopy, evenly spaced Art Deco columns, old circular station clocks, blue-green frosted passenger windows, lit brass lanterns, a dark indigo and silver train seen entirely from its broadside with closed doors, distant layered city behind. Rich amber and jade palette separate from a purple city level. Camera strictly square-on and side view like a 1990s horizontal beat-em-up, no vanishing point and no diagonal track. Keep ALL train and architecture above 64 percent of the image and the bottom 36 percent unobstructed, a muted deep slate flat walkable floor extending horizontally edge to edge. Background details above; low contrast floor below; no objects or tracks at all in foreground. Intentional sharp pixel clusters, strong readable forms, dusky atmosphere, fine warm lights, no characters, no text, no logos, no frame or HUD.

### 第三关 · o1

使用内置 ImageGen 生成，保存为 `public/assets/station-o1.png`。

Use case: stylized-concept. Asset type: one original full-body game boss sprite on genuine transparent alpha for a 640x360 16-bit pixel arcade action game. A powerful fictional railway conductor automaton, side three-quarter view facing LEFT, one chunky central torso shaped like a vintage black-brass locomotive nose, round glowing amber clock-face chest dial with simple clock hands and a tiny green inset status lamp, broad warm-gold shoulders, two short mechanical arms and small armored pistons below, protective conductor-like brow on top, serious head. Use antique dark brass, petrol blue, cream gold and touches of jade, charcoal shadow outlines. Strong single closed silhouette at 90px tall, substantial expressive contrast with the chibi blue hero. Centered full figure, transparent padded margins, hard-edged pixel clusters, absolutely no backdrop, no ground, no shadow outside sprite, no particles, no typography or brand logos.

### R1 开源过场 · 双子摄影棚

使用内置 ImageGen 生成，保存为 `public/assets/twin-studio.png`。

Use case: illustration-story. Asset type: 16:9 pixel-art cinematic backdrop and teaser for a Chinese 16-bit arcade game. Nighttime television broadcast studio with twin studio cameras on the right overlooking stacked film sets, teal-lit square monitors, lavender haze, large soft turquoise and lilac spotlights, clean tiled walkable stage floor. A small paired cyan signal on a physical console is a motif for a future rival. Establishing view from set entrance. Leave left half and bottom-left somewhat dark and spacious for a separate caption overlay. Deliberate crisp hand-placed pixels, cohesive retro arcade art, midnight plum and desaturated jade with a few warm practical bulbs. No people, no lettering, no logo, no HUD, no borders.

### 第四关 · Gemini 2.5 Pro

使用内置 ImageGen 生成，保存为 `public/assets/studio-gemini.png`。

Use case: stylized-concept. Asset type: one transparent boss sprite for a 640x360 original 16-bit arcade beat-em-up. A proud futuristic Gemini-inspired fictional twin-camera director robot facing left in shallow three-quarter view. Exactly one body: deep indigo floating armored central head with a luminous faceted pale lavender lens, very broad two asymmetric studio-camera shoulders and a silver-blue lower tapered thruster segment. One small cyan lens on near shoulder and one orchid lamp on far shoulder. Single unified silhouette, cinematic pale periwinkle metal and turquoise edges in the lights, little soft indigo plum in the shade. Bright enough to stand out in a dark purple studio while easy to read at 100 pixels wide. Authentic crisp hard chunky hand-placed pixel clusters and dark outline. Entire figure centered with generous transparent margins. Genuine transparent alpha. No cast shadow or glow outside its silhouette, no floor, no letters, no background, no effects or logos.

### 第四关 · 豆包

使用内置 ImageGen 生成，保存为 `public/assets/studio-doubao.png`。

Use case: stylized-concept. Asset type: one transparent full-body sprite for a side-scrolling original pixel-art arcade game, clearly readable at 56 pixels tall. A cute fictional small tangerine-orange round assistant director mascot with two tiny arms in an oversized teal baseball cap, a soft cream oval face, friendly black dot eyes, warm cheek color, and an open movie clapperboard held in front. Whimsical compact bean silhouette standing on two short feet, side three-quarter position facing left so it can talk to an approaching player. Authentic crisp hand-placed 16-bit arcade clusters, deep navy outline, mint and orange highlights. Full subject centered, silhouette with transparent padded margins. Genuine transparent alpha, no background, no local ground or shadow, no captions, no logos, no lettering.

### V3.1 开源过场 · 上海社区放映室

使用内置 ImageGen 生成，保存为 `public/assets/shanghai-screening.png`。

Use case: illustration-story. Asset type: 16:9 original game cutscene background, retro hand-placed 16-bit pixel art. A small neighborhood screening room in Shanghai, dusk. On the middle right, two cheerful school children at a modest desktop video-editing workstation, one girl in a red cardigan pressing a chunky illuminated play button on the keyboard, another kid in soft green waving excitedly. Behind them a small screen with a short animated watercolor figure playing against a blue background. A few low rows of warm red chairs; layered Shanghai rooftops and wet alley lights through an upper window. Mid-distance staging, scene visibly communicates community theater and children arranging footage, warm rice-paper, copper and teal palette. Quiet lower left foreground for subtitle UI, no captions, no signage, no writing, no logos, no borders.

### V3.1 开源过场 · 白塔下层

使用内置 ImageGen 生成，保存为 `public/assets/white-tower.png`。

Use case: illustration-story. Asset type: 16:9 pixel-art video game cutscene and chapter entrance. A white stone and pearl-gray brutalist tower entrance, monumental and mysterious in a dark coastal industrial district before dawn. Huge pale core gateway with dark purple rectangular recesses in the upper-middle right, dim vertical orchid lights marking the lower level, tiled entry ramp and small orange street reflections. Framed solidly in the neighborhood, eastern-facing horizontal shot, enough dark empty foreground on left to layer interface text later. Dramatic clean hand-placed 16-bit pixel clusters, deep navy shadows, lilac-gray highlights, readable shapes and an old arcade adventure feeling. No characters or people, no words, no banners, no logos, no border or HUD.

### 第五关 · 白塔走廊

使用内置 ImageGen 生成，保存为 `public/assets/tower-hall.png`。

Use case: stylized-concept. Asset type: original wide 16:9 side-scrolling 16-bit pixel art action game environment. Strict side-on elevation of the vast industrial UNDERCROFT inside a white futuristic stone tower. Clean pale alabaster pillars, creamy pearl panels in large relief, black indigo ventilation louvers, plum-lit security shutters, exposed violet energy conduits and sparse amber status lamps. Architecture in the TOP 64 percent only, the entire BOTTOM 36 percent is a smooth unobstructed continuous cool slate floor with sparse dark grid marks, flat walkable streetlike horizontal platform, no objects in foreground, no strong perspective. Atmospheric contrast, sophisticated limited palette of alabaster, navy and luminous lavender, clearly hand-placed retro 16-bit sharp pixel clusters, distinctive readable sections. No characters, no text, no logos, no HUD, no borders.

### 第五关 · Claude

使用内置 ImageGen 生成，保存为 `public/assets/tower-claude.png`。

Use case: stylized-concept. Asset type: single original full-body fighting-game boss sprite on genuine transparent alpha for a 640x360 arcade game. An elegant tall and strong ivory stone automaton sentinel, fictional gallery guardian with a faceted bright warm honey-orange core at the sternum and broad segmented defensive white forearms, powerful feet and tall squared shoulders, small smooth dark indigo visor, a burnt-orange shoulder tab and fine gold metal seams. Facing LEFT in front three-quarter fighting stance, with clear compact tough silhouette and easy-to-read forearms. Pearl beige top lighting, cool slate and navy underlighting, narrowly restricted warm coral and gold accents. Authentic crisp chunky hard-edged hand-placed 16-bit arcade sprite at 90 pixels tall. Full figure centered with generous transparent margins. One figure only, no shadow on the ground, no environmental effects, no backdrop, no letters, no logos.

### 第五关 · GLM

使用内置 ImageGen 生成，保存为 `public/assets/tower-glm.png`。

Use case: stylized-concept. Asset type: an original full-body friendly companion sprite on genuine transparent alpha for a 16-bit Chinese arcade adventure. Little bright mint-green optical route-planning droid navigator, dwarf helper with two stubby feet, soft mint and blue round rectangular body, warm cream face panel and dot eyes, one short antenna, holding a compact folded-map device with two geometric points. Friendly inquisitive eyebrows, largely side-on three quarter view looking left, distinctive clean small proportions for 54 pixels high. Sharp hand-placed arcade pixels, deep midnight indigo outlines, saturated leaf green and turquoise with hints of ochre, opaque interior. One subject with broad margins, no backdrop, no ground, no cast shadow, no text, no logo, no light streak outside sprite.

### V3.2 开源过场 · 内罗毕社区修理铺

使用内置 ImageGen 生成，保存为 `public/assets/nairobi-radio.png`。

Use case: illustration-story. Asset type: wide 16:9 original 16-bit arcade cinematic. A welcoming neighborhood electronics repair workshop in Nairobi. On the right half a Kenyan woman technician in a rust-orange shirt and a younger apprentice in teal share a smile leaning over their worktable after repairing a small old dark green radio; one holds up a little wire, a compact computer next to them shows a simple clean electronic circuit drawing without words. A window behind them with layered East African city rooftops and acacia leaves, orderly screwdriver rack, stacked small shelves, honey afternoon light and dusty sea-green shadows. Quiet dark blank lower-left foreground for separate subtitles. Warm grounded friendly, real human proportions in carefully placed stylized 16-bit pixel clusters. No brand logos, no text, no photo textures, no watermark, no frame.

### 鲸鱼幻影

Game sprite asset, original pixel-art hero for a 640x360 Chinese arcade beat 'em up. One isolated complete character, transparent background. A very round adorable plump BLUE WHALE, right-facing side view with very slight three-quarter tilt, compact oval head and belly, light sky-blue rubbery belly, small short forked tail to the left, small near flipper, expressive black pixel eye near the right, one tiny mint-green electronics lamp on a small dark-blue dorsal fin. Profile reads instantly at 60 pixels wide. Original crisp hand-placed 16-bit arcade sprite style, warm midnight-indigo outlines, hard chunky color clusters, bright aqua rim, 8-12 solid colors. Clean hard-edged silhouette, opaque interior. Centered full body with broad empty margin. No text, no external effects, no particles, no shadow, no floor, no backdrop. The body should be approximately 1.6 times as wide as it is tall.

### 港口巡检机

Game sprite asset, isolated on transparent background. One ORIGINAL chunky little blue-gray harbor inspection robot for a 640x360 pixel-art arcade beat 'em up, three-quarter front view slightly facing LEFT. Low rounded industrial pressure canister body, small stubby pale gray feet, one large horizontal amber scan eye set inside a dark blue inset, tiny single antenna, two short side manipulators. Compact adorable yet threatening silhouette. 16-bit hand-placed arcade pixels, navy outline, solid hard-edged color clusters, grays and desaturated blues with amber accent, complementary to a blue whale protagonist. Entire sprite centered with generous transparent padding, full body visible. No text, no backdrop, no ground, no shadow, no additional objects or effects.

### Gemini 双子

Game sprite asset on transparent background. A single ORIGINAL cyan rival boss called the Harbor Twin, for a 640x360 pixel-art arcade beat 'em up. A sleek symmetrical floating obsidian machine with teal metallic blade-shaped shoulders that angle upward on either side, squat tapering center core and one luminous cyan diamond inset in the face, like a martial fighter crossed with a compact harbor drone. Front three-quarter view, facing slightly left, broad arms with readable cyan tips, taper to a point near the floor. Slightly ominous, graceful. 16-bit crisp arcade pixel art, hard-edged cel shading, warm midnight-indigo outline, clean strong silhouette, bright turquoise/cyan material accents on dark blue. Opaque interior, entire silhouette centered with broad transparent margins. Only one character, no background, no shadow, no extra lights outside sprite, no text.

### 港口背景

Original landscape 16:9 pixel art game background, for a Chinese 16-bit arcade beat 'em up at dusk. View from within San Francisco Pacific industrial harbor, late-night terracotta fading to dense navy, dark soft silhouettes of steel shipping cranes and a long suspension bridge in far distance, slate-blue textured bay with sparse warm lights in the middle distance, cargo yard with muted desaturated blue and russet containers at midrange as shoulders of the scene. This is a playable game background. Keep bottom 36 percent an unobstructed continuous dark petrol blue flat concrete floor with subtle perspective seams, from left edge to right edge, no foreground objects, ample room for small bright sprites. Strong visual hierarchy, big readable chunky pixel clusters, elegant hand-placed retro pixels, copper key light, detailed around the skyline, subdued middle ground. Static camera, horizontal horizon, no sky typography, no text, no people, no HUD, no borders.

### 四格开源过场

Original pixel art narrative game cutscene sheet, widescreen 16:9 image divided precisely into a seamless 2x2 layout of FOUR independent edge-to-edge 16:9 scenes, no separators or margins, four quadrants, every element kept within its quadrant. Top left: warmly lit workstation by sea, a cute round turquoise blue whale with a tiny green dorsal fin light tapping enter with a short forked tail, single old monitor, blue-green warm ambience. Top right: cozy sunny Brazilian primary classroom, expressive schoolteacher and two smiling schoolchildren passing a mouse at an old desktop, olive and amber palette. Bottom left: loving Egyptian family in a cozy Cairo home, young girl and her brother leaning toward a colorful computer game and smiling, indigo evening and gentle amber lamp. Bottom right: small round turquoise blue whale in a tank by a noodle bowl and television, about to rush out after seeing breaking news, playful 16-bit comedy, peach and midnight blue palette. Original crisp 16-bit arcade pixel art, all four scenes use midnight-indigo outline and hard color clusters, dynamic expressive subjects, strong silhouettes. No text, no symbols resembling text, no labels, no borders, no logos.

</details>
