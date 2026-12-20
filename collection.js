// IDs also name the WebP illustrations. Series order follows the carousel.
const series = [
  { art: 'garden', title: '月光花园', en: 'MOONLIT GARDEN', tint: '#74ebca', ink: '#095952', hue: 0 },
  { art: 'cosmos', title: '星海漫游', en: 'ASTRAL TIDE', tint: '#bbabff', ink: '#473b9a', hue: 53 },
  { art: 'dusk', title: '落日序曲', en: 'SUNSET PRELUDE', tint: '#ffb477', ink: '#a63426', hue: 177 }
]

const cast = [
  { id: 'gpt', name: 'ChatGPT', title: '月下园丁', group: 0, line: '你随口说的那句话，在她掌心长成了一棵树。' },
  { id: 'wenxin', name: '文心一言', title: '墨里春山', group: 0, line: '她的笔尖离开纸面，群山才开始落雨。' },
  { id: 'yuanbao', name: '元宝', title: '极光邮差', group: 0, line: '越过冰川，纸飞机上还留着寄信人的温度。' },
  { id: 'glm', name: 'GLM', title: '云上筑城', group: 0, line: '城里第一座桥，通往你画在云上的门。' },
  { id: 'gemini', name: 'Gemini', title: '双星共舞', group: 1, line: '她把两颗星拨到一起，海面就有了潮汐。' },
  { id: 'deepseek', name: 'DeepSeek', title: '听鲸', group: 1, line: '潜到光消失的地方，她听见了鲸的回答。' },
  { id: 'kimi', name: 'Kimi', title: '长夜读者', group: 1, line: '长卷读到最后一行，整座图书馆飞起了纸鹤。' },
  { id: 'qwen', name: '千问', title: '棱镜之谜', group: 1, line: '她轻轻转动晶体，每一面都映出不同的答案。' },
  { id: 'claude', name: 'Claude', title: '余晖抄本', group: 2, line: '她没舍得写下句号，故事就从书里飞了出来。' },
  { id: 'bao', name: '豆包', title: '灯火游园', group: 2, line: '她把小熊揣进口袋，腾出双手送一颗星上天。' },
  { id: 'grok', name: 'Grok', title: '日蚀追风', group: 2, line: '她在黑洞边上掉了个头，回来时还在笑。' },
  { id: 'minimax', name: 'MiniMax', title: '流金乐章', group: 2, line: '指挥棒落下的那一刻，最后一个音符长出了翅膀。' }
]

// Each pair shares a character and a scene. The special print has its own illustration.
const specials = {
  gpt: ['月蝶来信', '昨晚许的愿，清晨停在了她的指尖。'],
  wenxin: ['扇底春风', '她只扇了一下，纸鹤就飞过了整条春江。'],
  yuanbao: ['雪翼来信', '信封长出了翅膀，她还是想亲手交给你。'],
  glm: ['晴空启航', '第一艘飞船升空时，她把驾驶席留给了你。'],
  gemini: ['双星交汇', '两颗星靠得太近，影子就合成了一枚戒指。'],
  deepseek: ['掌心潮汐', '她用双手捧起一整片海，听小鲸唱完第一支歌。'],
  kimi: ['月下密语', '嘘，书里的月亮刚刚睡着。'],
  qwen: ['虹光透镜', '她把镜片转了半圈，找到了第八种颜色。'],
  claude: ['余烬成诗', '她接住一片余烬，认出了你没说完的那句话。'],
  bao: ['掌中烟火', '她把第一束烟火留给你，第二束留给小熊。'],
  grok: ['逆光引擎', '她按下开关，整条赛道先亮了起来。'],
  minimax: ['星夜独奏', '那个飞走的音符，今夜带着整支乐队回来了。']
}

function edition(card, foil) {
  const [title, line] = foil ? specials[card.id] : [card.title, card.line]
  const number = cast.indexOf(card) + 1 + (foil ? cast.length : 0)
  return { ...card, title, line, foil, serial: String(number).padStart(2, '0'), label: foil ? '特殊卡' : '普通卡' }
}

function drawFive(group) {
  const pool = cast.slice()
  const take = cards => {
    const chosen = cards[Math.floor(Math.random() * cards.length)]
    pool.splice(pool.indexOf(chosen), 1)
    return chosen
  }
  const featured = () => take(pool.filter(c => c.group === group))
  const cards = [featured(), featured(), featured(), take(pool), take(pool)]
  // The edition is independent of both the character and the pack series.
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const swap = cards[i]
    cards[i] = cards[j]
    cards[j] = swap
  }
  const special = Math.floor(Math.random() * cards.length)
  return cards.map((card, i) => ({ card, foil: i === special }))
}
