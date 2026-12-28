export const profile = {
  name: '夏炜',
  englishName: 'XIA WEI',
  roleTitle: '文旅 / 展览展示 / 活动视觉设计师',
  heroHeadlineTop: '城市光影',
  heroHeadlineBottom: '与全案视觉',
  location: '贵州 · 贵阳',
  hometown: '贵州 · 遵义',
  birth: '2000.01',
  phone: '177 4067 2126',
  phoneRaw: '17740672126',
  email: '1944884389@qq.com',
  portrait: '/assets/xia-wei.png',
  availability: '开放全职与项目合作',
}

export const metrics = [
  { value: '4', suffix: '年+', label: '全案视觉经验' },
  { value: '15', suffix: '+', label: '大型项目落地' },
  { value: '13', suffix: '组', label: '精选代表作品' },
  { value: '100', suffix: '%', label: '概念至现场闭环' },
]

export const experiences = [
  {
    period: '2022.03 — 2026.03',
    org: '泛亚楚天文旅科技湖北有限公司',
    role: '视觉设计师',
    points: [
      '负责 2026 江汉关跨年激光 Mapping、武汉长江灯光秀、随州博物馆演艺及《家住长江边》等城市光影与舞台视觉设计。',
      '独立完成「东风车·车谷造」× 黄鹤楼汽车巡展、中国文旅博览会、长江文学周等活动展陈主视觉与全套物料落地。',
      '搭建 AIGC 角色一致性商业管线，兼顾多页文化画册排版、工业信息可视化与移动端小程序 UI 界面设计。',
    ],
  },
]

export const educationAndAwards = [
  {
    period: '2018 — 2022',
    title: '武汉传媒学院 · 视觉传达设计',
    subtitle: '信息可视化方向 · 本科',
  },
  {
    period: '2021 / 2022',
    title: '中国大学生计算机设计大赛',
    subtitle: '中南地区赛二等奖、三等奖',
  },
]

export const skillTools = [
  'Photoshop',
  'Illustrator',
  'InDesign',
  'Stable Diffusion',
  'Midjourney',
  'Premiere Pro',
  'Lightroom',
  'Axure',
]

/**
 * 精选项目列表（综合对比线上旧版 P.01-P.11 与新版高清原稿库双向优中选优）：
 * - 横向滑轨统一采用高对比暗调封面（单项目仅 1 张代表图，零裁切）
 * - 点击进入全屏画报流详情页，支持鼠标滚轮上下滑动丝滑浏览全套高清大图
 */
export const showcaseProjects = [
  {
    id: '01',
    slug: 'jianghan-newyear-mapping',
    title: '江汉关跨年激光秀',
    category: '城市地标光影 · 2026',
    role: '前期光影概念 / 建筑激光 Mapping 脚本效果图',
    summary:
      '以百年江汉关钟楼为核心载体，完成跨年迎新主题视觉、立面矢量激光脚本与跨年夜实景光影落地。',
    cover: '/assets/v2/jianghan-2026-01.jpg',
    gallery: [
      {
        src: '/assets/projects/newyear-cover.jpg',
        title: '2026「星光映万家」跨年迎新官方主题主视觉',
      },
      {
        src: '/assets/v2/jianghan-2026-01.jpg',
        title: '江汉关“2026”流光立面激光 Mapping 主概念图',
      },
      {
        src: '/assets/projects/newyear-02.jpg',
        title: '百年钟楼城市天际线矢量激光脚本与交响现场效果图',
      },
      {
        src: '/assets/v2/jianghan-2026-02.jpg',
        title: '“武汉时光”中心光环与历史建筑群联动分镜',
      },
      {
        src: '/assets/v2/jianghan-2026-03.jpg',
        title: '跨江大桥与钟楼天际激光束联动推演',
      },
      {
        src: '/assets/projects/newyear-03.jpg',
        title: '2026 武汉跨年夜现场实景落地',
      },
    ],
  },
  {
    id: '02',
    slug: 'changjiang-lightshow',
    title: '武汉长江灯光秀',
    category: '城市级灯光秀 · 2024',
    role: '章节画面设计 / 两江四岸 AR 视觉表现',
    summary:
      '依托长江两岸建筑媒体立面与跨江桥梁景观，完成多主题夜景灯光章节画面及城市天际线 AR 视觉呈现。',
    cover: '/assets/projects/lightshow-cover.jpg',
    gallery: [
      {
        src: '/assets/projects/lightshow-cover.jpg',
        title: '两江四岸建筑群与桥梁联动灯光秀鸟瞰',
      },
      {
        src: '/assets/projects/lightshow-01.jpg',
        title: '龟山电视塔与长江大桥光影联动效果图',
      },
      {
        src: '/assets/projects/lightshow-02.jpg',
        title: '两江四岸樱花主题楼宇媒体立面视觉',
      },
      {
        src: '/assets/projects/lightshow-04.jpg',
        title: '山水鹤影主题城市天际线 AR 效果图',
      },
      {
        src: '/assets/projects/lightshow-05.jpg',
        title: '龙年春节两江四岸全景 AR 视觉效果图',
      },
    ],
  },
  {
    id: '03',
    slug: 'yangtze-dance-drama',
    title: '舞剧《家住长江边》全案',
    category: '舞台视觉与剧目手册 · 2025',
    role: '舞美效果图推演 / 剧目主视觉海报 / 演出手册版式设计',
    summary:
      '串联荆楚五大文旅意象，完成前期舞台推演、湖北剧院实景灯光落地、青金流沙宣发海报及全套演出手册闭环。',
    cover: '/assets/projects/home-cover.jpg',
    gallery: [
      {
        src: '/assets/projects/home-cover.jpg',
        title: '《家住长江边》青金流沙与飞鹤书法主题封面',
      },
      {
        src: '/assets/projects/home-01.jpg',
        title: '前期云海仙山舞台全景概念推演',
      },
      {
        src: '/assets/projects/home-02.jpg',
        title: '湖北剧院峡江群像篇章实体置景与灯光实拍',
      },
      {
        src: '/assets/projects/home-03.jpg',
        title: '楚韵飞鹤篇章纱幕全息投影演出实景',
      },
      {
        src: '/assets/projects/home-04.jpg',
        title: '国家舞台艺术精品剧目横版宣发主视觉 KV',
      },
      {
        src: '/assets/projects/home-05.jpg',
        title: '演出季三联竖版艺术宣发海报',
      },
      {
        src: '/assets/v2/home-booklet-board.jpg',
        title: '剧目演出手册 · 封面、荆楚五地导览与核心章节跨页样机总览',
      },
      {
        src: '/assets/v2/home-booklet-chapters-1.jpg',
        title: '剧目演出手册 · 序章至第三章内页版式全览',
      },
    ],
  },
  {
    id: '04',
    slug: 'suizhou-and-luomeixuan-stage',
    title: '随州博物馆 ·《落梅轩》舞美',
    category: '沉浸剧场舞美 · 2025',
    role: '沉浸式舞台全景概念 / 分篇章戏剧光影构图',
    summary:
      '融合曾随青铜编钟礼乐与黄鹤楼诗词山水意境，以穹顶光雾、卷轴垂幕与全息追光构建东方戏剧演艺空间。',
    cover: '/assets/v2/suizhou-01.jpg',
    gallery: [
      {
        src: '/assets/v2/suizhou-01.jpg',
        title: '随州博物馆 · 红雾青铜穹顶与编钟主舞台全景概念',
      },
      {
        src: '/assets/v2/suizhou-02.jpg',
        title: '随州博物馆 ·《星空问天》篇章空间光影推演',
      },
      {
        src: '/assets/v2/suizhou-03.jpg',
        title: '随州博物馆 ·《考古溯源》影像矩阵悬浮构图',
      },
      {
        src: '/assets/v2/suizhou-04.jpg',
        title: '随州博物馆 ·《古今对话》青铜残碑与星河粒子舞台',
      },
      {
        src: '/assets/v2/luomeixuan-01.jpg',
        title: '黄鹤楼《落梅轩》· 青绿山水编钟与全息书法追光舞台',
      },
      {
        src: '/assets/v2/luomeixuan-02.jpg',
        title: '黄鹤楼《落梅轩》· 山水卷轴垂幕与古典群舞剧场概念',
      },
    ],
  },
  {
    id: '05',
    slug: 'wuhan-culture-tourism-expo',
    title: '中国文旅博览会展馆视觉',
    category: '国家级展会展陈 · 2023',
    role: '核心展馆空间效果图 / 折幕裸眼 3D 与现场落地优化',
    summary:
      '服务 8 万㎡国家级文旅融合旗舰展会，完成中央大舞台、武汉馆镜面穹顶、多重环形 LED 展区及裸眼 3D 视觉呈现。',
    cover: '/assets/projects/wenbo-2023-02.jpg',
    gallery: [
      {
        src: '/assets/projects/wenbo-2023-cover.jpg',
        title: '第二届中国（武汉）文化旅游博览会官方主视觉',
      },
      {
        src: '/assets/projects/wenbo-2023-02.jpg',
        title: '多重环形 LED 穹顶与生态文旅展区建成实景',
      },
      {
        src: '/assets/projects/wenbo-2023-03.jpg',
        title: '“大江大湖”武汉馆镜面穹顶入口现场实景',
      },
      {
        src: '/assets/projects/wenbo-2023-01.jpg',
        title: '中央大舞台知音号折幕与江景主题空间效果图',
      },
      {
        src: '/assets/projects/wenbo-2023-05.jpg',
        title: '折幕裸眼 3D 与数字文旅全息亭空间效果图',
      },
      {
        src: '/assets/projects/wenbo-2023-04.jpg',
        title: '极目楚天馆、中央大舞台及世界馆全套视觉延展',
      },
    ],
  },
  {
    id: '06',
    slug: 'ctie-parade-floats',
    title: '文旅博览会巡游花车',
    category: '大型巡游装置 · 2025',
    role: '手绘结构线稿 / 3D 概念渲染 / 现场巡游落地协同',
    summary:
      '负责国家级文旅展会“河山添锦绣”文旅 IP 花车矩阵从造型线稿、3D 色彩概念到城市主干道巡游的全流程开发。',
    cover: '/assets/projects/wenbo-2025-05.jpg',
    gallery: [
      {
        src: '/assets/projects/wenbo-2025-cover.jpg',
        title: '2025 中国文化旅游产业博览会官方主视觉',
      },
      {
        src: '/assets/projects/wenbo-2025-04.jpg',
        title: '多主题文旅 IP 花车造型前期手绘线稿推演',
      },
      {
        src: '/assets/projects/wenbo-2025-05.jpg',
        title: '非遗国潮与河山锦绣主题花车 3D 视觉概念图',
      },
      {
        src: '/assets/projects/wenbo-2025-01.jpg',
        title: '“河山添锦绣”主花车城市巡游落地实景',
      },
      {
        src: '/assets/projects/wenbo-2025-02.jpg',
        title: '城市主干道“初心如磐”号与主题花车方阵实景',
      },
      {
        src: '/assets/projects/wenbo-2025-03.jpg',
        title: '荆楚文化花车矩阵街道巡游现场执行',
      },
    ],
  },
  {
    id: '07',
    slug: 'dongfeng-auto-tour',
    title: '「车谷造」× 黄鹤楼巡展',
    category: '商业活动全案 · 2023',
    role: '独立全案主视觉 KV / 异形舞台 LED / 全套活动物料',
    summary:
      '将现代汽车科技与千年名楼光影深度融合，独立操刀主 KV、黄鹤楼夜间异形 LED 主舞台及 20+ 项现场执行物料。',
    cover: '/assets/projects/dongfeng-03.jpg',
    gallery: [
      {
        src: '/assets/projects/dongfeng-03.jpg',
        title: '黄鹤楼夜色探照光束与多屏主舞台联动全景实拍',
      },
      {
        src: '/assets/projects/dongfeng-01.jpg',
        title: '黄鹤楼专场阶梯异形 LED 主舞台近景落地实拍',
      },
      {
        src: '/assets/projects/dongfeng-02.jpg',
        title: '“车谷造”黄鹤楼汽车巡展核心主视觉室内大屏样机',
      },
      {
        src: '/assets/v2/cheguzao-billboard.jpg',
        title: '城市商业街区户外 LED 巨幕主视觉样机',
      },
      {
        src: '/assets/v2/cheguzao-kv.jpg',
        title: '超宽幅主舞台核心主视觉 KV 定稿',
      },
      {
        src: '/assets/projects/dongfeng-04.jpg',
        title: '竖版海报、嘉宾/媒体证件、邀请函、通行证及导视系统',
      },
    ],
  },
  {
    id: '08',
    slug: 'cultural-night-tour-concepts',
    title: '文旅夜游与水秀概念',
    category: '文旅夜游概念 · 2023—2026',
    role: '前期夜游空间效果图 / 水幕光影秀与全景手绘导览',
    summary:
      '围绕滨水夜游演艺、水幕激光音乐喷泉、山林沉浸节点与 2026 新春晴川灯会，输出高完成度前期方案视觉支撑。',
    cover: '/assets/projects/concept-02.jpg',
    gallery: [
      {
        src: '/assets/projects/concept-02.jpg',
        title: '湖岸实景演艺主舞台与水幕激光投影夜游概念图',
      },
      {
        src: '/assets/projects/concept-03.jpg',
        title: '东方诗画书卷舞台、山林古亭与极光水景多节点概念',
      },
      {
        src: '/assets/projects/concept-04.jpg',
        title: '太极光影门楼与城市滨水广场音乐喷泉灯光秀概念',
      },
      {
        src: '/assets/projects/concept-01.jpg',
        title: '《2026 武汉新春晴川灯会》两江沿岸手绘国风全景导览图',
      },
    ],
  },
  {
    id: '09',
    slug: 'kv-and-poster-collection',
    title: '活动主视觉 KV 与海报集',
    category: '主视觉 KV & 创意海报 · 2022—2026',
    role: '活动主视觉创意 / 提案视觉矩阵 / 二十四节气与节庆海报',
    summary:
      '汇集大型文化节庆、专汽展会官方主 KV、24 组重磅政企提案封面矩阵与 14 幅节气主题创意海报展墙。',
    cover: '/assets/v2/wenxuezhou-kv.jpg',
    gallery: [
      {
        src: '/assets/v2/wenxuezhou-kv.jpg',
        title: '2024《文学长江·击水中流》长江文学周官方主 KV',
      },
      {
        src: '/assets/v2/kv-sakura-2026.jpg',
        title: '2026 武汉赏樱季《浪漫武汉·一路生花》启动仪式主 KV',
      },
      {
        src: '/assets/v2/kv-study-2026.jpg',
        title: '2026《主动健康·青春践行》大学生研学活动主 KV',
      },
      {
        src: '/assets/v2/kv-suizhou-auto.jpg',
        title: '《随州专汽展》工业汽车博览会插画主 KV',
      },
      {
        src: '/assets/projects/graphic-02.jpg',
        title: '24 组文旅规划、城市亮化与商业策划案封面视觉矩阵',
      },
      {
        src: '/assets/v2/poster-wall-mockup.jpg',
        title: '二十四节气与商业主题创意海报 · 14 幅装裱展墙总览',
      },
    ],
  },
  {
    id: '10',
    slug: 'qiannan-aigc-pipeline',
    title: '黔南文旅 IP · AIGC 条漫',
    category: 'AIGC 商业视觉管线 · 2025',
    role: '多视角防崩资产库搭建 / 分镜合成精修 / 6 期商业条漫排版',
    summary:
      '构建五角度转面、九宫格表情与蜡染/全息道具资产库，解决跨场景角色一致性难题并完成《一次“黔”往，终生“南”忘》全季商业连载。',
    cover: '/assets/v2/qiannan-kv-cover.jpg',
    gallery: [
      {
        src: '/assets/v2/qiannan-kv-cover.jpg',
        title: '《一次“黔”往，终生“南”忘》黔南文旅漫画 IP 主视觉海报',
      },
      {
        src: '/assets/v2/qiannan-assets-board.jpg',
        title: 'IP 角色防崩资产库总览（五视图转面 / 九宫格表情 / 动态姿势 / AR 护目镜与蜡染道具）',
      },
      {
        src: '/assets/v2/qiannan-episodes-board.jpg',
        title: '商业条漫连载排版总览（都匀茶山 / 荔波小七孔 / 三都水族村马 / 平塘中国天眼 FAST）',
      },
    ],
  },
  {
    id: '11',
    slug: 'editorial-and-infovis',
    title: '《考古中国》画册与信息设计',
    category: '书籍画册与信息可视化 · 2023—2024',
    role: '全书网格版式设计 / 三维地图与工业结构可视化',
    summary:
      '独立完成 26P《考古中国·长江之夜》大型文化画册与武汉白圭化学 B2B 三折页，将复杂数据转化为严谨出版版式。',
    cover: '/assets/v2/kaogu-mockup-cover.jpg',
    gallery: [
      {
        src: '/assets/v2/kaogu-mockup-cover.jpg',
        title: '《考古中国·长江之夜》26P 专题画册 · 封面与封底精装样机',
      },
      {
        src: '/assets/v2/kaogu-spreads-board.jpg',
        title: '《考古中国》核心内页跨页样机合集（遗址三维地图目录 / 江上知音号 / 两江灯光秀 / 大方鼎全景）',
      },
      {
        src: '/assets/projects/graphic-03.jpg',
        title: '武汉白圭化学 B2B 企业三折页 · 立体折页样机与信息可视化平面展开总览',
      },
    ],
  },
  {
    id: '12',
    slug: 'guizhou-travel-miniapp-ui',
    title: '贵阳旅居惠民码小程序 UI',
    category: '移动端小程序 UI · 2024',
    role: '小程序核心流程界面 / 品牌视觉转化与轻量核验交互设计',
    summary:
      '围绕贵阳城市文旅惠民核验场景，构建清爽高效的移动端视觉规范，完成快捷授权登录、动态核验会员码与步骤化引导设计。',
    cover: '/assets/v2/mobile-ui-showcase.jpg',
    gallery: [
      {
        src: '/assets/v2/mobile-ui-showcase.jpg',
        title: '《爽爽贵阳·旅居惠民码》小程序核心界面（快捷登录 / 动态核验码 / 使用说明）三屏总览',
      },
    ],
  },
  {
    id: '13',
    slug: 'photography-collection',
    title: '城市与风光摄影集',
    category: '摄影创作与后期调色 · 2023—2025',
    role: '风光与建筑空间摄影 / 影调色温控制',
    summary:
      '长期记录江城夜樱暮色、跨江大桥蓝调、高原日照金山、西北丹霞月牙泉与古建飞檐几何，以真实光影观察反哺商业视觉判断。',
    cover: '/assets/projects/photo-03.jpg',
    gallery: [
      {
        src: '/assets/projects/photo-03.jpg',
        title: '城市夜樱 · 冷暖高对比水影镜面',
      },
      {
        src: '/assets/v2/photo-board-city.jpg',
        title: '城市光影辑 · 夜樱霓虹水影、跨江大桥蓝调时刻、紫霞天际与黄鹤楼列车光轨',
      },
      {
        src: '/assets/v2/photo-board-twilight.jpg',
        title: '暮色与行旅辑 · 城市积云、东湖晚霞镜面、敦煌月牙泉暮火与江岸渡船金辉',
      },
      {
        src: '/assets/v2/photo-board-mountain.jpg',
        title: '山川与东方意境辑 · 日照金山湖影、古窗寒枝、西北赤红丹霞、江雾苍松与古城中轴',
      },
      {
        src: '/assets/v2/photo-board-desert.jpg',
        title: '大漠几何与古建林泉辑 · 戈壁天路、幽林“觅踪”古亭、红枫飞檐与沙脊极简光影',
      },
    ],
  },
]

export const capabilities = [
  {
    id: '01',
    title: '城市光影与舞台舞美',
    description: '建筑激光 Mapping、城市灯光秀与沉浸剧场光影概念推演。',
    tags: ['激光 Mapping', '城市灯光秀', '剧场舞美'],
  },
  {
    id: '02',
    title: '活动与展陈全案视觉',
    description: '国家级展会展陈、商业巡展主 KV、异形舞台与巡游花车延展。',
    tags: ['展会空间视觉', '主视觉 KV', '全套物料'],
  },
  {
    id: '03',
    title: '海报与出版信息架构',
    description: '跨风格创意海报、多页画册手册排版与小程序 UI 设计。',
    tags: ['创意海报', '画册与手册', '小程序 UI'],
  },
  {
    id: '04',
    title: 'AIGC 商业视觉管线',
    description: '多视角角色一致性锁型、场景推演与商业条漫复合精修。',
    tags: ['角色锁型', 'SD / MJ', '条漫精修'],
  },
  {
    id: '05',
    title: '摄影观察与色彩控制',
    description: '建筑风光与夜景摄影创作，以真实光比反哺商业视觉影调。',
    tags: ['建筑夜景', '电影感调色', '光影构图'],
  },
  {
    id: '06',
    title: '多工种协同与落地',
    description: '衔接策划、舞美、灯光与印前团队，保障概念高还原落地。',
    tags: ['实景还原', '跨专业协同', '印前驻场'],
  },
]
