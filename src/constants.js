export const APP_ID = 'chonghua-class-default';

export const SCRIPTURES = [
  '《道德經》',
  '《論語》',
  '《性理題釋》',
  '《六祖壇經》',
  '《師尊師母聖訓》',
];

export const GROUPS = [...'一二三四五六七八'].map(number => `第${number}組`);

const LOCAL_PREVIEW = import.meta.env.VITE_LOCAL_PREVIEW === '1';

export const DEFAULT_ROSTER = LOCAL_PREVIEW
  ? GROUPS.flatMap((group, index) => [1, 2, 3].map(number => ({ group, name: `測試班員 ${index + 1}-${number}` })))
  : [
    ['劉力文', '柯棟友', '林信村', '劉皓怡', '鄭珊珊', '張芮瑜', '葉信麗', '陳愉錡', '王曉婷', '陳愫蘭', '朱梅花', '楊玫娟'],
    ['蔡孟謙', '洪睿暘', '張巽然', '賴蓉宣', '謝宛霖', '吳宜寧', '王乃寧', '林孟珠', '林雅佩', '劉昱君', '江玉權', '陳麗美'],
    ['洪柏燁', '王進昇', '黃啟恆', '翁子晴', '吳冬春', '萬宣辰', '蕭琇燕', '林惠萍', '柯品蓮', '陳玥娥', '李美惠', '孫杜梅吉兒'],
    ['陳俊仁', '曾顯棠', '吳紘睿', '蘇洛歆', '宮守平', '石秀聰', '蔡宜霓', '林雅秋', '劉艾齡', '藍蛉允', '高雲義'],
    ['趙奕翔', '葉育閎', '林承均', '吳姮潓', '傅玉芳', '朱惠榆', '邱霈渝', '蔡麗瀅', '何美惠', '周美均', '蕭名秀'],
    ['陳義達', '程俊睿', '洪敬傑', '王宇芸', '江淑如', '陳美玲', '林宥瑩', '許珮珊', '戴嘉惠', '楊若妘', '顏秀珍'],
    ['吳建宏', '齊子良', '楊騏壑', '李晴惠', '廖 琴', '高瑾珮', '王孟慈', '王筱蓉', '曾香庭', '吳 琳', '蕭愫敏'],
    ['萬忠洋', '盛兆龍', '簡雅惠', '葉秋香', '顧妍玲', '張霈珊', '何玉惠', '黃怡碧', '廖姵穎', '劉銘珠', '萬筱甯'],
  ].flatMap((names, index) => names.map(name => ({ group: GROUPS[index], name })));

export const BONUS_TASKS = Object.freeze([
  { id: 'encourage', label: '開口成全', points: 5, daily: false, hint: '開口班期、活動開智慧、心靈鎖匙' },
  { id: 'guide', label: '渡眾', points: 10, daily: false, hint: '實際參班、求道' },
  { id: 'scripture', label: '讀誦經典五分鐘', points: 5, daily: true, hint: '論語、六祖壇經、道德經、性理題釋' },
  { id: 'choir', label: '合唱團練唱五分鐘', points: 5, daily: true, hint: '每日限一次' },
]);
