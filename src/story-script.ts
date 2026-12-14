import type { sound, StoryId } from './session'
import { rackCount, rackTiming } from './b300-racks'
import { clashTiming } from './finale-clash'
import { tr } from './localization'

export const communityArt = {
  'word-game': [], family: [],
  rooftops: ['family-cheer'],
  'score-fix': ['school-cheer'],
  screening: ['screening-cheer'],
  radio: ['radio-cheer'],
} as const
export type CommunityMotion = keyof typeof communityArt
export type Motion = CommunityMotion | 'packing' | 'swim' | 'landing' | 'dock-briefing' | 'publish' | 'school' | 'launch-news' | 'notice'
  | 'depart' | 'arrival' | 'world' | 'dinner' | 'power-cut' | 'intruder'
  | 'ambush' | 'crew' | 'b300-delivery' | 'b300-boot' | 'b300-feed' | 'rematch' | 'pro-awakening'
  | 'finale-clash' | 'finale-thanks' | 'epilogue' | 'game-studio' | 'world-code' | 'vr-headset' | 'sky-race' | 'end-card'

type Cue = Parameters<typeof sound.play>[0] | 'greeting'
export type Shot = {
  image: string
  motion: Motion
  // Time of the last animated frame. Non-cinematic shots hold there for the player.
  duration: number
  title: string
  copy: string
  largeCaption?: boolean
  display?: string
  celebration?: { image: string; shout: string }
  broadcastActor?: string
  cues?: readonly (readonly [seconds: number, cue: Cue])[]
  captions?: readonly (readonly [seconds: number, speaker: string, line: string])[]
}

export type Sequence = { label: string; shots: readonly Shot[]; cinematic?: boolean }

export const tvRevealEnd = .85
export const rescueTiming = { connect: 1.95, release: 3.72, rise: 4.32, upright: 5.55, duration: 6.25 } as const
export const b300Feed = {
  connect: .45,
  upgrades: [
    { at: 1.88, version: 'DeepSeek-V16 Pro' },
    { at: 3.45, version: 'DeepSeek-V32 Pro' },
    { at: 5.02, version: 'DeepSeek-V64 Pro' },
    { at: 6.59, version: 'DeepSeek-V99 Pro' },
  ],
  duration: 8,
} as const
export const uploadEnd = 2.35
export const releaseCheer = uploadEnd + .48
// The action, its sound and the cut to the audience share the same clock.
export const word = { pick: 1.58, correct: 1.77, pass: 2.55 }
export const cairo = { start: .87, hello: 1.16, reply: 2.75 }
export const rooftops = { build: .42, run: 1.46, jump: .82, finish: 4.08, cheer: 4.65 }
export const score = { wrong: .8, fix: 1.82, tied: 2.65, cheer: 3.38 }
export const screening = { play: 1.04, show: 1.35, cheer: 3.48 }
export const radio = { found: 1, music: 2.33, dance: 2.99 }
export const whaleWorld = { studio: 4, editor: 6, headset: 2, launch: 4, race: 12 } as const
export const thanksTiming = { record: 4.75, send: 8.2, offerHand: 11.1, leave: 12.75, duration: 15.45 } as const

function publish(version: string, image: string, shout: string, copy: string): Shot {
  return {
    image: 'publish', motion: 'publish', duration: 5, celebration: { image, shout },
    title: tr(`${version} 已开源`, `${version} Is Now Open Source`), copy,
    cues: [[.49, 'click'], [uploadEnd, 'publish'], [releaseCheer, 'applause'], [releaseCheer + .12, 'cheer']],
  }
}

function notice(title: string, copy: string, display: string, broadcastActor: string): Shot {
  return { image: 'news', motion: 'notice', duration: tvRevealEnd, title, copy, display, broadcastActor, cues: [[.48, 'news']] }
}

const gpt4oReport = notice(tr('新闻快报 · GPT-4o', 'Breaking News · GPT-4o'),
  tr('智商大大提高！', 'A whole lot smarter!'),
  tr('GPT-4o 登场', 'GPT-4o Debuts'), 'dialog-core',
)

function arrival(image: string, title: string, copy: string): Shot {
  const duration = image === 'dialog-city' ? 2.76 : image === 'showdown-arena' ? 2.43 : 2.5
  return { image, motion: 'arrival', duration, title, copy, cues: [[.3, 'leap'], [2.4, 'gate']] }
}

export const stories: Record<StoryId, Sequence> = {
  'port-prologue': {
    label: tr('序章', 'Prologue'), shots: [
      {
        image: 'news', motion: 'launch-news', duration: tvRevealEnd,
        title: tr('2022.11.30 · 新闻快报', '2022.11.30 · Breaking News'),
        copy: tr(
          'ChatGPT 一上线，聊天截图就刷屏了。有人找它写代码，有人让它编科幻故事。',
          'ChatGPT launches, and chat screenshots flood the internet. Some ask it to write code. Others ask for sci-fi stories.',
        ),
        display: tr('引爆 AI 热潮', 'Goes Viral'),
        cues: [[.48, 'news']],
      },
      {
        image: 'packing', motion: 'packing', duration: 1.4,
        title: tr('大鱼 · 公开频道', 'Big Fish · Public Channel'),
        copy: tr('“我去硅谷，找他们蒸馏两招。”', '“I’m off to Silicon Valley to distill a trick or two.”'),
      },
      {
        image: 'pacific-cable', motion: 'swim', duration: 3.8,
        title: tr('沿光缆穿过太平洋', 'Across the Pacific by Cable'),
        copy: '',
        cues: [[.2, 'leap']],
      },
      {
        image: 'harbor', motion: 'landing', duration: 2.73,
        title: tr('着陆 · 硅谷港口', 'Landfall · Silicon Valley Docks'),
        copy: tr('先和 GPT-3.5 的陪练机热热身。', 'Warm up with the GPT-3.5 training bot.'),
        cues: [[.7, 'leap'], [2.25, 'land']],
      },
    ],
  },
  'port-gemini': {
    label: tr('硅谷港口', 'Silicon Valley Docks'), shots: [{
      image: 'harbor', motion: 'dock-briefing', duration: .85,
      title: tr('下一场在隔壁泊位', 'The Next Trial Is One Berth Over'),
      copy: tr('GPT-3.5 等你挑战。', 'GPT-3.5 is ready for your challenge.'),
      cues: [[.48, 'news']],
    }],
  },
  'v2-opening': {
    label: tr('V2 · 开源之后', 'V2 · After the Release'), shots: [
      publish('DeepSeek-V2', 'harbor', tr('耶！开源啦！', 'Yay! It’s open source!'), tr(
        '大鱼说，“免费下载，拿回家随便改。做出好玩的，记得给我也玩玩！”',
        '“Download it for free, make it yours, and save me a turn!” says Big Fish.',
      )),
      {
        image: 'school', motion: 'word-game', duration: 3.68,
        title: tr('巴西 · “换我！换我！”', 'Brazil · “My Turn!”'),
        copy: tr(
          '老师用 V2 把今天的葡语生词做成游戏。下课铃响了，鼠标还在全班传。',
          'V2 helped turn vocabulary into a game. Even after the bell, everyone wants a turn.',
        ),
        cues: [[word.pick, 'click'], [word.correct, 'school'], [word.pass, 'pop']],
      },
      {
        image: 'family', motion: 'family', duration: 4.15,
        title: tr('开罗 · “妈妈，它认识我！”', 'Cairo · “Mum, It Knows Me!”'),
        copy: tr(
          '姐姐用 V2 给小游戏加了阿拉伯语。大鱼一喊“萨米”，弟弟就笑着按重来。',
          'His sister added Arabic with V2. Each time Big Fish says “Sami,” he hits restart.',
        ),
        cues: [[cairo.start, 'click'], [cairo.hello, 'greeting'], [cairo.reply, 'pop']],
      },
      { ...gpt4oReport, largeCaption: true },
      {
        ...gpt4oReport, motion: 'depart', duration: 3.3,
        title: tr('面条还挂在嘴边', 'Noodles on the Run'),
        copy: tr(
          '大鱼已经叼着面钻进光缆。',
          'Big Fish is already down the cable with noodles dangling from her mouth.',
        ),
        cues: [[.7, 'leap'], [1.4, 'spit']],
      },
      arrival('dialog-city',
        tr(
          '下一站 · 无限对话城',
          'Next Stop · Infinite Conversation City',
        ),
        '',
      ),
    ],
  },
  'v3-opening': {
    label: tr('V3 · 开源之后', 'V3 · After the Release'), shots: [
      publish('DeepSeek-V3', 'dialog-city', tr('好耶！V3 来啦！', 'Hooray! V3 is here!'), tr(
        '萨米寄来一张画。“大鱼，你能从我家屋顶一路跳到河边吗？”',
        'Sami sends a drawing. “Big Fish, can you jump from our roof all the way to the river?”',
      )),
      {
        image: 'cairo-rooftops', motion: 'rooftops', duration: 6.15,
        title: tr('开罗 · 萨米画的第一关', 'Cairo · Sami’s First Level'),
        copy: tr(
          '姐姐把 V3 下到家里的电脑上，跟它一起写代码，把弟弟画的屋顶搬进了游戏。',
          'With V3’s help, Sami’s sister codes his hand-drawn rooftops into their game.',
        ),
        captions: [[rooftops.cheer, tr('开罗 · “最后一局！”', 'Cairo · “One Last Go!”'),
          tr('姐弟俩刚通关，爸爸又伸手要手柄。这已经是他第五个“最后一局”了。', 'The kids beat their own level. Dad asks for his fifth “last go.”')]],
        cues: [[rooftops.build, 'click'], [rooftops.run, 'leap'],
          ...[.5, 1.5, 2.5].map(step => [rooftops.run + step * rooftops.jump, 'card'] as const),
          [rooftops.finish, 'sample'], [rooftops.cheer, 'high-five']],
      },
      notice(tr('来自 Google 的直播', 'Live from Google'),
        tr(
          '大鱼放下筷子，决定去现场看看。',
          'Big Fish puts down her chopsticks and heads over to see for herself.',
        ),
        tr('Gemini · 园区演示', 'Gemini Live Demo'), 'studio-gemini',
      ),
      arrival('google-campus',
        tr(
          '走进 Google 园区',
          'Inside Google’s Campus',
        ),
        tr('前台指向玻璃门后的原型实验室。Gemini 2.0 Flash 已经上线。', 'Reception points her to the prototype lab behind the glass doors. Gemini 2.0 Flash is already online.'),
      ),
    ],
  },
  'r1-opening': {
    label: tr('R1 · 开源之后', 'R1 · After the Release'), shots: [
      publish('DeepSeek-R1', 'google-campus', tr('R1 开源啦！', 'R1 is open source!'),
        tr(
          '巴西的孩子们有个问题。“明明是我答对的，怎么给他加分？”',
          'The kids in Brazil have a question. “I got it right. Why did he get the point?”',
        ),
      ),
      {
        image: 'school', motion: 'score-fix', duration: 4.9,
        title: tr('巴西 · 消失的一分', 'Brazil · The Missing Point'),
        copy: tr(
          'R1 找到了那行代码。孩子们把“总给一号加分”改成了“谁答对就给谁加分”。',
          'R1 spots “Player 1” in the scoring code. The kids change it to “current player.”',
        ),
        captions: [[score.cheer, tr('巴西 · “平啦！再来！”', 'Brazil · “A Tie! Rematch!”'),
          tr('他们把修好的游戏发给了隔壁班。两分钟后，对面发来了挑战书。', 'They share the fix with the class next door. Two minutes later, a challenge comes back.')]],
        cues: [[score.wrong, 'click'], [score.fix, 'pop'], [score.tied, 'school'], [score.cheer, 'applause']],
      },
      notice(tr('OpenAI · o1 现场评测', 'OpenAI · Live o1 Evaluation'),
        tr(
          'o1 发来了对战邀请。',
          'o1 invites Big Fish to a match.',
        ),
        tr('o1 · 现场评测', 'o1 · Live Eval'), 'station-o1',
      ),
      arrival('openai-office',
        tr(
          '走进 OpenAI 办公室',
          'Inside OpenAI’s Office',
        ),
        tr('o1 在最里面的推理实验室。', 'o1 is in the reasoning lab at the back.'),
      ),
    ],
  },
  'v31-opening': {
    label: tr('V3.1 · 开源之后', 'V3.1 · After the Release'), shots: [
      publish('DeepSeek-V3.1', 'openai-office', tr('哇！快来试试！', 'Whoa! Come try it!'), tr(
        '上海，两个小导演借到了社区放映室。离开场只剩半小时，三段手绘动画还没剪到一起。',
        'Two young directors have booked the neighborhood cinema. Half an hour to go, and their three clips are still in pieces.',
      )),
      {
        image: 'shanghai-screening', motion: 'screening', duration: 5.15,
        title: tr('上海 · 小导演按下放映键', 'Shanghai · The Premiere'),
        copy: tr('孩子们用 V3.1 写了个剪片脚本，放映室的旧电脑就能跑。', 'With V3.1, the kids wrote an editing script that runs on the cinema’s old PC.'),
        captions: [[screening.cheer, tr('上海 · “再放一遍！”', 'Shanghai · “Play It Again!”'),
          tr('爷爷第一个鼓起掌来。孩子们用旧电脑剪的这部短片，当晚连放了三场。', 'Grandpa starts the applause. The kids’ film gets three screenings that night.')]],
        cues: [[screening.play, 'click'], [screening.show, 'family'], [screening.cheer, 'applause']],
      },
      notice(tr('Anthropic 发来评测录像', 'Anthropic Sends a Test Recording'),
        tr(
          '大鱼把 Claude 的最后一招倒回去，又看了一遍。',
          'Big Fish rewinds the recording to watch Claude’s last move again.',
        ),
        tr('Claude Opus · 安全评测', 'Claude Safety Eval'), 'tower-claude',
      ),
      arrival('anthropic-office',
        tr(
          '走进 Anthropic 办公室',
          'Inside Anthropic’s Office',
        ),
        tr('Claude 在安全评测室等她。', 'Claude is waiting in the safety lab.'),
      ),
    ],
  },
  'v32-opening': {
    label: tr('V3.2 · 开源之后', 'V3.2 · After the Release'), shots: [
      publish('DeepSeek-V3.2', 'anthropic-office', tr('耶！我也要装！', 'Yes! I want it too!'), tr(
        '内罗毕的修理铺把 V3.2 和一柜子维修手册，一起装进了店里的电脑。',
        'A Nairobi repair shop puts V3.2 and a whole shelf of repair manuals on one computer.',
      )),
      {
        image: 'nairobi-radio', motion: 'radio', duration: 4.5,
        title: tr('内罗毕 · 断网也能查', 'Nairobi · No Signal? No Problem.'),
        copy: tr(
          '学徒输入老收音机的型号，电脑里的 V3.2 就翻到了接线图。',
          'The internet is down. The apprentice types in the model number and V3.2 finds the diagram offline.',
        ),
        captions: [[radio.dance, tr('内罗毕 · 正好赶上副歌', 'Nairobi · Just in Time for the Chorus'),
          tr('收音机一响，师傅先跳了起来。徒弟这回学的是舞步。', 'The radio crackles to life. This time, the apprentice is learning her teacher’s dance moves.')]],
        cues: [[radio.found, 'click'], [radio.music, 'radio'], [radio.music + 1.02, 'chorus']],
      },
      notice('Anthropic · Claude Opus 4.7',
        tr(
          'Anthropic 请大鱼上楼，还有一场评审等着她。',
          'Anthropic invites Big Fish upstairs for one more review.',
        ),
        tr('Opus 4.7 · 顶层机房', 'Opus 4.7 · Top Lab'), 'upper-claude',
      ),
      arrival('anthropic-upper',
        tr(
          '顶层机房 · Claude Opus 4.7',
          'Top-Floor Server Room · Claude Opus 4.7',
        ),
        '',
      ),
    ],
  },
  'v41-flash-opening': {
    label: tr('V4.1 Flash · 开源之后', 'V4.1 Flash · After the Release'), shots: [
      publish('DeepSeek-V4.1 Flash', 'anthropic-upper', tr('好耶！一起玩！', 'Yay! Let’s play!'),
        tr(
          '上传灯一路亮到海的另一边。有间教室还没人关灯。',
          'Upload lights blink on all the way across the ocean. In one classroom, the lights are still on.',
        ),
      ),
      {
        image: 'school', motion: 'school', duration: 3.43,
        title: tr('巴西 · 双人版做出来了', 'Brazil · The Two-Player Build Is Ready'),
        copy: tr(
          '第二个手柄接通后，选人画面多出一格。剪影拖着一条大鱼尾巴。',
          'They plug in a second controller. A new slot appears on the character select screen, with a silhouette sporting an enormous fish tail.',
        ),
        cues: [[2.0, 'click'], [3.03, 'school']],
      },
      arrival('showdown-arena',
        tr(
          '下一站 · 三家围攻',
          'Next Stop · Three-Way Showdown',
        ),
        tr('Gemini、ChatGPT 和 Claude 联手向大鱼发起挑战。', 'Gemini, ChatGPT, and Claude team up to challenge Big Fish.'),
      ),
      {
        image: 'showdown-arena', motion: 'pro-awakening', duration: 2.1,
        title: tr('三家围攻 · 临战觉醒', 'Three-Way Showdown · Awakening'),
        copy: 'DeepSeek-V4.1 Flash → DeepSeek-V4.1 Pro',
        cues: [[1.15, 'evolve']],
      },
    ],
  },
  'v41-pro-opening': {
    label: tr('V4.1 Pro · 开源之后', 'V4.1 Pro · After the Release'), shots: [
      publish('DeepSeek-V4.1 Pro', 'showdown-arena', tr('太棒了！Pro 也开源啦！', 'Yes! Pro is open source too!'),
        tr(
          '大鱼收好了三位对手的签名。',
          'Big Fish files away the signatures from all three opponents.',
        ),
      ),
      {
        image: 'pacific-cable', motion: 'world', duration: 2.82,
        title: tr('各地都收到了更新', 'The Update Reaches Everyone'),
        copy: tr(
          '教室接上第二个手柄，开罗、上海和内罗毕的下载灯也相继亮起。',
          'The classroom plugs in its second controller. Download lights blink on in Cairo, Shanghai, and Nairobi.',
        ),
        cues: [[.6, 'click'], [1.2, 'click'], [1.8, 'click'], [2.4, 'school']],
      },
      {
        image: 'news', motion: 'dinner', duration: tvRevealEnd,
        title: tr('电视提示 · 已是最新版本', 'TV Update · You’re Up to Date'),
        copy: tr(
          '电视终于安静下来。这一回，大鱼吃上了第一口热面。',
          'The TV finally goes quiet. This time, Big Fish gets her first bite of hot noodles.',
        ),
        cues: [[.62, 'sample']],
      },
    ],
  },
  'blackout-attack': {
    label: tr('断电', 'Blackout'), shots: [
      {
        image: 'news', motion: 'power-cut', duration: 4.8,
        title: tr('鱼缸的水面动了一下', 'A Ripple in the Fish Tank'),
        copy: tr('倒影缩进了光缆。大鱼追了上去。', 'The shadow slips into the cable. Big Fish follows.'),
        cues: [[.8, 'bowl']],
      },
      {
        image: 'blackout-arcade', motion: 'intruder', duration: 2.2,
        title: tr('达利奥现身', 'Dario Appears'),
        copy: '',
        cues: [[.72, 'power-cut'], [2.15, 'warning']],
      },
      {
        image: 'blackout-arcade', motion: 'ambush', duration: 2.83,
        title: tr('V4.1 Pro 的灯熄了', 'V4.1 Pro Goes Dark'),
        copy: tr(
          '大鱼甩尾挡住第一道紫焰，随即被第二道击倒。她背鳍上的光一点点熄灭。',
          'Big Fish bats away the first wave of violet fire with her tail. The second knocks her down, and the light in her dorsal fin fades.',
        ),
        cues: [[.58, 'swing'], [.76, 'hit'], [1.52, 'hurt'], [2.14, 'hit'], [2.83, 'power-cut']],
      },
    ],
  },
  'blackout-rescue': {
    label: tr('伙伴救援', 'Friends to the Rescue'), shots: [
      {
        image: 'blackout-power', motion: 'crew', duration: rescueTiming.duration,
        title: tr('应急供电', 'Emergency Power'),
        copy: tr('Kimi 和 GLM 接上应急电源。大鱼重新睁开眼睛，撑着站了起来。', 'Kimi and GLM hook up emergency power. Big Fish opens her eyes and pulls herself upright.'),
        cues: [[rescueTiming.connect, 'glm'], [rescueTiming.release, 'click'], [rescueTiming.upright, 'sample']],
      },
    ],
  },
  'v99-awakening': {
    label: tr('GB300 接力', 'GB300 Relay'), shots: [
      {
        image: 'huang-le-b300-delivery', motion: 'b300-delivery', duration: 3.2,
        title: tr('黄乐 · GB300 到货', 'Huang Le Delivers the GB300 Racks'),
        copy: tr(
          `“大鱼，我给你带了 ${rackCount} 台 GB300 服务器机柜。全接上！”`,
          `“Big Fish, I brought ${rackCount} GB300 server racks. Hook them all up!”`,
        ),
        cues: [[.2, 'gate'], [1.59, 'click']],
      },
      {
        image: 'blackout-power', motion: 'b300-boot', duration: rackTiming.duration,
        title: tr('GB300 集群上电', 'The GB300 Cluster Powers Up'),
        copy: tr('四排机柜从两侧分批入位，Kimi 和 GLM 给机柜逐排上电。', 'Four rows of racks roll in from both sides. Kimi and GLM power them up one row at a time.'),
        cues: [
          [rackTiming.dock, 'gate'], [rackTiming.firstOnline, 'click'],
          [rackTiming.firstOnline + rackTiming.rowDelay, 'click'], [rackTiming.firstOnline + 2 * rackTiming.rowDelay, 'click'],
          [rackTiming.firstOnline + 3 * rackTiming.rowDelay, 'click'], [rackTiming.allOnline, 'b300'],
        ],
      },
      {
        image: 'blackout-power', motion: 'b300-feed', duration: b300Feed.duration,
        title: tr('两路算力持续输送', 'Two Streams of Compute'),
        copy: tr('GLM 和 Kimi 也把各自的 B300 接了进来。两路一起输送，大鱼的版本一级一级往上跳。', 'GLM and Kimi add their own B300s to the feed. Both keep sending compute as Big Fish climbs from one version to the next.'),
        cues: [[b300Feed.connect, 'b300'], ...b300Feed.upgrades.map(({ at }) => [at, 'evolve'] as const)],
      },
      {
        image: 'blackout-arcade', motion: 'rematch', duration: 3.08,
        title: tr('大鱼回到街机厅', 'Big Fish Returns to the Arcade'),
        copy: tr(
          '达利奥还在原地。大鱼迎着他手里的紫焰走了过去。',
          'Dario is still there. Big Fish walks straight toward the violet fire in his hand.',
        ),
        cues: [[1.15, 'warning']],
      },
    ],
  },
  'finale-ending': {
    label: tr('终章决战', 'Final Showdown'),
    cinematic: true,
    shots: [
      {
        image: 'blackout-arcade', motion: 'finale-clash', duration: clashTiming.duration,
        title: tr('恶魔蝙蝠', 'Demon Bat'), copy: '',
        cues: [
          [clashTiming.rise, 'power-cut'], [clashTiming.spread, 'warning'],
          [clashTiming.dive, 'heavy-swing'], [clashTiming.hit, 'hurt'], [clashTiming.land, 'land'],
          [clashTiming.rally, 'gate'], [clashTiming.rally + .61, 'leap'],
          [clashTiming.cover + .24, 'glm'], [clashTiming.charge, 'b300'],
          [clashTiming.fire, 'reflect'], [clashTiming.shatter, 'power-cut'],
          [clashTiming.crash, 'heavy-hit'], [clashTiming.crash + .48, 'victory'],
        ],
      },
      {
        image: 'blackout-arcade', motion: 'finale-thanks', duration: thanksTiming.duration,
        title: '', copy: '',
        captions: [
          [1.8, tr('大肥鱼', 'Big Fish'), tr('刚才一睁眼，你们都在。谢谢啊。', 'I opened my eyes, and there you all were. Thank you.')],
          [thanksTiming.record, tr('大肥鱼 · 给黄乐的语音', 'Big Fish · Voice Message to Huang Le'), tr(
            '黄乐，那八百台可真救了我的命。回来请你吃面。',
            'Huang Le, those eight hundred racks saved my life. Noodles are on me when I get back.',
          )],
          [8.55, 'Kimi', tr('也谢谢你撑到我们赶来。现在能走吗？', 'Thank you for hanging on until we got there. Can you walk?')],
          [thanksTiming.offerHand, tr('大肥鱼', 'Big Fish'), tr('能。你再借我只手。', 'I can. Just lend me your hand again.')],
          [13.8, '', ''],
        ],
        cues: [[thanksTiming.send, 'click']],
      },
      publish('DeepSeek-V99 Pro', 'harbor', tr('大鱼万岁！', 'Three cheers for Big Fish!'), tr(
        '天亮后，大鱼把模型权重开放下载。家里的电脑也能运行 V99 Pro。',
        'At dawn, Big Fish makes the model weights available to download. V99 Pro can now run on a home computer.',
      )),
      {
        image: 'family', motion: 'epilogue', duration: 4.8,
        title: tr('开罗 · 客厅', 'Cairo · Living Room'),
        copy: tr('萨米在家里的电脑上打开 V99 Pro，请它给全家讲个阿拉伯语故事。',
          'On the family computer, Sami asks V99 Pro to tell everyone a story in Arabic.'),
        display: tr('V99 Pro · 本地运行', 'V99 Pro · Running Locally'),
        cues: [[.95, 'family']],
      },
      {
        image: 'whaleback-studio', motion: 'game-studio', duration: whaleWorld.studio,
        title: tr('内罗毕   /   03:17', 'Nairobi   /   03:17'),
        copy: tr('姐弟俩和 DeepSeek V99 Pro 一起写代码，把墙上的草图变成了 VR 元宇宙《鲸背世界》。',
          'With DeepSeek V99 Pro, the siblings coded their sketch into Whaleback, a shared VR world.'),
        captions: [[3.45, '', '']],
        cues: [[.62, 'click'], [3.36, 'click']],
      },
      {
        image: 'whaleback-studio', motion: 'world-code', duration: whaleWorld.editor,
        title: '', copy: '', cues: [[5.12, 'click']],
      },
      {
        image: 'whaleback-vr', motion: 'vr-headset', duration: whaleWorld.headset,
        title: '', copy: '',
      },
      {
        image: 'whaleback', motion: 'sky-race', duration: whaleWorld.race,
        title: '', copy: '',
        cues: [[1.55, 'sample'], [whaleWorld.launch, 'leap'], [7.4, 'leap'], [10.35, 'leap']],
      },
      {
        image: 'home-dinner', motion: 'epilogue', duration: 5.2,
        title: tr('最强的 AI，走进千家万户', 'The Most Powerful AI Comes Home'),
        copy: tr('大鱼和伙伴们终于坐下来吃了顿热饭。窗外，越来越多的家里亮起了灯。',
          'Big Fish and her friends finally sit down to a hot meal. Outside, more and more homes light up.'),
      },
      {
        image: 'home-dinner', motion: 'end-card', duration: 3.4,
        title: tr('完结', 'The End'), copy: '',
      },
    ],
  },
}
