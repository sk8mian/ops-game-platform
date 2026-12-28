/* 胡闹办公室 · 方案 C 配置
 * 剧情、卖点、任务、示例奖品都集中在这里，改完刷新即可。
 * 奖品与概率均为示例，正式活动需替换为运营确认的奖池，并由后端防刷。
 */
window.OFFICE_CONFIG = {
  product: "芯锐 · 星湖 NOVA-X（示例）",
  badge: "原型演示 · 非正式投放",
  lotteryNote: "演示用，正式活动需后端防刷。所有奖品均为示例，无实际兑奖价值。",
  lotteryCost: 100,
  shareBonus: 80,
  comboWindowMs: 4500,

  sellingPoints: [
    { id: "offline", title: "离线本地也能跑", desc: "断网时，方案、纪要和资料仍可在本机继续处理，不用干等信号。" },
    { id: "portable", title: "轻薄便携", desc: "从咖啡馆到工位再到登机口，一台轻薄本就能随身带走。" },
    { id: "agents", title: "一人带多 AI 分身并行", desc: "文案、数据和演示分身同时开工，一个人也能接住三线急单。" },
    { id: "quiet", title: "静音不烫", desc: "多任务一起跑，桌面依然安静清爽，适合会议室和开放工位。" },
    { id: "battery", title: "长续航", desc: "深夜候机没有空插座，也能把最终交付做完。" }
  ],

  acts: [
    {
      id: "cafe",
      time: "08:30",
      place: "街角咖啡馆",
      mood: "暖晨光",
      cutscene: ["08:30 街角咖啡馆。", "客户方案还差最后一页，Wi-Fi 突然断了。"],
      dialog: [
        { who: "小满", text: "别慌。星湖在本地就能接着改，不用等网络回来。" },
        { who: "店员", text: "前面还有一场会，你这台看着挺轻，赶得上吗？" }
      ],
      tasks: [
        { id: "rewrite", key: "1", title: "断网救场", detail: "离线重写客户方案", agent: "momo", station: "cafeLaptop", points: 120, unlock: "offline" },
        { id: "pack", key: "2", title: "轻装赶场", detail: "收好轻薄本去下一站", agent: "suisui", station: "cafeBag", points: 120, unlock: "portable" }
      ]
    },
    {
      id: "office",
      time: "14:00",
      place: "阳光办公工位",
      mood: "明亮日光",
      cutscene: ["14:00 阳光办公工位。", "纪要、报价、PPT，三份急单同时到。"],
      dialog: [
        { who: "小满", text: "三线一起上。墨墨写纪要，算算核报价，绘绘排 PPT。" },
        { who: "同事", text: "三件事并行，风扇居然一点都不吵？" }
      ],
      tasks: [
        { id: "minutes", key: "1", title: "整理纪要", detail: "文案分身 · 墨墨", agent: "momo", station: "deskA", points: 140, unlock: "agents" },
        { id: "quote", key: "2", title: "核对报价", detail: "数据分身 · 算算", agent: "suisui", station: "deskB", points: 140, unlock: null },
        { id: "ppt", key: "3", title: "排版 PPT", detail: "演示分身 · 绘绘", agent: "huihui", station: "deskC", points: 140, unlock: "quiet" }
      ]
    },
    {
      id: "night",
      time: "21:30",
      place: "深夜候机角",
      mood: "暖夜蓝调",
      cutscene: ["21:30 深夜候机角。", "插座全被占了，最终交付还差一步。"],
      dialog: [
        { who: "小满", text: "不插电也没关系。把预算核完，交付包在本机收好。" },
        { who: "广播", text: "前往下一站的旅客请准备登机。" }
      ],
      tasks: [
        { id: "deliver", key: "1", title: "不插电交付", detail: "核完预算并完成本机交付", agent: "momo", station: "nightDesk", points: 180, unlock: "battery" }
      ]
    }
  ],

  agents: [
    { id: "momo", name: "墨墨", role: "文案分身", hue: 205, color: "#3d8dff" },
    { id: "suisui", name: "算算", role: "数据分身", hue: 28, color: "#ff9a3c" },
    { id: "huihui", name: "绘绘", role: "演示分身", hue: 145, color: "#3ecf8e" }
  ],

  achievements: [
    { id: "start", name: "准时出门", desc: "开始今天的三幕行程" },
    { id: "offline", name: "断网不慌", desc: "完成咖啡馆离线救场" },
    { id: "parallel", name: "三线并行", desc: "在工位同时派出三只分身" },
    { id: "combo", name: "连击高手", desc: "打出 2 连击或以上" },
    { id: "cards", name: "卖点收藏家", desc: "集齐 5 张卖点卡" },
    { id: "night", name: "不插电收工", desc: "完成深夜交付" },
    { id: "share", name: "分享加场", desc: "完成一次演示分享" }
  ],

  prizes: [
    { name: "谢谢参与（示例）", weight: 40 },
    { name: "贴纸套装（示例）", weight: 25 },
    { name: "帆布袋（示例）", weight: 18 },
    { name: "桌面支架（示例）", weight: 12 },
    { name: "星湖周边礼盒（示例）", weight: 5 }
  ],

  ranks: [
    { min: 1100, rank: "S", title: "准点收工大师" },
    { min: 850, rank: "A", title: "三线并行能手" },
    { min: 0, rank: "B", title: "稳稳交付" }
  ]
};
