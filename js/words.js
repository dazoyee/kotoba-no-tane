// ことばデータ
//
// w(id, kana, hint, say)
//   id   : 一意なID（英数字）。絵は img/words/<id>.svg を表示する
//   kana : 画面に表示することば
//   hint : ことばのあとに読むひとこと（ひらがな・分かち書き）
//   say  : 読み上げ用の表記（省略時は kana）。
//          短い語は漢字のほうが正しいアクセントで読まれやすいので指定している。
//
// c(id, kana, color, hint, say, eg) は「いろ」用。絵のかわりに色のかたまりを表示する。
//   eg : カードで いっしょに見せる「そのいろの もの」の絵（img/ からのパス。拡張子なし）
//
// なかま（カテゴリ）の icon は、ホームのタイルに出す絵（img/ からのパス。拡張子なし）

const w = (id, kana, hint, say) => ({ id, kana, hint, say: say || kana });
const c = (id, kana, color, hint, say, eg = []) => ({ id, kana, color, hint, say: say || kana, eg });

export const CATEGORIES = [
  {
    id: 'animals',
    name: 'どうぶつ',
    icon: 'words/inu',
    color: '#FFE0B2',
    words: [
      w('inu', 'いぬ', 'わんわん！', '犬'),
      w('neko', 'ねこ', 'にゃーにゃー', '猫'),
      w('usagi', 'うさぎ', 'ぴょんぴょん はねるよ'),
      w('zou', 'ぞう', 'おはなが ながいね', '象'),
      w('lion', 'ライオン', 'がおー！'),
      w('kirin', 'きりん', 'くびが ながいね', 'キリン'),
      w('panda', 'パンダ', 'しろと くろだね'),
      w('saru', 'さる', 'うっきっきー', '猿'),
      w('kuma', 'くま', 'のっし のっし', '熊'),
      w('buta', 'ぶた', 'ぶーぶー', '豚'),
      w('ushi', 'うし', 'もーもー', '牛'),
      w('uma', 'うま', 'ひひーん', '馬'),
    ],
  },
  {
    id: 'creatures',
    name: 'いきもの',
    icon: 'words/sakana',
    color: '#B3E5FC',
    words: [
      w('sakana', 'さかな', 'すいすい およぐよ'),
      w('tori', 'とり', 'ちゅんちゅん', '鳥'),
      w('hiyoko', 'ひよこ', 'ぴよぴよ'),
      w('niwatori', 'にわとり', 'こけこっこー'),
      w('penguin', 'ペンギン', 'よちよち あるくよ'),
      w('kaeru', 'かえる', 'けろけろ', 'カエル'),
      w('kame', 'かめ', 'のんびり あるくよ', '亀'),
      w('chou', 'ちょうちょ', 'ひらひら とぶよ'),
      w('tentou', 'てんとうむし', 'ちいさくて あかいね'),
      w('katatsumuri', 'かたつむり', 'ゆっくり すすむよ'),
      w('kujira', 'くじら', 'とっても おおきいね', 'クジラ'),
      w('tako', 'たこ', 'あしが いっぱい', 'タコ'),
    ],
  },
  {
    id: 'food',
    name: 'たべもの',
    icon: 'words/onigiri',
    color: '#FFF3B0',
    words: [
      w('gohan', 'ごはん', 'もぐもぐ おいしいね', 'ご飯'),
      w('onigiri', 'おにぎり', 'ぱくっ！'),
      w('pan', 'パン', 'ふわふわだね'),
      w('tamago', 'たまご', 'ころころ まるいね', '卵'),
      w('gyunyu', 'ぎゅうにゅう', 'ごくごく のもう', '牛乳'),
      w('ocha', 'おちゃ', 'あったかいね', 'お茶'),
      w('curry', 'カレー', 'ちょっぴり からいかな'),
      w('ramen', 'ラーメン', 'つるつる'),
      w('ice', 'アイス', 'つめたくて あまいね'),
      w('cake', 'ケーキ', 'おいわいだね'),
      w('cookie', 'クッキー', 'さくさく'),
      w('donut', 'ドーナツ', 'まんなかに あなが あるね'),
    ],
  },
  {
    id: 'produce',
    name: 'くだもの・やさい',
    icon: 'words/ringo',
    color: '#FFCDD2',
    words: [
      w('ringo', 'りんご', 'あかくて まるいね'),
      w('banana', 'バナナ', 'きいろくて ながいね'),
      w('ichigo', 'いちご', 'あまずっぱいね'),
      w('mikan', 'みかん', 'かわを むいて たべよう'),
      w('budou', 'ぶどう', 'つぶつぶ いっぱい'),
      w('suika', 'すいか', 'おおきくて あまいね', 'スイカ'),
      w('momo', 'もも', 'やわらかくて あまいね', '桃'),
      w('melon', 'メロン', 'あまくて いいにおい'),
      w('tomato', 'トマト', 'まっかだね'),
      w('ninjin', 'にんじん', 'オレンジいろだね'),
      w('corn', 'とうもろこし', 'つぶつぶ きいろいね'),
      w('broccoli', 'ブロッコリー', 'もこもこ みどりだね'),
    ],
  },
  {
    id: 'vehicles',
    name: 'のりもの',
    icon: 'words/kuruma',
    color: '#C5CAE9',
    words: [
      w('kuruma', 'くるま', 'ぶーぶー', '車'),
      w('bus', 'バス', 'みんなで のるよ'),
      w('densha', 'でんしゃ', 'がたんごとん', '電車'),
      w('shinkansen', 'しんかんせん', 'びゅーん！ はやいね', '新幹線'),
      w('hikouki', 'ひこうき', 'おそらを とぶよ', '飛行機'),
      w('fune', 'ふね', 'うみを すすむよ', '船'),
      w('jitensha', 'じてんしゃ', 'ちりんちりん', '自転車'),
      w('bike', 'バイク', 'ぶるるーん'),
      w('shoubousha', 'しょうぼうしゃ', 'うーうー かんかんかん', '消防車'),
      w('kyukyusha', 'きゅうきゅうしゃ', 'ぴーぽー ぴーぽー', '救急車'),
      w('patocar', 'パトカー', 'うーうー'),
      w('truck', 'トラック', 'にもつを はこぶよ'),
    ],
  },
  {
    id: 'body',
    name: 'からだ',
    icon: 'words/kao',
    color: '#F8BBD0',
    words: [
      w('me', 'め', 'よーく みえるね', '目'),
      w('mimi', 'みみ', 'おとが きこえるね', '耳'),
      w('hana', 'はな', 'くんくん においが するね', '鼻'),
      w('kuchi', 'くち', 'もぐもぐ たべるよ', '口'),
      w('ha', 'は', 'しゃかしゃか みがこうね', '歯'),
      w('te', 'て', 'ぱちぱち たたこう', '手'),
      w('ashi', 'あし', 'とことこ あるくよ', '足'),
      w('kao', 'かお', 'にこにこ えがお', '顔'),
      w('shita', 'した', 'べー！', '舌'),
    ],
  },
  {
    id: 'things',
    name: 'みのまわり',
    icon: 'words/kaban',
    color: '#D1C4E9',
    words: [
      w('kutsu', 'くつ', 'おそとで はくよ', '靴'),
      w('boushi', 'ぼうし', 'あたまに かぶるよ', '帽子'),
      w('kutsushita', 'くつした', 'あしに はくよ', '靴下'),
      w('kaban', 'かばん', 'おでかけに もっていくよ', 'カバン'),
      w('hon', 'ほん', 'いっしょに よもうね', '本'),
      w('tokei', 'とけい', 'ちくたく ちくたく', '時計'),
      w('denwa', 'でんわ', 'もしもし', '電話'),
      w('kagi', 'かぎ', 'がちゃがちゃ あけるよ', '鍵'),
      w('kasa', 'かさ', 'あめのひに さすよ', '傘'),
      w('ball', 'ボール', 'ぽーんと けるよ'),
      w('fusen', 'ふうせん', 'ふわふわ うかぶよ', '風船'),
      w('ofuro', 'おふろ', 'ちゃぷちゃぷ きもちいいね', 'お風呂'),
    ],
  },
  {
    id: 'nature',
    name: 'しぜん',
    icon: 'words/ohisama',
    color: '#C8E6C9',
    words: [
      w('ohisama', 'おひさま', 'ぽかぽか あったかいね', 'お日さま'),
      w('tsuki', 'おつきさま', 'よるの おそらに でるよ', 'お月さま'),
      w('hoshi', 'ほし', 'きらきら ひかるよ', '星'),
      w('kumo', 'くも', 'ふわふわ うかんでるね', '雲'),
      w('ame', 'あめ', 'ざーざー ふるよ', '雨'),
      w('yukidaruma', 'ゆきだるま', 'ゆきで つくるよ', '雪だるま'),
      w('niji', 'にじ', 'きれいな いろだね', '虹'),
      w('ohana', 'おはな', 'いいにおい', 'お花'),
      w('ki', 'き', 'おおきく そだつよ', '木'),
      w('happa', 'はっぱ', 'みどりいろだね', '葉っぱ'),
      w('yama', 'やま', 'たかいね', '山'),
      w('umi', 'うみ', 'ざぶーん ひろいね', '海'),
    ],
  },
  {
    id: 'colors',
    name: 'いろ',
    icon: 'ui/palette',
    color: '#F1ECE2', // しろい丸が見えるよう、少し色のついた背景にする
    words: [
      c('aka', 'あか', '#E53935', 'りんごの いろ', '赤', ['words/ringo', 'words/ichigo', 'words/tomato']),
      c('ao', 'あお', '#1E88E5', 'おそらの いろ', '青', ['words/kujira', 'words/umi', 'words/jitensha']),
      c('kiiro', 'きいろ', '#FDD835', 'バナナの いろ', '黄色', ['words/banana', 'words/hiyoko', 'words/corn']),
      c('midori', 'みどり', '#43A047', 'はっぱの いろ', '緑', ['words/happa', 'words/kaeru', 'words/broccoli']),
      c('orange', 'オレンジ', '#FB8C00', 'みかんの いろ', '', ['words/mikan', 'words/ninjin', 'words/kaban']),
      c('pink', 'ピンク', '#F48FB1', 'ももの いろ', '', ['words/momo', 'words/buta', 'words/ohana']),
      c('murasaki', 'むらさき', '#8E24AA', 'ぶどうの いろ', '紫', ['words/budou', 'extra/nasu', 'words/kasa']),
      c('shiro', 'しろ', '#FFFFFF', 'ゆきの いろ', '白', ['words/yukidaruma', 'words/kumo', 'words/gohan']),
      c('kuro', 'くろ', '#212121', 'よるの いろ', '黒', ['extra/karasu', 'words/denwa']),
    ],
  },
];

export const ALL_WORDS = CATEGORIES.flatMap((cat) => cat.words);
