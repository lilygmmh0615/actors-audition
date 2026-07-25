export const IDENTITY_CARDS = [
  { id: 'alpha-ceo', name: '霸总', nameEn: 'Male CEO', genres: ['爱情', '职场'], gender: '男', role: '主角' },
  { id: 'sweetheart', name: '傻白甜', nameEn: 'The Sweetheart', genres: ['爱情', '古装'], gender: '女', role: '主角' },
  { id: 'brooding-artist', name: '文青男大', nameEn: 'The Brooding Artist', genres: ['爱情', '校园'], gender: '男', role: '主角' },
  { id: 'boss-lady', name: '女强人', nameEn: 'The Boss Lady', genres: ['职场', '家庭'], gender: '女', role: '主角' },
  { id: 'mean-girl', name: '绿茶', nameEn: 'The Mean Girl', genres: ['古装', '校园'], gender: '女', role: '配角' },
  { id: 'gossip', name: '吃瓜群众', nameEn: 'The Gossip', genres: ['职场', '悬疑'], gender: '男', role: '配角' },
  { id: 'veteran', name: '老戏骨', nameEn: 'The Veteran Performer', genres: ['悬疑', '年代'], gender: '无', role: '主角' },
  { id: 'comedian', name: '搞笑担当', nameEn: 'The Comedian', genres: ['家庭', '喜剧'], gender: '无', role: '配角' },
  { id: 'anti-social', name: '社恐', nameEn: 'The Anti-Social', genres: ['校园', '恐怖'], gender: '无', role: '配角' },
  { id: 'stunt-double', name: '武打替身', nameEn: 'The Stunt Double', genres: ['古装', '动作'], gender: '无', role: '配角' },
]

export const MISSION_CARDS = [
  { id: 'role-reversal', name: '升/降咖挑战', nameEn: 'Role Reversal', type: 'hidden', count: 6, effect: 'rolePosition',
    effectZh: '本轮角色位置维度无论是否匹配均得 +2', effectEn: 'Score +2 for Role Position this round regardless of match' },
  { id: 'gender-swap', name: '反串挑战', nameEn: 'Gender Swap', type: 'hidden', count: 6, effect: 'genderSwap',
    effectZh: '反串时性别维度 +2；无性别身份时性别得分 +1→+2', effectEn: 'Cross-gender performance: +2 for Gender. Genderless identity: Gender score becomes +2' },
  { id: 'solo-star', name: '独角兽', nameEn: 'Solo Star', type: 'hidden', count: 1, effect: 'soloStar',
    effectZh: '情节卡为独角戏且自己获得角色时触发', effectEn: 'Triggers when the scene is a Solo and you win the role' },
  { id: 'retro', name: '时代情缘', nameEn: 'Retro Enthusiast', type: 'hidden', count: 1, effect: 'genreBonus', genre: '年代',
    effectZh: '参演年代剧时打出，剧型维度得 +2；若身份牌已匹配年代剧，则升至 +3', effectEn: 'Play in a Historical drama. +2 for Genre; +3 if your identity already matches this genre' },
  { id: 'comedy-king', name: '喜剧之王', nameEn: 'Comedy King', type: 'hidden', count: 1, effect: 'genreBonus', genre: '喜剧',
    effectZh: '参演喜剧时打出，剧型维度得 +2；若身份牌已匹配喜剧，则升至 +3', effectEn: 'Play in a Comedy. +2 for Genre; +3 if your identity already matches this genre' },
  { id: 'action-hero', name: '动如脱兔', nameEn: 'Action Hero', type: 'hidden', count: 1, effect: 'genreBonus', genre: '动作',
    effectZh: '参演动作剧时打出，剧型维度得 +2；若身份牌已匹配动作剧，则升至 +3', effectEn: 'Play in an Action drama. +2 for Genre; +3 if your identity already matches this genre' },
  { id: 'fright-night', name: '惊魂夜', nameEn: 'Fright Night', type: 'hidden', count: 1, effect: 'genreBonus', genre: '恐怖',
    effectZh: '参演恐怖片时打出，剧型维度得 +2；若身份牌已匹配恐怖片，则升至 +3', effectEn: 'Play in a Horror. +2 for Genre; +3 if your identity already matches this genre' },
  { id: 'scifi-buff', name: '星辰大海', nameEn: 'Sci-Fi Buff', type: 'hidden', count: 1, effect: 'genreBonus', genre: '科幻',
    effectZh: '参演科幻剧时打出，剧型维度得 +2', effectEn: 'Play in a Sci-Fi drama. +2 for Genre' },
  { id: 'documentary-buff', name: '幕后真相', nameEn: 'Documentary Buff', type: 'hidden', count: 1, effect: 'genreBonus', genre: '纪录片',
    effectZh: '参演纪录片时打出，剧型维度得 +2', effectEn: 'Play in a Documentary. +2 for Genre' },
  { id: 'role-hoarder', name: '戏霸', nameEn: 'Role Hoarder', type: 'hidden', count: 1, effect: 'roleHoarder',
    effectZh: '非独角戏轮次同时获得两个或以上角色时打出', effectEn: 'Play when you win 2+ roles in a non-Solo scene' },
  { id: 'rewrite', name: '改剧本', nameEn: 'Rewrite the Script', type: 'open', count: 2, effect: 'rewrite',
    effectZh: '情节卡翻开后打出（公开），要求重新翻一张替换，多人可连续打出', effectEn: 'Play after scene is revealed. Request a replacement scene card. Multiple players may chain this' },
  { id: 'director', name: '导演', nameEn: 'The Director', type: 'open', count: 1, effect: 'director',
    effectZh: '投票前打出（公开）：直接宣布本轮剧型，跳过投票。或不打出留到结算 +2', effectEn: 'Before voting: declare the genre directly, skipping the vote. Or hold until final scoring for +2' },
  { id: 'genre-enthusiast', name: '电影学家', nameEn: 'Genre Enthusiast', type: 'held', count: 1, effect: 'genreEnthusiast',
    effectZh: '结算时统计本局参演过的剧型种数，每种 +0.5，无上限', effectEn: 'Final scoring: count distinct genres performed. +0.5 per genre, no limit' },
  { id: 'villain-expert', name: '反派专业户', nameEn: 'Villain Expert', type: 'held', count: 1, effect: 'villainExpert',
    effectZh: '每个反派角色 +1，可叠加', effectEn: '+1 for each Evil role performed, stacks' },
  { id: 'hero-expert', name: '正派专业户', nameEn: 'Hero Expert', type: 'held', count: 1, effect: 'heroExpert',
    effectZh: '每个正派角色 +1，可叠加', effectEn: '+1 for each Good role performed, stacks' },
  { id: 'on-screen-couple', name: '炒CP', nameEn: 'On-Screen Couple', type: 'held', count: 1, effect: 'onScreenCouple',
    effectZh: '每个情侣角色（❤ 标注）+1，可叠加', effectEn: '+1 for each ❤ couple role performed, stacks' },
  { id: 'spotlight', name: '保持热度', nameEn: 'Stay in the Spotlight', type: 'held', count: 1, effect: 'spotlight',
    effectZh: '最长连续参演轮数 − 1（中途落空归零重计）', effectEn: 'Longest consecutive round streak where you won a role, minus 1. Resets if you miss a round' },
  { id: 'eagle-eye', name: '火眼金睛', nameEn: 'Eagle Eye', type: 'held', count: 1, effect: 'eagleEye',
    effectZh: '结算时每猜中一人身份牌额外 +1（叠加变 +3），无上限', effectEn: 'Final scoring: +1 extra per correct identity guess (stacks to +3 total), no limit' },
]

export const GENRES = ['爱情', '古装', '校园', '职场', '家庭', '悬疑', '年代', '喜剧', '动作', '恐怖', '科幻', '纪录片']

export const SCENE_TYPE_NAMES = { '双人戏': 'Duo', '独角戏': 'Solo', '群像戏': 'Ensemble' }
export const POSITION_NAMES = { '主角': 'Lead', '配角': 'Supporting' }
export const GENDER_NAMES = { '男': 'Male', '女': 'Female', '无': 'No gender' }
export const ALIGNMENT_LABELS = { '正': 'Good', '邪': 'Villain', '灰': 'Neutral' }

export const GENRE_NAMES = {
  '爱情': 'Romance',
  '古装': 'Period Piece',
  '校园': 'School Drama',
  '职场': 'Workplace',
  '家庭': 'Family',
  '悬疑': 'Mystery',
  '年代': 'Historical',
  '喜剧': 'Comedy',
  '动作': 'Action',
  '恐怖': 'Horror',
  '科幻': 'Sci-Fi',
  '纪录片': 'Documentary',
}

export const SCENE_CARDS = [
  {
    id: 'scene-01', title: '宫廷妃嫔重返皇宫', titleEn: 'Return to the Palace', type: '双人戏',
    roles: [
      { key: 'A', position: '主角', gender: '男', alignment: '灰', cp: true },
      { key: 'B', position: '主角', gender: '女', alignment: '灰', cp: true },
    ]
  },
  {
    id: 'scene-02', title: '两个卧底天台相认', titleEn: 'Two Spies on a Rooftop', type: '双人戏',
    roles: [
      { key: 'A', position: '主角', gender: '男', alignment: '正', cp: false },
      { key: 'B', position: '主角', gender: '男', alignment: '邪', cp: false },
    ]
  },
  {
    id: 'scene-03', title: '相亲对象是死对头', titleEn: 'My Blind Date Is My Enemy', type: '双人戏',
    roles: [
      { key: 'A', position: '主角', gender: '男', alignment: '正', cp: true },
      { key: 'B', position: '主角', gender: '女', alignment: '正', cp: true },
    ]
  },
  {
    id: 'scene-04', title: '深夜密室亲如姐妹', titleEn: 'Sisters Until the End', type: '双人戏',
    roles: [
      { key: 'A', position: '主角', gender: '女', alignment: '灰', cp: false },
      { key: 'B', position: '配角', gender: '女', alignment: '邪', cp: false },
    ]
  },
  {
    id: 'scene-05', title: '婚礼洗手间狭路相逢', titleEn: 'Face to Face at the Wedding', type: '双人戏',
    roles: [
      { key: 'A', position: '主角', gender: '女', alignment: '正', cp: false },
      { key: 'B', position: '主角', gender: '女', alignment: '邪', cp: false },
    ]
  },
  {
    id: 'scene-06', title: '流放王子对决篡位者', titleEn: 'The Prince Returns for the Throne', type: '双人戏',
    roles: [
      { key: 'A', position: '主角', gender: '男', alignment: '正', cp: false },
      { key: 'B', position: '主角', gender: '女', alignment: '邪', cp: false },
    ]
  },
  {
    id: 'scene-07', title: '创业公司裂缝公开', titleEn: 'The Night Before the Launch', type: '双人戏',
    roles: [
      { key: 'A', position: '主角', gender: '男', alignment: '灰', cp: true },
      { key: 'B', position: '主角', gender: '女', alignment: '灰', cp: true },
    ]
  },
  {
    id: 'scene-08', title: '新员工发现上司丑闻', titleEn: 'The Boss Has a Secret', type: '双人戏',
    roles: [
      { key: 'A', position: '主角', gender: '女', alignment: '正', cp: false },
      { key: 'B', position: '配角', gender: '男', alignment: '邪', cp: false },
    ]
  },
  {
    id: 'scene-09', title: '前任便利店偶遇', titleEn: 'Running Into My Ex', type: '双人戏',
    roles: [
      { key: 'A', position: '主角', gender: '男', alignment: '灰', cp: true },
      { key: 'B', position: '主角', gender: '女', alignment: '灰', cp: true },
    ]
  },
  {
    id: 'scene-10', title: '继承人遇见意外之人', titleEn: 'The Face at the Head of the Table', type: '双人戏',
    roles: [
      { key: 'A', position: '主角', gender: '男', alignment: '灰', cp: true },
      { key: 'B', position: '配角', gender: '女', alignment: '邪', cp: true },
    ]
  },
  {
    id: 'scene-11', title: '少年与宿敌决战', titleEn: 'Only One Walks Out of the Ruins', type: '双人戏',
    roles: [
      { key: 'A', position: '主角', gender: '男', alignment: '正', cp: false },
      { key: 'B', position: '主角', gender: '男', alignment: '邪', cp: false },
    ]
  },
  {
    id: 'scene-12', title: '七步成诗兄弟相煎', titleEn: 'Write a Poem or Die', type: '双人戏',
    roles: [
      { key: 'A', position: '主角', gender: '男', alignment: '灰', cp: false },
      { key: 'B', position: '配角', gender: '男', alignment: '灰', cp: false },
    ]
  },
  {
    id: 'scene-13', title: '等待老朋友', titleEn: 'Waiting at the Old Café', type: '双人戏',
    roles: [
      { key: 'A', position: '主角', gender: '女', alignment: '灰', cp: false },
      { key: 'B', position: '配角', gender: '女', alignment: '灰', cp: false },
    ]
  },
  {
    id: 'scene-14', title: '女明星颁奖台', titleEn: 'The Smile That Disappeared', type: '双人戏',
    roles: [
      { key: 'A', position: '主角', gender: '女', alignment: '灰', cp: false },
      { key: 'B', position: '配角', gender: '女', alignment: '灰', cp: false },
    ]
  },
  {
    id: 'scene-15', title: '登机口广播', titleEn: 'The Last Boarding Call', type: '独角戏',
    roles: [{ key: 'A', position: '主角', gender: '女', alignment: '灰', cp: false }]
  },
  {
    id: 'scene-16', title: '刚被开除的人', titleEn: 'Getting Fired', type: '独角戏',
    roles: [{ key: 'A', position: '主角', gender: '男', alignment: '灰', cp: false }]
  },
  {
    id: 'scene-17', title: '直播间崩溃', titleEn: 'She Started Telling the Truth', type: '独角戏',
    roles: [{ key: 'A', position: '主角', gender: '女', alignment: '灰', cp: false }]
  },
  {
    id: 'scene-18', title: '老警探深夜审讯', titleEn: 'Thirty Years and Still No Answer', type: '独角戏',
    roles: [{ key: 'A', position: '主角', gender: '男', alignment: '灰', cp: false }]
  },
  {
    id: 'scene-19', title: '女儿替父从军', titleEn: 'She Cut Her Hair That Night', type: '独角戏',
    roles: [{ key: 'A', position: '主角', gender: '女', alignment: '正', cp: false }]
  },
  {
    id: 'scene-20', title: '男人养老院门口', titleEn: 'The Papers in His Hand', type: '独角戏',
    roles: [{ key: 'A', position: '主角', gender: '男', alignment: '灰', cp: false }]
  },
  {
    id: 'scene-21', title: '年夜饭家庭秘密', titleEn: 'Nobody Was Ready for This', type: '群像戏',
    roles: [
      { key: 'A', position: '主角', gender: '男', alignment: '灰', cp: false },
      { key: 'B', position: '配角', gender: '男', alignment: '灰', cp: false },
      { key: 'C', position: '配角', gender: '女', alignment: '灰', cp: false },
      { key: 'D', position: '配角', gender: '男', alignment: '正', cp: false },
    ]
  },
  {
    id: 'scene-22', title: '侦探逐一审问', titleEn: 'Everyone Has an Alibi', type: '群像戏',
    roles: [
      { key: 'A', position: '主角', gender: '女', alignment: '正', cp: false },
      { key: 'B', position: '配角', gender: '男', alignment: '邪', cp: false },
      { key: 'C', position: '配角', gender: '女', alignment: '灰', cp: false },
      { key: 'D', position: '配角', gender: '男', alignment: '灰', cp: false },
    ]
  },
  {
    id: 'scene-23', title: '黑帮老大传位', titleEn: 'The Most Unexpected Person at the Table', type: '群像戏',
    roles: [
      { key: 'A', position: '主角', gender: '男', alignment: '灰', cp: false },
      { key: 'B', position: '配角', gender: '女', alignment: '邪', cp: false },
      { key: 'C', position: '配角', gender: '男', alignment: '邪', cp: false },
      { key: 'D', position: '配角', gender: '女', alignment: '邪', cp: false },
    ]
  },
  {
    id: 'scene-24', title: '综艺真心话', titleEn: "Today's Game Is Truth or Dare", type: '群像戏',
    roles: [
      { key: 'A', position: '主角', gender: '女', alignment: '灰', cp: true },
      { key: 'B', position: '配角', gender: '男', alignment: '邪', cp: true },
      { key: 'C', position: '配角', gender: '女', alignment: '邪', cp: false },
      { key: 'D', position: '配角', gender: '男', alignment: '灰', cp: false },
    ]
  },
  {
    id: 'scene-25', title: '遗产公证现场', titleEn: 'The Lawyer Reads the Will', type: '群像戏',
    roles: [
      { key: 'A', position: '主角', gender: '男', alignment: '灰', cp: true },
      { key: 'B', position: '配角', gender: '女', alignment: '正', cp: true },
      { key: 'C', position: '配角', gender: '女', alignment: '灰', cp: false },
      { key: 'D', position: '配角', gender: '男', alignment: '正', cp: false },
    ]
  },
  {
    id: 'scene-26', title: '选秀决赛夜', titleEn: 'And the Winner Is...', type: '群像戏',
    roles: [
      { key: 'A', position: '主角', gender: '女', alignment: '灰', cp: false },
      { key: 'B', position: '配角', gender: '女', alignment: '正', cp: true },
      { key: 'C', position: '配角', gender: '男', alignment: '邪', cp: true },
      { key: 'D', position: '配角', gender: '男', alignment: '灰', cp: false },
    ]
  },
  {
    id: 'scene-27', title: '毕业典礼消息', titleEn: 'Graduation Day', type: '群像戏',
    roles: [
      { key: 'A', position: '主角', gender: '男', alignment: '灰', cp: true },
      { key: 'B', position: '配角', gender: '女', alignment: '灰', cp: true },
      { key: 'C', position: '配角', gender: '男', alignment: '灰', cp: false },
      { key: 'D', position: '配角', gender: '女', alignment: '正', cp: false },
    ]
  },
  {
    id: 'scene-28', title: '寺庙方丈只帮一人', titleEn: 'The Abbot Can Only Help One', type: '群像戏',
    roles: [
      { key: 'A', position: '主角', gender: '男', alignment: '正', cp: false },
      { key: 'B', position: '配角', gender: '女', alignment: '灰', cp: false },
      { key: 'C', position: '配角', gender: '男', alignment: '灰', cp: false },
      { key: 'D', position: '配角', gender: '女', alignment: '邪', cp: false },
    ]
  },
  {
    id: 'scene-29', title: '综艺摄影棚意外', titleEn: 'Trapped on Set', type: '群像戏',
    roles: [
      { key: 'A', position: '主角', gender: '女', alignment: '灰', cp: false },
      { key: 'B', position: '配角', gender: '男', alignment: '邪', cp: false },
      { key: 'C', position: '配角', gender: '女', alignment: '灰', cp: false },
      { key: 'D', position: '配角', gender: '男', alignment: '灰', cp: false },
    ]
  },
  {
    id: 'scene-30', title: '古战场最后一役', titleEn: 'Some Want to Fight, Some Want to Surrender', type: '群像戏',
    roles: [
      { key: 'A', position: '主角', gender: '男', alignment: '正', cp: false },
      { key: 'B', position: '配角', gender: '女', alignment: '灰', cp: false },
      { key: 'C', position: '配角', gender: '男', alignment: '灰', cp: false },
      { key: 'D', position: '配角', gender: '女', alignment: '邪', cp: false },
    ]
  },
  {
    id: 'scene-31', title: '女将军守城门', titleEn: 'Hold the Gate Until the End', type: '群像戏',
    roles: [
      { key: 'A', position: '主角', gender: '女', alignment: '正', cp: false },
      { key: 'B', position: '配角', gender: '男', alignment: '正', cp: false },
      { key: 'C', position: '配角', gender: '男', alignment: '灰', cp: false },
      { key: 'D', position: '配角', gender: '女', alignment: '灰', cp: false },
    ]
  },
  {
    id: 'scene-32', title: '滴血认亲', titleEn: 'The Bloodline Test', type: '群像戏',
    roles: [
      { key: 'A', position: '主角', gender: '女', alignment: '灰', cp: false },
      { key: 'B', position: '配角', gender: '男', alignment: '邪', cp: false },
      { key: 'C', position: '配角', gender: '女', alignment: '灰', cp: false },
      { key: 'D', position: '配角', gender: '男', alignment: '灰', cp: false },
    ]
  },
]

// 展开任务牌（按count生成多张）
export const ALL_MISSION_CARDS = MISSION_CARDS.flatMap(card =>
  Array.from({ length: card.count }, (_, i) => ({
    ...card,
    instanceId: `${card.id}-${i}`
  }))
)