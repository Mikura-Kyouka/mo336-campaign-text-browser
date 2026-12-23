// Internal trigger names and CSF keys identify groups. Write public headings
// from the displayed dialogue or objective text.
const byKey = pattern => line => pattern.test(line.key);
const byTrigger = pattern => line => pattern.test(line.trigger.trim());

function ep23KeyOrder(line) {
  return line.key.split(':').at(-1);
}

const reality = [
  [0, '拉恩的指引', byKey(/^MISSION:EREALITYP0:0[1-8]$/)],
  [20, '寻找尤里的礼物', byKey(/^MISSION:EREALITYP0:/)],
  [30, '天秤的心声', byTrigger(/^1-0\b/)],
  [31, '追踪复制人', byTrigger(/^1-(?!2\b|Panic\b)/i)],
  [32, '突袭要塞', byTrigger(/^1-2\b(?!\s+Outro)/i)],
  [33, '复制人事件余波', byTrigger(/^1-2\s+Outro/i)],
  [34, '盟军士兵的反应与补给', line => /^(?:1-Panic|\[Crate\])/i.test(line.trigger) && /^MISSION:EREALITYP1:/.test(line.key)],
  [40, '超时空背包的来历', byTrigger(/^2-0\b/)],
  [41, '一路向南', line => /^MISSION:EREALITYP2:/.test(line.key) && !/^2-(?:2\b|3\b|\s*Objective B)/i.test(line.trigger)],
  [42, '摧毁通讯塔', byTrigger(/^2-(?:2\b|\s*Objective B)/i)],
  [43, '拦截盟军指挥官', byTrigger(/^2-3\b(?!\s+Outro)/i)],
  [44, '转入隧道', byTrigger(/^2-3\s+Outro/i)],
  [50, '隧道入口的对峙', byTrigger(/^3-0\b/)],
  [53, '决战落幕', byTrigger(/^3-1\s+(?:Obj(?:ective 3)? Complete)/i)],
  [52, '与友川纪夫交战', byKey(/^MISSION:EREALITYP3:(?!34$)/)],
  [80, '返回巨塔', byKey(/^MISSION:EREALITYP4:/)],
  [195, '天秤强化与补给结果', byKey(/^MISSION:EREALITY(?:T:|P3:34$)/)],
  [196, '梦魇特种兵 · 挑战开场', byKey(/^MISSION:EREALITYEX:(?:0[1-9]|10)$/)],
  [198, '梦魇特种兵 · 挑战结语', byKey(/^MISSION:EREALITYEX:3[1-4]$/)],
  [197, '梦魇特种兵 · 攻击轮次', byKey(/^MISSION:EREALITYEX:/)],
].map(([rank, name, match]) => ({ rank, name, match, order: ep23KeyOrder }));

const namedStages = {
  EREALITY: reality,
  EMIGDAL: [
    [20, '巨塔外围', byTrigger(/^\[Ob1\b/i)],
    [30, '天秤进入心灵终结仪', byTrigger(/^\[(?:Ob2\b|Objective\].*\bOb2\b)/i)],
    [40, '保卫心灵终结仪', byTrigger(/^\[(?:Ob3\b|Objective\].*\bOb3\b)/i)],
    [50, '悖论引擎来袭', byTrigger(/^\[(?:Ob4\b|Objective\].*\bOb4\b)/i)],
    [60, '反攻部署与天气控制机', byTrigger(/^\[(?:Ob5-Intro\b|Objective\].*\bOb5\b(?!-2))/i)],
    [61, '天秤支援与盟军反击', byTrigger(/^\[Ob5-Event\]\s*Event\s+(?:04|06|07|00-(?:06|07|10))/i)],
    [62, '渗透建造场', byTrigger(/^\[(?:Ob5-(?:Infiltration|US)\b|Objective\].*\bOb5-2\b)/i)],
    [63, '天气控制机攻防与战后转移', byTrigger(/^\[Ob5-(?:Event|PC|Outro)\b/i)],
    [70, '悖论引擎内部', byTrigger(/^\[(?:Ob6(?:-Intro)?\]|Objective\].*\bOb6\b)/i)],
    [71, '破解控制面板与传送导管', byTrigger(/^\[(?:Ob6-[123]|Cube|Sym)\]/i)],
    [80, '摧毁悖论引擎', byTrigger(/^\[(?:Ob7\b|Objective\].*\bOb7\b)/i)],
  ],
  AHAMARTIA: [
    [20, '摧毁最后的心灵能量源', byTrigger(/^\[(?:Obj1\b|(?:Objective|Complete)\].*\bOb1\b)/i)],
    [21, '瘫痪恶灵巢', byTrigger(/^\[(?:Objective|Complete)\].*\bOb1b\b/i)],
    [30, '巨塔周边作战', byTrigger(/^\[Obj2\b/i)],
    [40, '夺取高地', byTrigger(/^\[(?:Obj3\b|Objective\].*\bOb3\b)/i)],
    [50, '悖论引擎充能', byTrigger(/^\[(?:Obj4\]|Objective\].*\bOb4\b|Complete\].*\bOb4\b)/i)],
    [51, '高地转移与重整', byTrigger(/^\[Obj4 (?:Highland|END\d|TeamHighland)\]/i)],
    [52, '天气控制机与心灵装置', byTrigger(/^\[Obj4[ -](?:WCD|PsychicBeacon|Dominator)\]/i)],
    [53, '天秤来袭与英雄动态', byTrigger(/^\[Obj4 (?:Libra|Hero)\]/i)],
    [54, '分析情报与呼救信号', byTrigger(/^\[Obj4 Analytic\]/i)],
    [60, '最后进攻', byTrigger(/^\[(?:Obj5(?: Begin)?\]|Obj5 Team\]|Objective\].*\bOb5\b)/i)],
    [61, '终结巨塔', byTrigger(/^\[(?:Obj5-End\]|Objective\].*\bOb6\b)/i)],
    [50, '悖论引擎充能', byTrigger(/^\[Obj4\b/i)],
    [60, '最后进攻', byTrigger(/^\[Obj5\b/i)],
  ],
  AWITHER: [
    [0, '巨塔与总攻简报', byTrigger(/^\[(?:01\.0\..*INTRO|0\.1\.Scenes)/i)],
    [20, '肃清总攻区域', byTrigger(/^\[(?:Ob1\b|01\.1\..*OBJ1)/i)],
    [30, '部署主基地', byTrigger(/^\[(?:01\.9\..*OBJ1->2|Ob2\])/i)],
    [31, '坚守阵地与恶灵巢攻防', byTrigger(/^\[Ob2\b/i)],
    [40, '护送悖论引擎', byTrigger(/^\[(?:Ob3\b|Paradox\])/i)],
    [50, '摧毁心灵能量源', byTrigger(/^\[Ob4\b/i)],
    [51, '恶灵巢网络与雷达干扰', byTrigger(/^\[(?:RadarJammer|Dybbuk)\]/i)],
  ],
  SHAND: [
    [20, '进攻克里姆林宫', byTrigger(/^\[Ob1(?:\b|_)/i)],
    [21, '铁幕装置与防护网', byTrigger(/^\[IRON(?:\]|_)/i)],
    [22, '佩龙旗舰', byTrigger(/^\[PERUN\]/i)],
    [30, '追击尤里', byTrigger(/^\[Ending\]/i)],
    [31, '与沃尔科夫交战', byTrigger(/^\[VOLKOV\]/i)],
    [40, '死神之手升空', byTrigger(/^\[(?:Finale|Death's Hand)\]/i)],
  ],
  SFATAL: [
    [20, '摧毁天剑防御系统', byTrigger(/^\[(?:Ob1|Ob1_R|Reinf_R)\]/i)],
    [21, '库可夫与增援', byTrigger(/^\[Ob1_K\]/i)],
    [22, '沃尔科夫的行动', byTrigger(/^\[Ob1_V\]/i)],
    [30, '导弹攻击与最后行动', byTrigger(/^\[Ob2\]/i)],
  ],
  FREMNANT: [
    [0, '部署防线', byTrigger(/^\[0_Intro\]/i)],
    [20, '防守悖论引擎', byTrigger(/^\[(?:OBJ|Wave|Warning)\]/i)],
    [30, '维修与铁路运输', line => /^\[(?:KAMAZ|Timer)\]/i.test(line.trigger) ||
      /^(?:\[Text\]\s*Train|\[Hint\]\s*Repair)/i.test(line.trigger)],
    [40, '军备整合', byTrigger(/^\[Chat\]/i)],
  ],
  EMOON: [
    [20, '占领首座发射台', byTrigger(/^\[Ob1\]/i)],
    [21, '保护首座发射台', byTrigger(/^\[(?:Ob2|Transition1-2)\]/i)],
    [22, '第一座发射台 · 拆卸进程', byTrigger(/^\[Station1\]/i)],
    [23, '转向其他发射台', byTrigger(/^\[Transition2-3\]/i)],
    [40, '占领并保护其他发射台', byTrigger(/^\[Ob3\b/i)],
    [41, '西北发射台', byTrigger(/^\[Station2\]/i)],
    [42, '西部发射台', byTrigger(/^\[Station3\]/i)],
    [43, '南部发射台', byTrigger(/^\[Station4\]/i)],
  ],
  ADEMON: [
    [0, '行动简报', byTrigger(/^\[0\]/)],
    [20, '护送科学家', byTrigger(/^\[1\]/)],
    [30, '在装配车间回收数据', byTrigger(/^\[BASE-[ABC]\]/i)],
    [40, '转运数据与原型机', byTrigger(/^\[2\]/)],
    [41, '长剑毁灭装甲', byTrigger(/^\[SHIN\]/i)],
    [50, '向撤离点推进', byTrigger(/^\[3\]/)],
  ],
  ESPLIT: [
    [20, '清除中国前哨站', line => /^\[Phase 01\]/i.test(line.trigger) || line.key === 'MISSION:ESPLIT:OBJ01'],
    [30, '进攻中国基地', line => /^\[Phase 02\]/i.test(line.trigger) || line.key === 'MISSION:ESPLIT:OBJ02'],
    [40, '太平洋阵线研究基地', line => /^\[Phase 03\]/i.test(line.trigger) || line.key === 'MISSION:ESPLIT:OBJ03'],
    [50, '摧毁实验武器与装配车间', line => /^\[Phase 04\]/i.test(line.trigger) || line.key === 'MISSION:ESPLIT:OBJ04'],
  ],
  ASTONE: [
    [20, '首批卡玛兹与侦察', byTrigger(/^\[(?:KAMAZ-[A-D]|HBIRD)\]/i)],
    [30, '后续车队与最后一辆卡车', byTrigger(/^\[KAMAZ-[E-J](?:_[A-Z])?\]/i)],
    [31, '车队拦截进度', byTrigger(/^\[Counter-KAMAZ\]/i)],
    [32, '尤里的增援', byTrigger(/^\[YURI(?:_[A-Z]+)?\]/i)],
  ],
  AINSOMNIA: [
    [20, '登陆南极洲', byTrigger(/^\[(?:Ob\]|REINF(?: ALLY)?\])/i)],
    [30, '悖论引擎抵达与接管', byTrigger(/^\[(?:REINF GOLDEN ARMADA|TIMEFREEZE)\]/i)],
    [40, '摧毁恶灵巢', byTrigger(/^\[STATIONLINK\]/i)],
    [41, '厄普西隆反攻', byTrigger(/^\[(?:ENEMY PURPLE ARMADA|ENEMY SPAWN|WARNING)\]/i)],
  ],
  SEARTH: [
    [30, '火箭发射台', byTrigger(/^\[LAUNCHPAD\]/i)],
    [40, '战损与紧急修复', byTrigger(/^\[OTHER\].*(?:Volkov|Chitzkoi)/i)],
    [41, '月面装备与磁力防御', byTrigger(/^\[OTHER\].*(?:Engineer in suit|Gravity Field|Scud|Magnetic Beams|Cosmonauts|Barrels)/i)],
  ],
};

const timeCapsule = [
  [58, '营救云茹'],
  [77, '进入地下设施'],
  [136, '分岔与深层实验区'],
  [148, '肃清实验室'],
  [170, '防守实验室并提取数据'],
  [191, '实验室事件回顾'],
  [211, '与小队会合'],
  [229, '护送云茹撤离'],
  [249, '撤离后的对话'],
  [Infinity, '地下设施的其他事件'],
];

export function stageFor(missionId, line) {
  if (missionId === 'EREALITY') return reality.find(stage => stage.match(line));
  if (missionId === 'FCAPSULE') {
    const ordinal = line.trigger.match(/^(\d+)\.(\d{2})[a-z0-9]*(?=-)/i);
    if (!ordinal) return undefined;
    const number = Number(ordinal[1]) * 100 + Number(ordinal[2]);
    if (number <= 20) return undefined;
    const phase = timeCapsule.findIndex(([end]) => number <= end);
    return { rank: 20 + phase, name: timeCapsule[phase][1], order: () => ordinal[0] };
  }
  const row = namedStages[missionId]?.find(([, , match]) => match(line));
  if (row) return { rank: row[0], name: row[1] };
}
