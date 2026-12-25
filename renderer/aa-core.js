/**
 * NeoGriffon AA 识别核心（浏览器 / Node 共用）
 * - 浏览器：<script src="aa-core.js"> 后 window.NGAaCore
 * - Node  ：require('../../renderer/aa-core.js')
 * 这样 GUI 和自动化回归测试跑的是同一份识别逻辑。
 */
(function (root, factory) {
  const core = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = core;
  } else {
    root.NGAaCore = core;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const AA_SYMBOLS = /[\u2500-\u257f\u2580-\u259f/\\|／＼｜―‐-—–_=+*<>＜＞()（）\[\]［］{}｛｝~～^.,:;'"`´]/g;
  const AA_PROSE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\u3005\u3006\u30fc\u3001\u3002\uff01\uff1f\uff0c\uff0e\u2026\u2025\u300c\u300d\u300e\u300f\uff08\uff09\u3010\u3011\u3014\u3015\u300a\u300b\u3008\u3009\u30fb\u00b7\u2022\uff06&\u203b\u301c\uff5e\u266a\uff10-\uff19\uff21-\uff3a\uff41-\uff5a\uff3b\uff3d\uff5b\uff5d\u3007\u2010-\u2015\u2018\u2019\u201c\u201d\uff0d\uff1a\uff1b\uff05\uff20\uff03\uff06\uff0a\uff0b\uff1dA-Za-z0-9:;,\.!?%+\-<>\(\)\[\]\{\}]/;

  // common CJK chars (generated from translated corpus) used to drop rare-kanji art noise
  // 画笔特异汉字（AA库高频、正文低频）
  const ART_STROKE_CHARS = '辷廴厶冖圦彳笊冫匕沁宀弌芯癶孑芋巛鬱仆勹匚冂叭卞弐匸仏幵戔絲凵赱斤卍弍竿亠戀壬亅圷竓苡茫丨夊芍卅鑾丐夕廾幺匁綴蠶圓仡勿災抃爿刋羔恣聿杙夂亥兀勺廻慫汐辻仝抒旡豸宍雫靈皿豼戸苅囗欒軈扞笏泌弖丶弋乂丿彡';

  const COMMON_CJK = '的是了不啊这就人来有一在会也说能大要那吧为到么成没好还吗可个以里过出斯然和话亚对真之都所呢子得被尔哥样觉只迪多下上我什苦辛最感很前去全三实想自把种事着本而作时你他战用神生地起因力者方果看经太从嘛当但明后部定死类行算现已家如新点底正道特啦情克竟卡意开无面让法二理毕魔阿中失才变做性掉们名世强发像怎德该知杀哦反己边动其次功败原虽心示结直格界带于手奥始王安度回应异打比长别接合先进完天场迦利高身主女确给连解勒同国桑分外马术清娅伙罗信提莉召小机根巴加拉更闻干士问灵间体西难唤头第板击相基咕帝表哒活少又常关掲戻化破英她存姬再搞见重代火纳制史些伊题位哈精倒认布姐选修斗害决通君敌皇希圭美军武爱贝错老物师使价略摩菲差办入项走居龙空灭受组终候且思气总量角概将宙义平奇光靠怪命恶挺或塔汉内超系羽级东住黑建放兵怕妖飞既鲁坏吃年男玛兰却跟俄达望嗯由立路雄似突梅山管式言等绝造哪玩吉除笑离处色何切叛此数雷狂必逃弗乎夫记泛省至帖联与并教护林喜拿向况具听欢势期終白快辈波攻效毁准酱复公型脑状孩惨救混背齐恐装断扬单越保乱眼雅件鬼消流态任印半留厉两金爆字计刚食交象骰员忒致愧传容跑民海伦程识草际孔御令备优宫目焰线宝治争藏谎水满止论判故亲谁近便适欧落游噢虞即统双咒报段伽佩足伤称戏呀暗土吕荒石苏冲田副妙日糟弹找洛取托早周麻儿画源毫持局文祖够今展戈剧危收非灯器弱团叫森较风延露退视转顺随偏包口骑运星暴章呼烦烧预续肯质历酒喀品模影导胜技無待集派梁芙张纯秦某射指考尼普初丽赢登抗往闪味木泊职华哇陈十梦百各未毒崔谱步资帮许极限创负约北血冷球束疑继它徒责学险试懂引兴宾营须写朝蒂几腊韩规照月亡需低队福元妹炸注良肉改村圣旦夜形究避陷讨整帅童朕彻久秀率罪产宇工京忆耳阵策妈号列领城围莱推压简怜兽茨招赖栗哎刻投属设另易穿按吐赫念控疯值夸婆志语巨杯诺素司维野请独贞莫付族恋静胡万楚藤声防句欸悲袭樱嘎乙吞夺坦皮科盟讲增抓业封响权官契速稳观库旧残糕姆息剑否则迷输察善吸丝邪远虑词蒙喂蛋谓隐弃服据闹佛父微深愿临签院查守严脱偷八青歌尽轻仅惑告屠支料援阶幸魂凯劲灼宋欲拜千扰四距降轰抽般谢缘啥追墨门测狄移趣误遇槽担及狱卫违标沌求读古脸版甚显挥站伴庇艺承参恩棒温唔图勇条触树纲郎南猎嗣抱养尊丁虎稍拥狠监红占辣助换置择习演尾幻亮细友层祈康見骚务书操赶呜忙困零典境群配刑首拟电花假络炮喔篇凭崩剩车妥依黄忘探停冒补评骨赛枪铁怀厌遵划调丢冠诞证顶塞药盖拳瞬陨每阱套摇娜瓦偶智殺刺抵箭船份键永顿烈堂擅音痛礼固顾幕台乌片例佣潜禁宣河刘儒挑缺专惊威排伯端六谈玉曾病牌获织免醒咦帕宿岛采松戦鱼舍婚劣仇余貌归警区伐忍撒粉川怒犯馆岁洗沉逆努勉姑熟漫惯艾乐验七垃圾答脉共砍萨侵魅戮碍送脆热密匿秘悪戒政督虚米豆役時材烂隆互阳趁拼紧踪浪环融撑冻曼暂疼紫腕嘶胞杂序五范哆译释急寻忠坎奏粮喊母間案恢穆众核激亏垢躁硬酷袋狗翻柔景贵减迫户诸享江耶议阻蓝跳疗骗芬沃牛尤垒弥胎牲升银损妲座检拖埃盘油殷扎云充迎盾哟夏凡漂绕莎撞贼九遭踩仑替碰广坂节弄盗動氏氛珍社梗峰瑟舰楼哼爻荆轲举爸遗兼昏沙货障仿奋洁歉拷燃市阁虫雪臣圆费短拒堕様寒医猜卜傻逼撤脏散蕾喝厄陀针描燕弟兹吒唱录砸聊稀翁幼浮左宗埋頼実気狐构盯泽睡厚柳佐赞邦怨摆妮浓香惜仙晚诱倍执育哭积轮曲颠透妻甜械唯抑借異対末霊勝処戴鲭授征媒卢拍迟脚介伍萝姫淤丸堆碎耗刹斩刀粹杰估笨播码聪侦诅镜累殿割赏丰括饵跃慧確茶術谧屋妨池琉娼聖聞伪猛坚净吹龄弊客商均扫附卑孙扩荣堡吾诉溃扔圈卷掌予歹店粗途寺勃索吊右抢泡冬寸浦聚恨冥宅彼钻迹坐奖肚辞旗壁曹泥汇祭涂巧献庭园隔裂陵舞符奈仔春怖眯蠢桜敵結場発強俵呑浅嘴伏启污娘朵绑雏练架批循牺卿誕鸣舒懿挽誉丈赤裁墓航帚掷甲嫌链律块炎缩踏拯握狙番憾冤允赵详绩饭価锁炼沟狡猾纪応遊壊変仕豪潮研股耻咖廉芹斋卖削折乏震摧劳渡喚込狩慰默奶糖惧獄遁碾奴旁犬唐协废载纵牢填侧陆颤坠耐牵凛乘喷纸癖仰揭谅匹凑吴挡颂诗谜彡辱焦私決関違呪牙猿哀剪毅浒揍闯施镇灾犹豫搭衣別钱衅讽愤碧档烤糊芦粪髭樹螺奉尚仲贴赌晋旅漏洞辑缪崎抜涨夹抖域佳杉益舟庆稽姓悟麦渐弓闲宽長撃俺係遠達袖饥饿酸彦慈桌胃健植网蚀斧挖扭寿誓臭耍叔俩朗富愚鼻冰返復鯖満杨涅赴您黛伟逐染坑彩邸绽阴熊喵彷徨豁博咸谋订乂肃患讶抹霸弩编逻宠猴纣嘲汤蛇季藻甩雨娱缠爬繁税滞宜祝渊含殴葛拓崇唠叨屈洋吓猫绘敬汗墙敲刷罢丑爽過組為況視機開宮師戯痕編話嬢書籍述勤羞搜灌拔爷履革佑赦陛憎奎肤驾添岩拾缚柱串训慢课棘畜扮农遍愈臂類頭侠抛厮插肩笔秒朋愉迅砂梯犠猩箱尸纠贯悦挂碑挨横麾沿班竹庸鸟剂仗妇迁乡禅劝铺躯储寄扣赎恼押珠肇房禄仪谷蒸咿敏叶尺仓裕烟滥棋兔現記潰後収親毛胸屁肌梣洲症嘿践腐倾瑜魏耀滚敢泣悄篡携兄泰搅腹秋尖扶胁萌频斥凶薄噬堵滑泪歧汎捨問帯滅貰绿羡慕析盛蜜灰沫蛮咚删慎逸拧羊邓幅仍帽栽啡滋綱評赋酪晶浑宰呈筹刃仁席屑苍晓础覆歼擦荡孕慌眠椿衡休桐赐鲜淹悠逢傀儡锐攒尝汽愛冴憶矩駄損約筈島扛痴喱葬纽颗蔽遮莲玄冈逊桃轴乖揽渣毗涉陪陶傲娇餐磨雾驻轨呃芥颜纹翰側隊厳揮扱態溢協贪瑞董辟孤额泉披辺拐疾翼拢岳谨暖辩贾町著妄矶叉柴账锅窃胆睦庙晴昨叹饮钮個汪卓丘驶噔僵旋饶掺凉丶洪祥钝捉售屎琳喻秩豹盆嘟馒邑扑嗑讼筋菜忧垮厨朱腾咏奢侈狼绪捅雇醉乃校湾府狸胖顽杆笼俗僚徳枠飲淫顔絶闘並運誤進構単継楽説札党凍続捕懒恭濒跨亿薪企若乳幽舌辉酬竭芽僧贡琪怂矛鄙甘炒戎艘屏祷缓窗邀堪呆铠捏琴肠啪杜桥悉呵泳挪朴销覚館銀軍艦喰辜勢報软募沖瞒荼罚弑竞诃贬癫奸珀疲祸蔚淡钟瞎侍淮锻霆骂溶勾奔風盐扯抚李铜锣闭乍殊咱措姿赃欺睁馅捂懈沾汁鸦迄夷厂诚津願羅脅陳娃骸供济昂摄诶蜂绊雕掩噗恕脖捧隶隙惠勋歩榨涯审俘虏韦荐橙辨申韬囔薛谔垫艰鼓俳滤振澡厕饼欣坊梨挣舅凌岸伝裸榻蕴拘薇笛歪藩谍烹饪貘悯捡湿経菩働勘効複製獣凄線調貴聴層難転扉査棄跡試恵詮脈証毎躍嘘優衛馬闇歴諸語呂詞夙膨胀裤访娄婶帜署绰鸭暑嚯呗雀純乔庄畅恿颇潘鹦鹉艇雌玷熏虐讯衰惕井涌诡锋屿甫奄遣哔钠痊岂嫉妒搬咯戳恳抬暇膛侮挚貫恥認員衝練補値観誰織離弾傭讐題奪連鉄際砲飛剔款鹿泼扁佯護滓培爪纤罕婿扒弯买惫驳渴畴芸砰摸递稻钢獪姻囚寓啧柏虾跷镳巫壤辅産棱睛跌悔嘉氧迭骼莽嚣趟殉截钉疫娶室嚷湮棚寮匆忌览尴尬盲碳促窝囊苗贫訳種巡広負徹競権罰髑髏烏攷齿塌颈浴蚤鼠咋忽驱赚嗒缔馁挤铅咬猪饲刮牧绫踢丕矢秽袒瞳谀匈摊踌躇宵呣痒竺崛蜻蜓纂彰诠萧诵磕碟胯逞皆剥璋逗励矜懊狈谐昔衔犀荨疹蘑菇牡丹橘劈枝赠芳穷氪唬缝州峡港沼县殖纱筑趋蔷薔鸿昭宪皱嫡筅撰竜姦薩該謎襲図雑鮮徴腰砕専鋭賊廃簡頻済釣階縄迂闊養裏仄挙誘蟲計鑑遅姉籠溜懲採検討偉汚紙売刊買緊設洒娲凤凰爹鸡惩腿敖讫捞柯衷舆孟辽弋鹤笠莺骤睹岔绮悖筛诊捷叠阎咨询晾哗购臀哄胚赘踹瘾憔悴翔唉穴巅癸楷阅螈弦槛岗筏褐肿栖嘻吼嫩液桩拦晁蔓暨獠彭邂逅吨仮両帰髪掻堅黒靭貼維験陣敗責薬準備帥舐閃脳劇総統質蔵揃獅凹選渉聘礁铃巾弁晃泄撇擒邯郸涸圏衍绍瞄訓職遂閻躺恰偿悼捐痼谭跻裘渗丧锯颁擂慑径票烬裔啤惶捣吵卸蚯蚓襟鞋眨筆晩丿団咽椒凝逛锈嗡委堑谕沸芝粒催溯怼咔锵忐忑镰黏闺壮敦撮搓醋佬噩炭俊枯邮貝肖综吻懵澄筒杖谣绷茄馍袜晕冯蛰婴龟屯冢羲嚎枉飙恪饱贱绞罐摔悬崖峭垂涎薰蹭贺掳搪拱廷奘韓谬睐驿匮鲣栋拎慙掎霍蜘蛛骄润頃賢乞塵摂脊髄換桁極覧屍刎璧夢臆縁壱趙雲駕規糞噌國張雰囲減蘆摯鍛錬乗範疇擬騎烫掰撕蜕刈篮糙陋錯郁驭塑惹鳞褒眷拗瑙領増測噼姜掠苟溺啃殃抄敞淘汰壳兜苹酿疡筝呸瓶浆沐晨绳谏孽禊擎卯晰熄蘸彪癌簿耆巢靖';

  function isSpaceChar(ch) { return ch === ' ' || ch === '\u3000' || ch === '\t' || ch === '\n' || ch === '\r'; }
  function isProseChar(ch) { return AA_PROSE.test(ch); }

  // 按 DOM 结构提取整块的逐行文本（保留空格、全角空格）
  function extractBlockLines(el) {
    const lines = [''];
    (function walk(node) {
      for (const child of node.childNodes) {
        if (child.nodeType === 3) lines[lines.length - 1] += child.nodeValue;
        else if (child.nodeType === 1) {
          const tag = child.tagName.toLowerCase();
          if (tag === 'br') lines.push('');
          else if (tag === 'script' || tag === 'style' || tag === 'img') continue;
          else walk(child);
        }
      }
    })(el);
    return lines;
  }

  // 从一行里找出右侧的「日文正文段」，返回 { start, text } 或 null
  function findTextRun(line, opts) {
    const runs = findTextRuns(line, opts);
    return runs.length ? runs[runs.length - 1] : null;
  }

  // 一行的全部正文段（按空白分隔，一行可能有 2 段文字）
  function findTextRuns(line, opts) {
    const s = String(line);
    const relaxedPrefix = !!(opts && opts.relaxedPrefix);
    let end = s.length;
    while (end > 0 && isSpaceChar(s[end - 1])) end--;
    if (end <= 0) return [];

    // 只按“空白分隔”切块；块内开头粘着的图案符号在验收时再剥掉
    const segs = [];
    let curStart = 0;
    let i = 0;
    while (i < end) {
      const ch = s[i];
      if (isSpaceChar(ch)) {
        let j = i;
        while (j < end && isSpaceChar(s[j])) j++;
        const gap = j - i;
        const before = i > 0 ? s[i - 1] : '';
        const boundary = (i === 0) || (gap >= 2) || !isProseChar(before);
        if (boundary) {
          if (curStart < i) segs.push({ start: curStart, end: i });
          curStart = j;
        }
        i = j;
        continue;
      }
      i++;
    }
    if (curStart < end) segs.push({ start: curStart, end: end });

    const out = [];
    for (let si = 0; si < segs.length; si++) {
      const accepted = acceptSegment(s, segs[si].start, segs[si].end, opts, si === 0, relaxedPrefix);
      if (accepted) out.push(accepted);
    }
    return out;
  }

  function acceptSegment(s, rawStart, rawEnd, opts, isFirst, relaxedPrefix) {
    let start = rawStart;
    let end = rawEnd;
    while (start < end && isSpaceChar(s[start])) start++;
    while (end > start && isSpaceChar(s[end - 1])) end--;
    if (start >= end) return null;
    let chunkGap = 0;
    let cgk = start - 1;
    while (cgk >= 0 && isSpaceChar(s[cgk])) { chunkGap++; cgk--; }
    // 块内从右往左扫描，遇到空白/图案符号就停（和原来的单段扫描一致）
    let endPos = end;
    while (endPos > start && isSpaceChar(s[endPos - 1])) endPos--;
    let startPos = endPos;
    while (startPos > start) {
      const ch2 = s[startPos - 1];
      if (isSpaceChar(ch2)) {
        let j2 = startPos;
        while (j2 > start && isSpaceChar(s[j2 - 1])) j2--;
        const gap2 = startPos - j2;
        const before2 = j2 > start ? s[j2 - 1] : '';
        if ((j2 === start) || (gap2 >= 2) || !before2 || !isProseChar(before2)) break;
        startPos = j2;
        continue;
      }
      if (!isProseChar(ch2)) {
        // 正文中间的框线/破折号（─── 等，可能连续多个）：两侧都是正文时整段跳过
        if (/[\u2500-\u257f\u2010-\u2015\uff0d]/.test(ch2)) {
          let dj = startPos;
          while (dj > start && /[\u2500-\u257f\u2010-\u2015\uff0d]/.test(s[dj - 1])) dj--;
          // 横线左侧可能还隔了空格，跳过空格再看是不是正文
          let dk = dj;
          while (dk > start && isSpaceChar(s[dk - 1])) dk--;
          const beforeDash = dk > start ? s[dk - 1] : '';
          if (dk > start && isProseChar(beforeDash)) { startPos = dk; continue; }
        }
        break;
      }
      startPos--;
    }
    start = startPos;
    end = endPos;
    while (start < end && isSpaceChar(s[start])) start++;
    if (start >= end) return null;
    // 起点前连续空格数
    let gapBefore = 0;
    let gk = start - 1;
    while (gk >= 0 && isSpaceChar(s[gk])) { gapBefore++; gk--; }
    if (chunkGap === 0 && !isFirst) return null; // 非首块必须是被空白分出来的
    if (relaxedPrefix) {
      let guard = 0;
      while (start < end && guard < 6 && /[,.:;'"`´~^_=+*<>()[\]{}|\\\/]/.test(s[start])) { start++; guard++; }
      while (start < end && isSpaceChar(s[start])) start++;
      if (start >= end) return null;
    }
    // 文字前不足 10 字符（且不是行内后段）→ 不像 AA 正文
    // 文字前不足 10 字符（且不是行内后段）→ 不像 AA 正文
    // 注意：低列行（如帖子里的选项列表）前面没有图案，不属于 AA 右侧文本，不能圈
    if (start < 10 && isFirst) return null;

    const prefix = s.slice(0, start);
    let prefixNonProse = 0;
    for (let pi = 0; pi < prefix.length; pi++) {
      const pc = prefix[pi];
      if (isSpaceChar(pc)) continue;
      if (!isProseChar(pc)) prefixNonProse++;
    }
    const prefixHasArt = /[\/\\|／＼｜＿￣\u2500-\u257f\u2580-\u259f]/.test(prefix) || prefixNonProse >= 2;
    const prefixProse = (prefix.match(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/g) || []).length;
    // 只对首段做“前缀是普通日文”判断（后段前面本来就是正文）
    if (isFirst && !relaxedPrefix && !prefixHasArt && prefixProse >= 3 && prefixNonProse <= 1) return null;

    const text = s.slice(start, end);
    const compact = text.replace(/\s/g, '');
    if (compact.length < 3) return null;
    const cjk = (compact.match(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/g) || []).length;
    const kanji = (compact.match(/[\u3400-\u4dbf\u4e00-\u9fff]/g) || []).length;
    const hira = (compact.match(/[\u3041-\u309f]/g) || []).length;
    const digits = (compact.match(/[0-9]/g) || []).length;
    const sym = (compact.match(AA_SYMBOLS) || []).length;
    const prev = start > 0 ? s[start - 1] : '';
    const separated = start === 0 || isSpaceChar(prev);
    const bracket = /^[【『「（［〈《〔]/.test(compact);
    const artish = /[\u30fd\u30fe\u309d\u309e\u4e36\u4e3f\u4e42\u3003\u8fbb\u5f3c]/.test(compact);
    if (artish) return null;
    if (compact.length <= 4 && sym >= 1) return null;
    if (/^[,.:;'"`´~^_=+*<>()[\]{}|\\\/]/.test(compact)) return null;
    if (compact.length <= 5 && /[\u3001,]$/.test(compact)) {
      if (!(relaxedPrefix && gapBefore >= 4)) return null;
    }
    if (/^[ー―‐—–─━〜～・=＿￣－]+$/.test(compact) && compact.length >= 2) return null;
    if (compact.length <= 6) {
      const strongEnd = /[。！？…」』】]$/.test(compact);
      const cjkOk = kanji >= 3 && (compact.length >= 4 || gapBefore >= 4); // 中文译文短句（无假名/句末标点）
      if (!(hira >= 2 || strongEnd || bracket || digits >= 2 || cjkOk)) return null;
    }
    const kana = (compact.match(/[\u3041-\u309f\u30a1-\u30fa\u30fd\u30fe]/g) || []).length;
    const letters = (compact.match(/[A-Za-z]/g) || []).length;
    if (relaxedPrefix && compact.length >= 4) {
      const freq = Object.create(null);
      let maxFreq = 0;
      let distinct = 0;
      for (const ch of compact) {
        freq[ch] = (freq[ch] || 0) + 1;
        if (freq[ch] > maxFreq) maxFreq = freq[ch];
        if (freq[ch] === 1) distinct++;
      }
      const strongEnd2 = /[。！？…」』】]$/.test(compact);
      const letterSet = new Set(compact.match(/[A-Za-z]/g) || []);
      const latinScream = /[A-Za-z]{3,}/.test(compact) && letterSet.size >= 4;
      const asciiArt = (compact.match(/[A-Za-z0-9:;{}()[\]<>\/\\|_=+*~^`'".,!?\-]/g) || []).length;
      // 图案常用字：汉字二/三、片假名 ニ/ミ/ソ/ノ/ハ/ヨ 等反复出现
      const repeatArt = (distinct <= 3 && compact.length >= 6 && /[二三四从丁圭寸些州彡冖森林爻\u30cb\u30df\u30bd\u30ce\u30cf\u30e8\u30fd\u30fe]/.test(compact)) ||
        /^[二三四从丁圭寸些州彡冖森林爻\u30cb\u30df\u30bd\u30ce\u30cf\u30e8\u30fd\u30fe]+$/.test(compact);
      if (!strongEnd2 && !latinScream && (
        (asciiArt >= 2 && cjk === 0 && (distinct <= 4 || maxFreq >= compact.length * 0.45)) ||
        (asciiArt >= 2 && distinct <= 4 && maxFreq >= compact.length * 0.5) ||
        repeatArt
      )) {
        return null;
      }
    }
    const punctOnly = /^[。！？…、，,\.\?!]+$/.test(compact);
    const lettersOnly = /^[A-Za-z！？!?…。]+$/.test(compact);
    if (compact.length >= 2 && punctOnly && gapBefore >= 3) return { start: start, text: text };
    if (compact.length >= 4 && lettersOnly && gapBefore >= 3) return { start: start, text: text };
    const looksText = relaxedPrefix
      ? ((kana >= 1) ||
         (cjk >= 2) ||
         (compact.length >= 8 && (kana + cjk + letters) >= 2) ||
         (punctOnly && gapBefore >= 3) ||
         (letters >= 2 && /[！？!?…]$/.test(compact) && gapBefore >= 3))
      : ((hira >= 1 && compact.length >= 3) ||
         (cjk >= 1 && /[。！？…]$/.test(compact)) ||
         (cjk >= 2 && (digits >= 2 || bracket)) ||
         (separated && compact.length >= 6 && cjk >= 4 && sym === 0));
    if (!looksText) return null;
    if (sym > compact.length * 0.4) return null;
    if (compact.length < 8 && !/[。！？…」』】]$/.test(compact) && gapBefore < 2) return null;
    return { start: start, text: text };
  }
  // 多行上下文判断：这个块看起来是不是“字符画块”
  // 依据：块里有多条“画出来的行”（大量绘图符号、几乎没字母数字）
  //       或有多条长缩进的文字行（AA 里图案只在上方、下方是纯文字段）
  function artLineScore(line) {
    const compact = String(line).replace(/[\s\u3000]/g, '');
    if (compact.length < 4) return 0;
    const strong = (compact.match(/[／＼｜＿￣｀´\u2500-\u257f\u2580-\u259f]/g) || []).length;
    const sym = (compact.match(AA_SYMBOLS) || []).length;
    const alnum = (compact.match(/[A-Za-z0-9]/g) || []).length;
    if (strong >= 3) return 2;
    if (sym >= 8 && alnum <= 2) return 1;
    return 0;
  }

  function isAaLikeBlock(lines) {
    let artLines = 0;
    let indented = 0;
    let longIndented = 0;
    for (const line of lines) {
      if (artLineScore(line) > 0) artLines++;
      const m = String(line).match(/^[\s\u3000]+/);
      if (m && m[0].length >= 10 && String(line).replace(/[\s\u3000]/g, '').length >= 8) indented++;
      if (m && m[0].length >= 10 && String(line).replace(/[\s\u3000]/g, '').length >= 14) longIndented++;
    }
    // 多行画线 / 多行长缩进文字 → AA 块；
    // 只有 1 条画线但存在长缩进正文时也认（防止块被拆开导致漏识别）
    return artLines >= 2 || indented >= 2 || (artLines >= 1 && longIndented >= 1);
  }

  // 纯标点/横线行：单独一行可能是 ？？？ / ……，连续多行则基本是图案线条
  function isNoiseRun(run) {
    const compact = String(run.text).replace(/[\s\u3000]/g, '');
    if (!compact) return true;
    if (/^[。！？…、，,\.\?!ー―‐—–─━〜～・=＿￣－]+$/.test(compact)) return true;
    const lineish = (compact.match(/[ー―‐—–─━〜～・=＿￣－]/g) || []).length;
    return lineish >= compact.length * 0.5;
  }

  // 纯汉字文本里常用字占比（用于剔除生僻汉字画的假正文）
  function isCommonProse(compact) {
    const cjk = String(compact).match(/[\u3400-\u9fff]/g) || [];
    if (!cjk.length) return true;
    let common = 0;
    for (const ch of cjk) if (COMMON_CJK.indexOf(ch) >= 0) common++;
    return common / cjk.length >= 0.6;
  }

  // 判断一个 run 是否像正文（用于剔除画里的假文字碎片）
  function runLooksProse(run) {
    const compact = String(run && run.text ? run.text : '').replace(/[\s\u3000]/g, '');
    if (!compact) return false;
    const hira = (compact.match(/[\u3041-\u309f]/g) || []).length;
    const kata = (compact.match(/[\u30a0-\u30ff]/g) || []).length;
    const cjkArr = compact.match(/[\u3400-\u9fff]/g) || [];
    const cjk = cjkArr.length;
    const strong = (compact.match(/[\/\\|_\u2500-\u257f\u2580-\u259f\uFF3C\uFF0F\uFF5C\uFFE3\uFF40]/g) || []).length;
    const art = strong + (compact.match(AA_SYMBOLS) || []).length;
    const len = compact.length;
    if (art >= 2 && art * 100 >= len * 45) return false;
    // 精度：ASCII 与冒号交替的笔画（i:i 之类）：单字母:单字母，或冒号多且字母少
    const letterColon = (compact.match(/[A-Za-z][:;]/g) || []).length + (compact.match(/[:;][A-Za-z]/g) || []).length;
    const lettersN = (compact.match(/[A-Za-z]/g) || []).length;
    const colonsN = (compact.match(/[:;]/g) || []).length;
    if (/(?:^|[^A-Za-z])[A-Za-z]:[A-Za-z](?:[^A-Za-z]|$)/.test(compact)) return false;
    if (letterColon >= 2 && colonsN >= 2 && lettersN <= 4) return false;
    // 精度：制表框线（┌┐└┘├┤┬┴┼ 等，不含 ─）判为画
    if (/[\u2501-\u257f\u2580-\u259f]/.test(compact)) return false;
    const prose = hira + cjk;
    // 精度：画符多而正文极少 → 画
    if (strong >= 2 && prose <= 3) return false;
    // 精度：假名+汉字混排的短笔画（く人史ソソ三三彡 这类）
    const punctJ = /[\u3001\u3002\uff01\uff1f\u2026\u300c\u300d\u300e\u300f\u3010\u3011\uff08\uff09\u30fb]/.test(compact);
    if (!punctJ && hira <= 1 && kata >= 1 && cjk >= 3 && len <= 12) return false;
    // 精度：画笔特异汉字占比高（带标点的正常短句不适用）
    if (!punctJ && hira <= 1 && cjk >= 2) {
      let stroke = 0;
      for (const ch of cjkArr) if (ART_STROKE_CHARS.indexOf(ch) >= 0) stroke++;
      if (stroke / cjk >= 0.5) return false;
    }
    if (prose >= 2) {
      if (hira === 0 && cjk >= 2) {
        let common = 0;
        for (const ch of cjkArr) if (COMMON_CJK.indexOf(ch) >= 0) common++;
        if (common / cjk < 0.6) return false;
      }
      return true;
    }
    if (prose === 1 && len >= 3 && art <= 1) return true;
    if (kata >= 2 && art === 0 && len >= 3) return true;
    if (prose === 0 && art === 0 && len >= 3) return true;
    return false;
  }

  function detectRuns(lines, opts) {
    const runs = [];
    for (let i = 0; i < lines.length; i++) {
      for (const r of findTextRuns(lines[i], opts)) {
        runs.push({ lineIndex: i, start: r.start, text: r.text, width: r.text.length });
      }
    }
    // 多行上下文：连续 >=2 行的“纯标点/横线”结果视为图案线条，剔除
    const drop = new Set();
    let cluster = [];
    const flush = () => {
      if (cluster.length >= 2) for (const r of cluster) drop.add(r);
      cluster = [];
    };
    for (const r of runs) {
      if (isNoiseRun(r)) {
        if (cluster.length && r.lineIndex - cluster[cluster.length - 1].lineIndex > 1) flush();
        cluster.push(r);
      } else {
        flush();
      }
    }
    flush();
    // 质量过滤：把“画里的笔画碎片”当正文圈选出来的 run 剔除（正文至少 2 个假名/汉字，或 1 个汉字+3 字符且无画符）
    return runs.filter((r) => !drop.has(r) && runLooksProse(r));
  }

  function isBlankLine(s) {
    return String(s).replace(/[\s\u3000]/g, '') === '';
  }

  // 以空行为边界切段：两个 AA 之间通常有空行
  function segmentForLine(lines, idx) {
    const n = lines.length;
    if (n === 0) return { start: 0, end: 0 };
    let i = Math.max(0, Math.min(n - 1, idx));
    if (isBlankLine(lines[i])) {
      let up = i - 1;
      while (up >= 0 && isBlankLine(lines[up])) up--;
      if (up >= 0) {
        i = up;
      } else {
        let down = i + 1;
        while (down < n && isBlankLine(lines[down])) down++;
        i = Math.min(n - 1, down);
      }
    }
    let start = i;
    while (start > 0 && !isBlankLine(lines[start - 1])) start--;
    let end = i;
    while (end < n - 1 && !isBlankLine(lines[end + 1])) end++;
    return { start: start, end: end };
  }

  // 把整段文字按原来的「起始列 + 宽度」回填到各行，保留字符画
  function distributeMerged(text, runs, rawLines) {
    const out = rawLines.slice();
    let pos = 0;
    for (let i = 0; i < runs.length; i++) {
      const r = runs[i];
      const take = i === runs.length - 1 ? text.slice(pos) : text.slice(pos, pos + r.width);
      pos += r.width;
      out[r.lineIndex] = rawLines[r.lineIndex].slice(0, r.start) + take;
    }
    return out;
  }

  return {
    AA_SYMBOLS: AA_SYMBOLS,
    AA_PROSE: AA_PROSE,
    isSpaceChar: isSpaceChar,
    isProseChar: isProseChar,
    findTextRun: findTextRun,
    findTextRuns: findTextRuns,
    extractBlockLines: extractBlockLines,
    detectRuns: detectRuns,
    isAaLikeBlock: isAaLikeBlock,
    isCommonProse: isCommonProse,
    artLineScore: artLineScore,
    isBlankLine: isBlankLine,
    segmentForLine: segmentForLine,
    distributeMerged: distributeMerged
  };
});
