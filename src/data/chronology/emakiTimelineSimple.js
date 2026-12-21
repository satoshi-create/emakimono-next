/**
 * 絵巻物 × 日本史の簡易年表（手動キュレーション）。
 *
 * 詳細版（emakiTimeline.js）は CSV 全行をテーブル化するが、本データは
 * 「歴史の流れ → そこで生まれた絵巻」の因果ストーリーに絞った厳選版。
 * スマホでさくっと関連を追うためのもの。ja/en 両方を手動で更新する。
 *
 * emaki 要素の形式は詳細版と同じ { name, titleen, href }。
 * - href（ハブページ）は常に公開
 * - titleen はビューア公開中のみリンク化し、未公開は「準備中」表示になる
 */
const ja = [
  {
    era: "古代エジプト",
    eraen: "ancient-egypt",
    period: "前1279〜前1213頃",
    periodGroup: "ancient",
    regionTags: ["egypt", "africa"],
    worldEvent:
      "ラメセス2世の治世から新王国時代末期まで、ナイルのほとりで王権と来世観が栄えた時代。",
    catch: "パピルスに死者の書が描かれ、古代の来世観が絵と文字で綴られた時代",
    keywords: ["新王国", "死者の書", "パピルス"],
    entries: [],
  },
  {
    era: "古代ギリシャ",
    eraen: "classical-greece",
    period: "前5〜前4世紀",
    periodGroup: "ancient",
    regionTags: ["greece", "europe"],
    worldEvent:
      "アテネの民主政とペルシア戦争、ソクラテスやプラトンの哲学が花開いた時代。",
    catch: "神話と祭礼の物語が、壺や杯の絵画に描き込まれた時代",
    keywords: ["古典期", "神話画", "赤絵式"],
    entries: [],
  },
  {
    era: "平安",
    eraen: "heiann",
    period: "794〜1191",
    periodGroup: "ancient",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "唐の滅亡（907年）から第1回十字軍（1096年）まで、東アジアとヨーロッパが大きく動いた時代。",
    catch: "貴族の文化が花開き、絵巻物が生まれた時代",
    keywords: ["国風文化", "末法思想", "院政"],
    entries: [
      {
        year: 1052,
        event: "末法の世へ",
        story:
          "1052年を境に「末法」に入るとされ、浄土信仰が流行。死後の世界への不安が、地獄や餓鬼を描く絵巻を生みます。",
        emaki: [
          { name: "地獄草紙（安住院本）", titleen: "jigokusoushi_anzyuin" },
          { name: "地獄草紙（益田家甲本）", titleen: "jigokusoushi_masuda_kou" },
          { name: "餓鬼草紙（河本家本）", titleen: "gakisoushi_kawamoto" },
        ],
      },
      {
        year: 1098,
        event: "源氏物語の絵巻化",
        story:
          "宮廷で愛された物語文学が、絵巻物として美しく描かれます。国風文化の集大成です。",
        emaki: [{ name: "源氏物語絵巻", titleen: "genjimonogatari-emaki-tokugawa" }],
      },
      {
        year: 1124,
        event: "応天門の変を描く",
        story:
          "866年の宮廷の政変を題材に、迫真の筆致で物語る「絵語り」の傑作です。",
        emaki: [{ name: "伴大納言絵詞", titleen: "ban-dainagon-ekotoba_upper" }],
      },
      {
        year: 1140,
        event: "院政期の遊び心",
        story:
          "院政期の洒脱な貴族の空気が、動物を擬人化した戯画を生みます。「日本最古の漫画」とも呼ばれる作品です。",
        emaki: [
          { name: "鳥獣戯画一覧（全4巻）", href: "/hub/chouju-giga" },
          { name: "鳥獣人物戯画（甲巻）", titleen: "Chōjū-jinbutsu-giga_first" },
        ],
      },
      {
        year: 1177,
        event: "年中行事の記録",
        story:
          "宮中の雅やかな行事を、儀式の記録として絵巻に残します。院政期の文化の華やかさを伝えます。",
        emaki: [{ name: "年中行事絵巻", titleen: "annual-events-handscroll_16" }],
      },
    ],
  },
  {
    era: "北宋",
    eraen: "northern-song",
    period: "960〜1127",
    periodGroup: "medieval",
    regionTags: ["china", "east-asia"],
    worldEvent:
      "開封を都に科挙官僚制と都市文化が栄え、画家や職人の技が宮廷に集った時代。",
    catch: "都市の繁華と山水の広がりが、細密な長巻に描かれた時代",
    keywords: ["開封", "山水画", "界画"],
    entries: [],
  },
  {
    era: "ヨーロッパ中世",
    eraen: "medieval",
    period: "1000〜1200頃",
    periodGroup: "medieval",
    regionTags: ["europe"],
    worldEvent:
      "ノルマン・コンクエスト（1066年）と十字軍の時代、修道院が学芸を支えた。",
    catch: "刺繍の物語絵巻が、戦いと王権の記憶を布に紡いだ時代",
    keywords: ["バイユー・タペストリー", "十字軍", "修道院"],
    entries: [],
  },
  {
    era: "鎌倉",
    eraen: "kamakura",
    period: "1192〜1335",
    periodGroup: "medieval",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "チンギス・ハンがモンゴル帝国を築き（1206年）、マルコ・ポーロが東方を旅した時代。",
    catch: "武士の世が始まり、仏教が民衆に広がった時代",
    keywords: ["鎌倉幕府", "武家文化", "民衆仏教"],
    entries: [
      {
        year: 1213,
        event: "日記文学の絵巻化",
        story:
          "貴族の日記文学や、出家した歌人・西行の物語が、絵巻として後世に伝えられます。",
        emaki: [
          { name: "紫式部日記絵巻", titleen: "murasaki-shikibu-nikki-emaki" },
          { name: "西行物語絵巻", titleen: "saigyomonogatariemaki" },
        ],
      },
      {
        year: 1250,
        event: "九相図の成立",
        story:
          "仏教の無常観が、人の死骸の変化を九段階に描く九相図を生みます。観想のための絵巻です。",
        emaki: [
          { name: "九相図一覧（全十場面）", href: "/hub/kusouzu" },
          { name: "九相図巻", titleen: "kusouzumaki" },
        ],
      },
      {
        year: 1293,
        event: "蒙古襲来の記録",
        story:
          "1274・1281の元寇。危機を乗り越えた記憶を、朝廷が記録の絵詞として残します。",
        emaki: [{ name: "蒙古襲来絵詞", titleen: "" }],
      },
      {
        year: 1326,
        event: "市井の職人たち",
        story:
          "都に生きる絵師や男の物語を、軽妙な筆致で活写します。描かれる主役が広がった時代です。",
        emaki: [
          { name: "絵師草紙", titleen: "eshi-no-soshi_tohaku" },
          { name: "直幹申文絵詞", titleen: "naomoto_moushibumi_ekotoba" },
        ],
      },
    ],
  },
  {
    era: "14世紀",
    eraen: "14th-century",
    period: "1300〜1399",
    periodGroup: "medieval",
    regionTags: ["italy", "europe"],
    worldEvent:
      "イタリアの都市国家が栄え、ジョットの没後（1337年）にシエナやフィレンツェで絵画が革新され、黒死病（1347〜1351年）がヨーロッパを襲った時代。",
    catch: "政体の善し悪しを寓意と都市景観で描く、世俗的な政治フレスコが生まれた時代",
    keywords: ["シエナ", "都市国家", "黒死病"],
    entries: [
      {
        year: 1338,
        event: "善政と悪政の寓意および効果",
        story:
          "アンブロジオ・ロレンツェッティがシエナ市庁舎の九人評議会の間に、善政の繁栄と悪政の荒廃を対比するフレスコを描きます。宗教画が主流の時代に、政治と都市の理想を掲げた世俗画の傑作です。",
        emaki: [
          { name: "善政と悪政の寓意および効果", titleen: "allegory_of_good_and_bad_government" },
        ],
      },
    ],
  },
  {
    era: "室町",
    eraen: "muromachi",
    period: "1336〜1572",
    periodGroup: "medieval",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "ルネサンスが花開き（14〜16世紀）、コロンブスがアメリカに到達（1492年）、宗教改革が始まった時代。",
    catch: "禅や水墨画が栄え、戦乱の記憶も絵巻に残った時代",
    keywords: ["南北朝", "禅宗", "水墨画"],
    entries: [
      {
        year: 1347,
        event: "合戦の記憶",
        story:
          "後三年の役（1083〜87）の記憶が、合戦絵巻として描き直され、戦乱の時代に語り継がれます。",
        emaki: [{ name: "後三年合戦絵巻", titleen: "" }],
      },
      {
        year: 1351,
        event: "武士の帰依",
        story:
          "戦乱の世にあって、武士たちの仏教への帰依を描く絵巻が作られます。",
        emaki: [{ name: "慕帰絵詞", titleen: "" }],
      },
      {
        year: 1450,
        event: "九相詩の成立",
        story:
          "九相図に詩を添えた九相詩絵巻が生まれ、絵画と文学が結びつきます。",
        emaki: [{ name: "九相詩絵巻", titleen: "kusoushiemaki" }],
      },
      {
        year: 1485,
        event: "付喪神絵巻の存在",
        story:
          "三条西実隆の『実隆公記』に「付喪神絵」上下を見た記録があり、御伽草子系の付喪神絵巻が室町後期にはすでに存在していたことがわかります。",
        emaki: [{ name: "付喪神絵巻", titleen: "tsukumogami" }],
      },
    ],
  },
  {
    era: "ルネサンス",
    eraen: "renaissance",
    period: "14〜16世紀",
    periodGroup: "earlyModern",
    regionTags: ["italy", "europe"],
    worldEvent:
      "イタリアを中心に古典復興と遠近法が花開き、芸術家が宮廷に招かれた時代。",
    catch: "古典の物語と人間の身体が、遠近法の空間に華開いた時代",
    keywords: ["フィレンツェ", "遠近法", "古典復興"],
    entries: [],
  },
  {
    era: "先コロンブス期メソアメリカ",
    eraen: "mesoamerica",
    period: "16世紀",
    periodGroup: "earlyModern",
    regionTags: ["mesoamerica", "americas"],
    worldEvent:
      "アステカとマヤの都が栄え、スペインの到来で世界が激変した時代。",
    catch: "暦と神々の物語が、蛇腹折りの絵文書に描かれた時代",
    keywords: ["アステカ", "絵文書", "神殿"],
    entries: [],
  },
  {
    era: "安土・桃山",
    eraen: "aduchimomoyama",
    period: "1573〜1602",
    periodGroup: "earlyModern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "シェイクスピアが活躍し、東インド会社が設立された（1600年）、大航海時代の只中。",
    catch: "桃山文化の華やかさが、書と絵が融合した工芸的な絵巻を生んだ時代",
    keywords: ["桃山文化", "茶の湯", "琳派"],
    entries: [
      {
        year: 1602,
        event: "光悦と宗達の合作",
        story:
          "本阿弥光悦の書と俵屋宗達の下絵が融合し、桃山から江戸へつづく工芸美を絵巻で表現します。",
        emaki: [{ name: "鶴図下絵和歌巻", titleen: "tsuruzusitaewakamaki" }],
      },
    ],
  },
  {
    era: "江戸",
    eraen: "edo",
    period: "1603〜1867",
    periodGroup: "earlyModern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "ルイ14世の治世から産業革命、アメリカ独立（1776年）とフランス革命（1789年）を経た時代。",
    catch: "町人の文化が花開き、記録や信仰が絵巻に描かれた時代",
    keywords: ["町人文化", "浮世絵", "九相図の再生"],
    entries: [
      {
        year: 1700,
        event: "九相図の再生",
        story:
          "古典の題材が江戸の仏教画としてよみがえり、檀林皇后や小野小町をモデルに描かれます。",
        emaki: [
          { name: "九相図一覧（全十場面）", href: "/hub/kusouzu" },
          {
            name: "檀林皇后九相観",
            titleen: "nine-stages-of-decay-empress-danrin",
          },
          {
            name: "小野小町九相図",
            titleen: "kusouzu_wellcome_noble_lady",
          },
        ],
      },
      {
        year: 1800,
        event: "江戸の暮らしを描く",
        story:
          "火消しや祭礼、婚礼など、江戸の町の活気が絵巻に記録されます。",
        emaki: [
          { name: "鎮火安心図巻", titleen: "fire-fighting-edo-period" },
          { name: "江戸の華", titleen: "flowers-of-edo" },
          { name: "神田神社祭礼図", titleen: "kanda-shrine-festival-chart" },
          {
            name: "徳川種姫婚礼行列図",
            titleen: "tokugawatanehimegyouretuzu",
          },
          { name: "道成寺絵巻", titleen: "dojoji-emaki-kokkai" },
        ],
      },
      {
        year: 1855,
        event: "安政の大地震",
        story:
          "1855年の大地震の被害を記録した絵巻が作られ、江戸の災害の記憶を伝えます。",
        emaki: [{ name: "安政大地震災禍図巻", titleen: "ansei-edo-earthquake" }],
      },
    ],
  },
  {
    era: "明治",
    eraen: "meiji",
    period: "1868〜1912",
    periodGroup: "modern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "万国博覧会の時代、電灯と蒸気機関車が世界を結び、第一次世界大戦前夜へ向かった時代。",
    catch: "西洋の影響を受けながらも、伝統の絵巻が描き継がれた時代",
    keywords: ["文明開化", "浮世絵の流れ", "近代日本画"],
    entries: [
      {
        year: 1880,
        event: "浮世絵師の九相図",
        story:
          "小林永濯が近世の娼婦をモデルに九相図を描き、江戸の感性を明治に引き継ぎます。",
        emaki: [
          { name: "九相図一覧（全十場面）", href: "/hub/kusouzu" },
          { name: "九相図（小林永濯）", titleen: "kusouzu_kobayasieieitaku" },
        ],
      },
      {
        year: 1890,
        event: "風景と物語の絵巻",
        story:
          "東海道や修羅道など、浮世絵のテーマが絵巻として描き継がれます。",
        emaki: [
          { name: "東海道五十三次絵巻", titleen: "tokaidou" },
          { name: "修羅道絵巻", titleen: "syuradou" },
          { name: "熱国之巻", titleen: "nekkokunomaki" },
        ],
      },
    ],
  },
  {
    era: "昭和",
    eraen: "showa",
    period: "1926〜1989",
    periodGroup: "modern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "戦災と復興を経て高度経済成長へと向かう、世界が激動した時代。",
    catch: "鳥瞰図が都市の姿を記録し、絵巻の伝統が近代に続いた時代",
    keywords: ["鳥瞰図", "復興", "近代"],
    entries: [],
  },
];

const en = [
  {
    era: "Ancient Egypt",
    eraen: "ancient-egypt",
    period: "c. 1279–1213 BCE",
    periodGroup: "ancient",
    regionTags: ["egypt", "africa"],
    worldEvent:
      "From the reign of Ramesses II to the late New Kingdom, royal power and visions of the afterlife flourished along the Nile.",
    catch: "The Book of the Dead was painted on papyrus, recording ancient beliefs about the afterlife in word and image.",
    keywords: ["New Kingdom", "Book of the Dead", "Papyrus"],
    entries: [],
  },
  {
    era: "Classical Greece",
    eraen: "classical-greece",
    period: "5th–4th c. BCE",
    periodGroup: "ancient",
    regionTags: ["greece", "europe"],
    worldEvent:
      "Athenian democracy, the Persian Wars, and the philosophy of Socrates and Plato flourished.",
    catch: "Myths and festival stories were painted onto vessels and cups.",
    keywords: ["Classical period", "Myth painting", "Red-figure"],
    entries: [],
  },
  {
    era: "Heian",
    eraen: "heiann",
    period: "794–1191",
    periodGroup: "ancient",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "From the fall of Tang China (907) to the First Crusade (1096), East Asia and Europe were both transformed.",
    catch: "The age when aristocratic culture blossomed and emaki were born",
    keywords: ["National culture", "Mappō", "Insei (cloistered rule)"],
    entries: [
      {
        year: 1052,
        event: "The arrival of the Final Dharma",
        story:
          "The year 1052 was seen as the start of the Final Dharma (mappō), and Pure Land faith spread. Anxiety about the afterlife gave rise to scrolls depicting hell and hungry ghosts.",
        emaki: [
          { name: "Jigokusōshi (Anji-in)", titleen: "jigokusoushi_anzyuin" },
          { name: "Jigokusōshi (Masuda)", titleen: "jigokusoushi_masuda_kou" },
          { name: "Gakisōshi (Kawamoto)", titleen: "gakisoushi_kawamoto" },
        ],
      },
      {
        year: 1098,
        event: "The Tale of Genji in pictures",
        story:
          "Courtly tales such as The Tale of Genji were lovingly transcribed into painted scrolls—the culmination of national culture.",
        emaki: [{ name: "Genji Monogatari Emaki", titleen: "genjimonogatari-emaki-tokugawa" }],
      },
      {
        year: 1124,
        event: "The Ōtemmon Incident depicted",
        story:
          "A masterpiece of pictorial storytelling that dramatizes the court intrigue of the Ōtemmon Incident (866).",
        emaki: [{ name: "Ban Dainagon Ekotoba", titleen: "ban-dainagon-ekotoba_upper" }],
      },
      {
        year: 1140,
        event: "Satirical play in the insei age",
        story:
          "The elegant wit of aristocratic society produced caricatures of animals behaving like humans—often called Japan's oldest manga.",
        emaki: [
          { name: "Chōjū-jinbutsu-giga (all 4 scrolls)", href: "/hub/chouju-giga" },
          { name: "Chōjū-jinbutsu-giga (Kō)", titleen: "Chōjū-jinbutsu-giga_first" },
        ],
      },
      {
        year: 1177,
        event: "Recording annual court events",
        story:
          "The refined ceremonies of the court were preserved as painted records, showing the splendor of the insei age.",
        emaki: [{ name: "Nenchū Gyōji Emaki", titleen: "annual-events-handscroll_16" }],
      },
    ],
  },
  {
    era: "Northern Song",
    eraen: "northern-song",
    period: "960–1127",
    periodGroup: "medieval",
    regionTags: ["china", "east-asia"],
    worldEvent:
      "With Kaifeng as its capital, a meritocratic bureaucracy and urban culture flourished and painters gathered at court.",
    catch: "Urban bustle and panoramic landscapes were painted in finely detailed handscrolls.",
    keywords: ["Kaifeng", "Landscape painting", "Architectural painting"],
    entries: [],
  },
  {
    era: "Medieval Europe",
    eraen: "medieval",
    period: "c. 1000–1200",
    periodGroup: "medieval",
    regionTags: ["europe"],
    worldEvent:
      "The Norman Conquest (1066) and the Crusades, while monasteries sustained learning and the arts.",
    catch: "Narrative embroidery recorded battles and royal power on cloth.",
    keywords: ["Bayeux Tapestry", "Crusades", "Monasteries"],
    entries: [],
  },
  {
    era: "Kamakura",
    eraen: "kamakura",
    period: "1192–1335",
    periodGroup: "medieval",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "Genghis Khan founded the Mongol Empire (1206) and Marco Polo travelled to the East.",
    catch: "The rise of the warrior class and the spread of Buddhism to the people",
    keywords: ["Kamakura shogunate", "Warrior culture", "Popular Buddhism"],
    entries: [
      {
        year: 1213,
        event: "Diaries become scrolls",
        story:
          "Court diaries and the tale of the priest-poet Saigyō were turned into emaki and passed down.",
        emaki: [
          { name: "Murasaki Shikibu Nikki Emaki", titleen: "murasaki-shikibu-nikki-emaki" },
          { name: "Saigyō Monogatari Emaki", titleen: "saigyomonogatariemaki" },
        ],
      },
      {
        year: 1250,
        event: "The kusōzu begin",
        story:
          "The Buddhist idea of impermanence produced kusōzu—scrolls depicting a body's decay in nine stages, made for contemplation.",
        emaki: [
          { name: "Kusōzu (all ten stages)", href: "/hub/kusouzu" },
          { name: "Kusōzu Maki", titleen: "kusouzumaki" },
        ],
      },
      {
        year: 1293,
        event: "Remembering the Mongol invasions",
        story:
          "After the invasions of 1274 and 1281, the court preserved the memory of the crisis in painted records.",
        emaki: [{ name: "Mōko Shūrai Ekotoba", titleen: "" }],
      },
      {
        year: 1326,
        event: "City folk on scroll",
        story:
          "The lives of a painter and a townsman in the capital were depicted with wit—the subjects of emaki expanded.",
        emaki: [
          { name: "Eshi no Sōshi", titleen: "eshi-no-soshi_tohaku" },
          { name: "Naomoto Moshibumi Ekotoba", titleen: "naomoto_moushibumi_ekotoba" },
        ],
      },
    ],
  },
  {
    era: "14th Century",
    eraen: "14th-century",
    period: "1300–1399",
    periodGroup: "medieval",
    regionTags: ["italy", "europe"],
    worldEvent:
      "Italian city-states flourished, painting was transformed in Siena and Florence after Giotto's death (1337), and the Black Death swept Europe (1347–1351).",
    catch: "Civic frescoes of good and bad government, blending allegory and cityscape, emerged in an age of urban politics.",
    keywords: ["Siena", "City-states", "Black Death"],
    entries: [
      {
        year: 1338,
        event: "The Allegory of Good and Bad Government",
        story:
          "Ambrogio Lorenzetti painted frescoes in the Sala dei Nove of Siena's Palazzo Pubblico, contrasting the prosperity of good government with the ruin of bad government. In an age dominated by religious art, it was a rare secular masterpiece on civic ideals.",
        emaki: [
          { name: "The Allegory of Good and Bad Government", titleen: "allegory_of_good_and_bad_government" },
        ],
      },
    ],
  },
  {
    era: "Muromachi",
    eraen: "muromachi",
    period: "1336–1572",
    periodGroup: "medieval",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "The Renaissance flourished (14th–16th c.), Columbus reached the Americas (1492), and the Reformation began.",
    catch: "Zen culture flourished while memories of war remained on scrolls",
    keywords: ["Northern & Southern courts", "Zen Buddhism", "Ink painting"],
    entries: [
      {
        year: 1347,
        event: "Memories of battle",
        story:
          "The Gosannen War (1083–87) was retold as a battle scroll, kept alive through an age of war.",
        emaki: [{ name: "Gosannen Kassen Emaki", titleen: "" }],
      },
      {
        year: 1351,
        event: "Warriors turning to faith",
        story:
          "In turbulent times, scrolls were made depicting warriors' devotion to Buddhism.",
        emaki: [{ name: "Boki Ekotoba", titleen: "" }],
      },
      {
        year: 1450,
        event: "Kusōshi scrolls",
        story:
          "The kusōzu gained accompanying poems, giving rise to kusōshi scrolls that unite painting and literature.",
        emaki: [{ name: "Kusōshi Emaki", titleen: "kusoushiemaki" }],
      },
      {
        year: 1485,
        event: "Tsukumogami scrolls attested",
        story:
          "Sanjonishi Sanetaka's diary (1485) records viewing a two-scroll Tsukumogami painting, showing that otogizoshi-style Tsukumogami scrolls already existed in the late Muromachi period.",
        emaki: [{ name: "Tsukumogami Emaki", titleen: "tsukumogami" }],
      },
    ],
  },
  {
    era: "Renaissance",
    eraen: "renaissance",
    period: "14th–16th c.",
    periodGroup: "earlyModern",
    regionTags: ["italy", "europe"],
    worldEvent:
      "Centered on Italy, the revival of antiquity and linear perspective flourished, and artists were invited to courts.",
    catch: "Classical stories and the human body bloomed in perspectival space.",
    keywords: ["Florence", "Perspective", "Classical revival"],
    entries: [],
  },
  {
    era: "Pre-Columbian Mesoamerica",
    eraen: "mesoamerica",
    period: "16th century",
    periodGroup: "earlyModern",
    regionTags: ["mesoamerica", "americas"],
    worldEvent:
      "Aztec and Maya cities flourished before the Spanish arrival transformed the world.",
    catch: "Calendars and stories of the gods were painted in screenfold codices.",
    keywords: ["Aztec", "Codex", "Temple"],
    entries: [],
  },
  {
    era: "Azuchi–Momoyama",
    eraen: "aduchimomoyama",
    period: "1573–1602",
    periodGroup: "earlyModern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "Shakespeare was writing and the East India Company was founded (1600), in the midst of the Age of Discovery.",
    catch: "The splendor of Momoyama culture gave rise to craft-like scrolls blending calligraphy and painting",
    keywords: ["Momoyama culture", "Tea ceremony", "Rinpa"],
    entries: [
      {
        year: 1602,
        event: "Kōetsu & Sōtatsu",
        story:
          "Hon'ami Kōetsu's calligraphy and Tawaraya Sōtatsu's underdrawing come together, expressing the decorative beauty that would continue from Momoyama into Edo.",
        emaki: [{ name: "Tsuru no Shita-e Waka Kan", titleen: "tsuruzusitaewakamaki" }],
      },
    ],
  },
  {
    era: "Edo",
    eraen: "edo",
    period: "1603–1867",
    periodGroup: "earlyModern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "From Louis XIV's reign through the Industrial Revolution, the American Revolution (1776) and the French Revolution (1789).",
    catch: "Town culture flourished, and records and faith were painted onto scrolls",
    keywords: ["Town culture", "Ukiyo-e", "Kusōzu revival"],
    entries: [
      {
        year: 1700,
        event: "Kusōzu revival",
        story:
          "Classical themes were reborn as Edo-period Buddhist paintings, modeled on Danrin Kōgō and Ono no Komachi.",
        emaki: [
          { name: "Kusōzu (all ten stages)", href: "/hub/kusouzu" },
          { name: "Danrin Kōgō Kusōkan", titleen: "nine-stages-of-decay-empress-danrin" },
          { name: "Ono no Komachi Kusōzu", titleen: "kusouzu_wellcome_noble_lady" },
        ],
      },
      {
        year: 1800,
        event: "Daily life in Edo",
        story:
          "Fire brigades, festivals, and wedding processions—the vitality of the city was recorded in scrolls.",
        emaki: [
          { name: "Chinka Anshin Zukan", titleen: "fire-fighting-edo-period" },
          { name: "Edo no Hana", titleen: "flowers-of-edo" },
          { name: "Kanda Festival", titleen: "kanda-shrine-festival-chart" },
          { name: "Tokugawa Tane-hime Bridal Procession", titleen: "tokugawatanehimegyouretuzu" },
          { name: "Dōjōji Emaki", titleen: "dojoji-emaki-kokkai" },
        ],
      },
      {
        year: 1855,
        event: "The Ansei earthquake",
        story:
          "A scroll recording the damage of the great earthquake of 1855 preserves the city's memory of disaster.",
        emaki: [{ name: "Ansei Earthquake Scroll", titleen: "ansei-edo-earthquake" }],
      },
    ],
  },
  {
    era: "Meiji",
    eraen: "meiji",
    period: "1868–1912",
    periodGroup: "modern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "The age of world's fairs, electric light and steam railways, moving toward the eve of the First World War.",
    catch: "While absorbing Western influence, the tradition of emaki was carried on",
    keywords: ["Civilization & Enlightenment", "Ukiyo-e legacy", "Modern painting"],
    entries: [
      {
        year: 1880,
        event: "A ukiyo-e artist's kusōzu",
        story:
          "Kobayashi Eitaku painted a kusōzu modeled on a modern courtesan, carrying Edo sensibilities into Meiji.",
        emaki: [
          { name: "Kusōzu (all ten stages)", href: "/hub/kusouzu" },
          { name: "Kusōzu (Kobayashi Eitaku)", titleen: "kusouzu_kobayasieieitaku" },
        ],
      },
      {
        year: 1890,
        event: "Landscapes and tales",
        story:
          "Themes of ukiyo-e—the Tōkaidō road and the realm of suffering—were painted onto scrolls for a new age.",
        emaki: [
          { name: "Tōkaidō Fifty-three Stations", titleen: "tokaidou" },
          { name: "Shuradō Emaki", titleen: "syuradou" },
          { name: "Nekkoku no Maki", titleen: "nekkokunomaki" },
        ],
      },
    ],
  },
  {
    era: "Shōwa",
    eraen: "showa",
    period: "1926–1989",
    periodGroup: "modern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "An age of upheaval, from war and reconstruction to rapid economic growth.",
    catch: "Bird's-eye views recorded the city while the emaki tradition carried into modern times.",
    keywords: ["Bird's-eye view", "Reconstruction", "Modern era"],
    entries: [],
  },
];

const zhHans = [
  {
    era: "古埃及",
    eraen: "ancient-egypt",
    period: "约公元前1279–前1213",
    periodGroup: "ancient",
    regionTags: ["egypt", "africa"],
    worldEvent:
      "从拉美西斯二世统治到新王国末期，王权与来世观沿尼罗河两岸繁盛。",
    catch: "《死者之书》被绘于纸草之上，以图文记录古埃及的来世信仰。",
    keywords: ["新王国", "死者之书", "纸草"],
    entries: [],
  },
  {
    era: "古希腊",
    eraen: "classical-greece",
    period: "公元前5–前4世纪",
    periodGroup: "ancient",
    regionTags: ["greece", "europe"],
    worldEvent:
      "雅典民主、波希战争以及苏格拉底与柏拉图的哲学竞相绽放。",
    catch: "神话与祭典故事被描绘在陶壶与酒杯之上。",
    keywords: ["古典时期", "神话绘画", "红绘式"],
    entries: [],
  },
  {
    era: "平安",
    eraen: "heiann",
    period: "794–1191",
    periodGroup: "ancient",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "从唐朝灭亡（907年）到第一次十字军东征（1096年），东亚与欧洲都经历了巨大变动。",
    catch: "贵族文化繁盛、绘卷物诞生的时代",
    keywords: ["国风文化", "末法思想", "院政"],
    entries: [
      {
        year: 1052,
        event: "步入末法之世",
        story:
          "1052年被视为进入“末法”之年，净土信仰随之盛行。对死后世界的不安催生了描绘地狱与饿鬼的绘卷。",
        emaki: [
          { name: "地狱草纸（安住院本）", titleen: "jigokusoushi_anzyuin" },
          { name: "地狱草纸（益田家甲本）", titleen: "jigokusoushi_masuda_kou" },
          { name: "饿鬼草纸（河本家本）", titleen: "gakisoushi_kawamoto" },
        ],
      },
      {
        year: 1098,
        event: "《源氏物语》绘卷化",
        story:
          "深受宫廷喜爱的物语文学被精心绘制成绘卷，堪称国风文化的集大成之作。",
        emaki: [{ name: "源氏物语绘卷", titleen: "genjimonogatari-emaki-tokugawa" }],
      },
      {
        year: 1124,
        event: "描绘应天门之变",
        story:
          "以866年宫廷政变为题材，以扣人心弦的笔触讲述故事的“绘语”杰作。",
        emaki: [{ name: "伴大纳言绘词", titleen: "ban-dainagon-ekotoba_upper" }],
      },
      {
        year: 1140,
        event: "院政时期的诙谐情趣",
        story:
          "院政时期贵族洒脱诙谐的风气催生了将动物拟人化的戏画，亦被誉为“日本最古老的漫画”。",
        emaki: [
          { name: "鸟兽戏画一览（全4卷）", href: "/hub/chouju-giga" },
          { name: "鸟兽人物戏画（甲卷）", titleen: "Chōjū-jinbutsu-giga_first" },
        ],
      },
      {
        year: 1177,
        event: "宫廷年中行事的记录",
        story:
          "将宫中典雅的仪式作为记录留存于绘卷之中，展现了院政时期的文化繁华。",
        emaki: [{ name: "年中行事绘卷", titleen: "annual-events-handscroll_16" }],
      },
    ],
  },
  {
    era: "北宋",
    eraen: "northern-song",
    period: "960–1127",
    periodGroup: "medieval",
    regionTags: ["china", "east-asia"],
    worldEvent:
      "以开封为都，科举官僚制与城市文化繁荣，画师汇聚宫廷。",
    catch: "都市繁华与山水全景被绘入精细的长卷。",
    keywords: ["开封", "山水画", "界画"],
    entries: [],
  },
  {
    era: "欧洲中世纪",
    eraen: "medieval",
    period: "约1000–1200",
    periodGroup: "medieval",
    regionTags: ["europe"],
    worldEvent:
      "诺曼征服（1066年）与十字军东征的时代，修道院支撑着学术与艺术。",
    catch: "叙事性刺绣将战争与王权的记忆织入布面。",
    keywords: ["贝叶挂毯", "十字军", "修道院"],
    entries: [],
  },
  {
    era: "镰仓",
    eraen: "kamakura",
    period: "1192–1335",
    periodGroup: "medieval",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "成吉思汗建立蒙古帝国（1206年），马可·波罗东游的时代。",
    catch: "武士时代开启、佛教向民众普及的时代",
    keywords: ["镰仓幕府", "武家文化", "民众佛教"],
    entries: [
      {
        year: 1213,
        event: "日记文学的绘卷化",
        story:
          "贵族日记文学以及出家歌人西行的故事被制成绘卷，流传后世。",
        emaki: [
          { name: "紫式部日记绘卷", titleen: "murasaki-shikibu-nikki-emaki" },
          { name: "西行物语绘卷", titleen: "saigyomonogatariemaki" },
        ],
      },
      {
        year: 1250,
        event: "九相图的成立",
        story:
          "佛教的无常观催生了分九个阶段描绘人死后遗体变化的九相图，作为观想修行的绘卷。",
        emaki: [
          { name: "九相图一览（全十场面）", href: "/hub/kusouzu" },
          { name: "九相图卷", titleen: "kusouzumaki" },
        ],
      },
      {
        year: 1293,
        event: "蒙古袭来的记录",
        story:
          "1274年与1281年元军来袭后，朝廷将渡过危机的记忆留存为纪实绘词。",
        emaki: [{ name: "蒙古袭来绘词", titleen: "" }],
      },
      {
        year: 1326,
        event: "市井百态与画师",
        story:
          "以轻妙的笔触生动描绘京都画师与市井男子的故事，绘卷的主角由此走向民间。",
        emaki: [
          { name: "绘师草纸", titleen: "eshi-no-soshi_tohaku" },
          { name: "直干申文绘词", titleen: "naomoto_moushibumi_ekotoba" },
        ],
      },
    ],
  },
  {
    era: "14世纪",
    eraen: "14th-century",
    period: "1300–1399",
    periodGroup: "medieval",
    regionTags: ["italy", "europe"],
    worldEvent:
      "意大利城邦繁荣，乔托去世（1337年）后锡耶纳与佛罗伦萨的绘画继续革新，黑死病（1347–1351年）席卷欧洲。",
    catch: "以寓意与城市景观描绘政体善恶的政治性湿壁画诞生的时代。",
    keywords: ["锡耶纳", "城邦", "黑死病"],
    entries: [
      {
        year: 1338,
        event: "善政与恶政的寓意及其效果",
        story:
          "安布罗焦·洛伦采蒂在锡耶纳市政厅九人议事厅绘制湿壁画，将善政带来的繁荣与恶政造成的荒废相对照。在宗教画占主导的时代，这是一件歌颂城市政治理想的罕见世俗杰作。",
        emaki: [
          { name: "善政与恶政的寓意及其效果", titleen: "allegory_of_good_and_bad_government" },
        ],
      },
    ],
  },
  {
    era: "室町",
    eraen: "muromachi",
    period: "1336–1572",
    periodGroup: "medieval",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "文艺复兴（14—16世纪）繁荣，哥伦布到达美洲（1492年），宗教改革兴起。",
    catch: "禅宗与水墨画兴盛、战乱记忆亦留于绘卷的时代",
    keywords: ["南北朝", "禅宗", "水墨画"],
    entries: [
      {
        year: 1347,
        event: "合战的记忆",
        story:
          "后三年之役（1083–87）的记忆被重绘为合战绘卷，在战乱年代代代相传。",
        emaki: [{ name: "后三年合战绘卷", titleen: "" }],
      },
      {
        year: 1351,
        event: "武士的皈依",
        story:
          "在动荡的乱世之中，诞生了描绘武士虔诚皈依佛教的绘卷。",
        emaki: [{ name: "慕归绘词", titleen: "" }],
      },
      {
        year: 1450,
        event: "九相诗绘卷的成立",
        story:
          "在九相图中配以汉诗与和歌的九相诗绘卷诞生，使绘画与文学紧密结合。",
        emaki: [{ name: "九相诗绘卷", titleen: "kusoushiemaki" }],
      },
      {
        year: 1485,
        event: "付丧神绘卷的记载",
        story:
          "三条西实隆的《实隆公记》记载曾观赏《付丧神绘》上下卷，可见御伽草子系的付丧神绘卷在室町后期已然存在。",
        emaki: [{ name: "付丧神绘卷", titleen: "tsukumogami" }],
      },
    ],
  },
  {
    era: "文艺复兴",
    eraen: "renaissance",
    period: "14–16世纪",
    periodGroup: "earlyModern",
    regionTags: ["italy", "europe"],
    worldEvent:
      "以意大利为中心，古典复兴与透视法兴盛，艺术家受召入宫廷。",
    catch: "古典故事与人体在透视空间中绽放光彩。",
    keywords: ["佛罗伦萨", "透视法", "古典复兴"],
    entries: [],
  },
  {
    era: "前哥伦布时期中美洲",
    eraen: "mesoamerica",
    period: "16世纪",
    periodGroup: "earlyModern",
    regionTags: ["mesoamerica", "americas"],
    worldEvent:
      "阿兹特克与玛雅城邦繁荣之时，西班牙人的到来使世界剧变。",
    catch: "历法与诸神故事被描绘在折屏式绘文书中。",
    keywords: ["阿兹特克", "绘文书", "神庙"],
    entries: [],
  },
  {
    era: "安土·桃山",
    eraen: "aduchimomoyama",
    period: "1573–1602",
    periodGroup: "earlyModern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "莎士比亚创作正盛，东印度公司成立（1600年），大航海时代方兴未艾。",
    catch: "桃山文化的华美催生出书画融合的工艺美绘卷",
    keywords: ["桃山文化", "茶道", "琳派"],
    entries: [
      {
        year: 1602,
        event: "光悦与宗达的合璧",
        story:
          "本阿弥光悦的书法与俵屋宗达的底绘完美融合，以绘卷展现出延续至江户时代的装饰工艺之美。",
        emaki: [{ name: "鹤图下绘和歌卷", titleen: "tsuruzusitaewakamaki" }],
      },
    ],
  },
  {
    era: "江户",
    eraen: "edo",
    period: "1603–1867",
    periodGroup: "earlyModern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "从路易十四统治到工业革命，经历美国独立（1776年）与法国大革命（1789年）的时代。",
    catch: "町人文化百花齐放、生活记录与信仰入画的时代",
    keywords: ["町人文化", "浮世绘", "九相图复兴"],
    entries: [
      {
        year: 1700,
        event: "九相图的复兴",
        story:
          "古典题材作为江户佛教绘画重新焕发生机，以檀林皇后与小野小町为原型创作。",
        emaki: [
          { name: "九相图一览（全十场面）", href: "/hub/kusouzu" },
          { name: "檀林皇后九相观", titleen: "nine-stages-of-decay-empress-danrin" },
          { name: "小野小町九相图", titleen: "kusouzu_wellcome_noble_lady" },
        ],
      },
      {
        year: 1800,
        event: "描绘江户市井生活",
        story:
          "消防队、祭典游行与婚礼队列——江户都市的蓬勃活力被悉数记录于绘卷之中。",
        emaki: [
          { name: "镇火安心图卷", titleen: "fire-fighting-edo-period" },
          { name: "江户之华", titleen: "flowers-of-edo" },
          { name: "神田神社祭礼图", titleen: "kanda-shrine-festival-chart" },
          { name: "德川种姬婚礼行列图", titleen: "tokugawatanehimegyouretuzu" },
          { name: "道成寺绘卷", titleen: "dojoji-emaki-kokkai" },
        ],
      },
      {
        year: 1855,
        event: "安政大地震",
        story:
          "记录1855年江户大地震灾情的绘卷问世，保存了都市防灾与灾难的历史记忆。",
        emaki: [{ name: "安政大地震灾祸图卷", titleen: "ansei-edo-earthquake" }],
      },
    ],
  },
  {
    era: "明治",
    eraen: "meiji",
    period: "1868–1912",
    periodGroup: "modern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "万国博览会、电灯与蒸汽机车连接世界的时代，正走向第一次世界大战前夜。",
    catch: "吸收西方影响的同时，传统绘卷依然薪火相传",
    keywords: ["文明开化", "浮世绘脉络", "近代日本画"],
    entries: [
      {
        year: 1880,
        event: "浮世绘画师的九相图",
        story:
          "小林永濯以近世游女为模特绘制九相图，将江户的审美情感延续至明治时代。",
        emaki: [
          { name: "九相图一览（全十场面）", href: "/hub/kusouzu" },
          { name: "九相图（小林永濯）", titleen: "kusouzu_kobayasieieitaku" },
        ],
      },
      {
        year: 1890,
        event: "风景与故事绘卷",
        story:
          "东海道、修罗道等浮世绘经典主题继续以绘卷形式绘制传承。",
        emaki: [
          { name: "东海道五十三次绘卷", titleen: "tokaidou" },
          { name: "修罗道绘卷", titleen: "syuradou" },
          { name: "热国之卷", titleen: "nekkokunomaki" },
        ],
      },
    ],
  },
  {
    era: "昭和",
    eraen: "showa",
    period: "1926–1989",
    periodGroup: "modern",
    regionTags: ["japan", "east-asia"],
    worldEvent: "经历战乱与复兴走向高速经济增长的激荡时代。",
    catch: "鸟瞰图记录城市风貌，绘卷传统延续至近代。",
    keywords: ["鸟瞰图", "复兴", "近代"],
    entries: [],
  },
];

const fr = [
  {
    era: "Égypte antique",
    eraen: "ancient-egypt",
    period: "v. 1279–1213 av. J.-C.",
    periodGroup: "ancient",
    regionTags: ["egypt", "africa"],
    worldEvent:
      "Du règne de Ramsès II à la fin du Nouvel Empire, le pouvoir royal et la vision de l’au-delà fleurissent sur les rives du Nil.",
    catch:
      "Le Livre des morts est peint sur papyrus, consignant en images et en signes les croyances sur l’au-delà.",
    keywords: ["Nouvel Empire", "Livre des morts", "Papyrus"],
    entries: [],
  },
  {
    era: "Grèce antique",
    eraen: "classical-greece",
    period: "Ve–IVe s. av. J.-C.",
    periodGroup: "ancient",
    regionTags: ["greece", "europe"],
    worldEvent:
      "La démocratie athénienne, les guerres médiques et la philosophie de Socrate et Platon s’épanouissent.",
    catch: "Les mythes et les fêtes sont peints sur les vases et les coupes.",
    keywords: ["Époque classique", "Peinture mythologique", "Figures rouges"],
    entries: [],
  },
  {
    era: "Heian",
    eraen: "heiann",
    period: "794–1191",
    periodGroup: "ancient",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "De la chute des Tang (907) à la première croisade (1096), l’Asie orientale et l’Europe connurent de grands bouleversements.",
    catch: "L’époque où la culture aristocratique s’épanouit et où naquirent les emaki",
    keywords: ["Culture nationale (Kokufū)", "Mappō", "Insei (gouvernement retiré)"],
    entries: [
      {
        year: 1052,
        event: "L’entrée dans l’ère de la Fin de la Loi",
        story:
          "L’année 1052 fut perçue comme le début de l’ère de la Fin de la Loi (mappō), favorisant l’essor de la foi de la Terre Pure. L’angoisse de l’au-delà donna naissance aux rouleaux des enfers et des esprits affamés.",
        emaki: [
          { name: "Jigokusōshi (Anji-in)", titleen: "jigokusoushi_anzyuin" },
          { name: "Jigokusōshi (Masuda)", titleen: "jigokusoushi_masuda_kou" },
          { name: "Gakisōshi (Kawamoto)", titleen: "gakisoushi_kawamoto" },
        ],
      },
      {
        year: 1098,
        event: "Le Dit du Genji mis en images",
        story:
          "Les récits littéraires prisés à la cour furent transposés en somptueux rouleaux peints — apogée de la culture nationale.",
        emaki: [{ name: "Genji Monogatari Emaki", titleen: "genjimonogatari-emaki-tokugawa" }],
      },
      {
        year: 1124,
        event: "La conspiration de la porte Ōtenmon",
        story:
          "Un chef-d’œuvre de narration picturale mettant en scène avec intensité l’intrigue de cour de 866.",
        emaki: [{ name: "Ban Dainagon Ekotoba", titleen: "ban-dainagon-ekotoba_upper" }],
      },
      {
        year: 1140,
        event: "L’esprit ludique de l’époque Insei",
        story:
          "L’humour raffiné de l’aristocratie inspira des caricatures d’animaux anthropomorphes — souvent considérées comme les plus anciens mangas du Japon.",
        emaki: [
          { name: "Chōjū-jinbutsu-giga (les 4 rouleaux)", href: "/hub/chouju-giga" },
          { name: "Chōjū-jinbutsu-giga (rouleau Kō)", titleen: "Chōjū-jinbutsu-giga_first" },
        ],
      },
      {
        year: 1177,
        event: "Chronique des cérémonies annuelles",
        story:
          "Les rites élégants de la cour impériale furent consignés en peinture, témoignant du faste de l’époque Insei.",
        emaki: [{ name: "Nenchū Gyōji Emaki", titleen: "annual-events-handscroll_16" }],
      },
    ],
  },
  {
    era: "Kamakura",
    eraen: "kamakura",
    period: "1192–1335",
    periodGroup: "medieval",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "Gengis Khan fonde l’Empire mongol (1206) et Marco Polo voyage vers l’Orient.",
    catch: "L’avènement des guerriers et la diffusion du bouddhisme auprès du peuple",
    keywords: ["Shogunat de Kamakura", "Culture guerrière", "Bouddhisme populaire"],
    entries: [
      {
        year: 1213,
        event: "Les journaux intimes deviennent rouleaux",
        story:
          "Les journaux de dames de cour et la vie du moine-poète Saigyō furent illustrés et transmis à la postérité.",
        emaki: [
          { name: "Murasaki Shikibu Nikki Emaki", titleen: "murasaki-shikibu-nikki-emaki" },
          { name: "Saigyō Monogatari Emaki", titleen: "saigyomonogatariemaki" },
        ],
      },
    ],
  },
  {
    era: "Song du Nord",
    eraen: "northern-song",
    period: "960–1127",
    periodGroup: "medieval",
    regionTags: ["china", "east-asia"],
    worldEvent:
      "Avec Kaifeng pour capitale, une bureaucratie méritocratique et une culture urbaine prospèrent et les peintres affluent à la cour.",
    catch:
      "L’effervescence urbaine et les paysages se déploient en longs rouleaux minutieux.",
    keywords: ["Kaifeng", "Paysage", "Peinture d’architecture"],
    entries: [],
  },
  {
    era: "Moyen Âge européen",
    eraen: "medieval",
    period: "v. 1000–1200",
    periodGroup: "medieval",
    regionTags: ["europe"],
    worldEvent:
      "La conquête normande (1066) et les croisades, tandis que les monastères soutiennent les arts et le savoir.",
    catch: "Une broderie narrative fixe sur toile les batailles et la royauté.",
    keywords: ["Tapisserie de Bayeux", "Croisades", "Monastères"],
    entries: [],
  },
  {
    era: "XIVe siècle",
    eraen: "14th-century",
    period: "1300–1399",
    periodGroup: "medieval",
    regionTags: ["italy", "europe"],
    worldEvent:
      "Les cités-États italiennes s’épanouissent, la peinture se renouvelle à Sienne et Florence après la mort de Giotto (1337), et la peste noire ravage l’Europe (1347–1351).",
    catch:
      "Des fresques civiques sur le bon et le mauvais gouvernement, mêlant allégorie et paysage urbain, voient le jour.",
    keywords: ["Sienne", "Cités-États", "Peste noire"],
    entries: [
      {
        year: 1338,
        event: "Allégorie et Effets du Bon et du Mauvais Gouvernement",
        story:
          "Ambrogio Lorenzetti peint dans la Sala dei Nove du Palazzo Pubblico de Sienne des fresques opposant la prospérité du bon gouvernement à la ruine du mauvais. En un temps dominé par l’art religieux, c’est un chef-d’œuvre profane rare consacré aux idéaux civiques.",
        emaki: [
          { name: "Allégorie et Effets du Bon et du Mauvais Gouvernement", titleen: "allegory_of_good_and_bad_government" },
        ],
      },
    ],
  },
  {
    era: "Muromachi",
    eraen: "muromachi",
    period: "1336–1572",
    periodGroup: "medieval",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "La Renaissance fleurit (XIVe–XVIe s.), Colomb atteint l’Amérique (1492) et la Réforme commence.",
    catch:
      "La culture zen prospère tandis que la mémoire des guerres demeure sur les rouleaux.",
    keywords: ["Cours du Nord et du Sud", "Bouddhisme zen", "Peinture à l’encre"],
    entries: [
      {
        year: 1347,
        event: "Mémoires de bataille",
        story:
          "La guerre de Gosannen (1083–87) est racontée à nouveau dans un rouleau de bataille, transmise en temps de guerre.",
        emaki: [{ name: "Gosannen Kassen Emaki", titleen: "" }],
      },
      {
        year: 1351,
        event: "La dévotion des guerriers",
        story:
          "En des temps troublés, des rouleaux dépeignent la foi des samouraïs envers le bouddhisme.",
        emaki: [{ name: "Boki Ekotoba", titleen: "" }],
      },
      {
        year: 1450,
        event: "Les rouleaux poétiques kusōshi",
        story:
          "Les poèmes s’ajoutent au kusōzu, donnant naissance aux rouleaux kusōshi qui unissent peinture et littérature.",
        emaki: [{ name: "Kusōshi Emaki", titleen: "kusoushiemaki" }],
      },
      {
        year: 1485,
        event: "Attestation des rouleaux Tsukumogami",
        story:
          "Le journal de Sanjōnishi Sanetaka (1485) mentionne la vision d’une œuvre en deux rouleaux sur les tsukumogami, montrant leur existence dès la fin de Muromachi.",
        emaki: [{ name: "Tsukumogami Emaki", titleen: "tsukumogami" }],
      },
    ],
  },
  {
    era: "Renaissance",
    eraen: "renaissance",
    period: "XIVe–XVIe s.",
    periodGroup: "earlyModern",
    regionTags: ["italy", "europe"],
    worldEvent:
      "Centrée sur l’Italie, la redécouverte de l’Antiquité et la perspective linéaire s’épanouissent et les artistes sont appelés à la cour.",
    catch:
      "Récits antiques et corps humain s’épanouissent dans l’espace perspectif.",
    keywords: ["Florence", "Perspective", "Renouveau antique"],
    entries: [],
  },
  {
    era: "Mésoamérique précolombienne",
    eraen: "mesoamerica",
    period: "XVIe s.",
    periodGroup: "earlyModern",
    regionTags: ["mesoamerica", "americas"],
    worldEvent:
      "Les cités aztèques et mayas prospèrent avant que l’arrivée des Espagnols ne bouleverse le monde.",
    catch:
      "Calendriers et récits des dieux sont peints dans des codex en accordéon.",
    keywords: ["Aztèques", "Codex", "Temple"],
    entries: [],
  },
  {
    era: "Azuchi–Momoyama",
    eraen: "aduchimomoyama",
    period: "1573–1602",
    periodGroup: "earlyModern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "Shakespeare écrit et la Compagnie des Indes orientales est fondée (1600), en pleine ère des Grandes Découvertes.",
    catch: "Le faste de Momoyama engendra des rouleaux décoratifs unissant calligraphie et peinture",
    keywords: ["Culture Momoyama", "Cérémonie du thé", "École Rinpa"],
    entries: [
      {
        year: 1602,
        event: "Collaboration de Kōetsu et Sōtatsu",
        story:
          "La calligraphie de Hon’ami Kōetsu et les motifs peints de Tawaraya Sōtatsu fusionnent dans une esthétique décorative annonçant l’époque d’Edo.",
        emaki: [{ name: "Tsuru no Shita-e Waka Kan", titleen: "tsuruzusitaewakamaki" }],
      },
    ],
  },
  {
    era: "Edo",
    eraen: "edo",
    period: "1603–1867",
    periodGroup: "earlyModern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "Du règne de Louis XIV à la révolution industrielle, en passant par l’indépendance américaine (1776) et la Révolution française (1789).",
    catch: "L’essor de la culture urbaine des marchands, entre chroniques et dévotion",
    keywords: ["Culture citadine", "Ukiyo-e", "Renouveau du kusōzu"],
    entries: [
      {
        year: 1700,
        event: "Renouveau du kusōzu",
        story:
          "Les thèmes classiques renaissent sous forme de peintures bouddhiques d’Edo, prenant pour modèles l’impératrice Danrin et Ono no Komachi.",
        emaki: [
          { name: "Kusōzu (les dix scènes)", href: "/hub/kusouzu" },
          { name: "Danrin Kōgō Kusōkan", titleen: "nine-stages-of-decay-empress-danrin" },
          { name: "Ono no Komachi Kusōzu", titleen: "kusouzu_wellcome_noble_lady" },
        ],
      },
      {
        year: 1800,
        event: "La vie quotidienne à Edo",
        story:
          "Pompiers, processions de fêtes et cortèges nuptiaux : toute l’effervescence d’Edo est fixée sur les rouleaux.",
        emaki: [
          { name: "Chinka Anshin Zukan", titleen: "fire-fighting-edo-period" },
          { name: "Edo no Hana", titleen: "flowers-of-edo" },
          { name: "Festival du sanctuaire Kanda", titleen: "kanda-shrine-festival-chart" },
          { name: "Cortège nuptial de Tokugawa Tane-hime", titleen: "tokugawatanehimegyouretuzu" },
          { name: "Dōjōji Emaki", titleen: "dojoji-emaki-kokkai" },
        ],
      },
      {
        year: 1855,
        event: "Le grand séisme d’Ansei",
        story:
          "Un rouleau documentant les ravages du séisme de 1855 conserve la mémoire des catastrophes urbaines d’Edo.",
        emaki: [{ name: "Rouleau du séisme d’Ansei", titleen: "ansei-edo-earthquake" }],
      },
    ],
  },
  {
    era: "Meiji",
    eraen: "meiji",
    period: "1868–1912",
    periodGroup: "modern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "L’ère des expositions universelles, de la lumière électrique et des chemins de fer à vapeur, à la veille de la Première Guerre mondiale.",
    catch: "Malgré l’influence occidentale, la tradition de l’emaki se perpétue",
    keywords: ["Civilisation et Lumières", "Héritage ukiyo-e", "Peinture moderne"],
    entries: [
      {
        year: 1880,
        event: "Le kusōzu d’un maître de l’ukiyo-e",
        story:
          "Kobayashi Eitaku peint un kusōzu inspiré d’une courtisane de l’époque moderne, prolongeant la sensibilité d’Edo dans l’ère Meiji.",
        emaki: [
          { name: "Kusōzu (les dix scènes)", href: "/hub/kusouzu" },
          { name: "Kusōzu (Kobayashi Eitaku)", titleen: "kusouzu_kobayasieieitaku" },
        ],
      },
      {
        year: 1890,
        event: "Paysages et récits en rouleau",
        story:
          "Les thèmes de l’ukiyo-e — la route du Tōkaidō ou le royaume des combats — continuent d’être peints sous forme d’emaki.",
        emaki: [
          { name: "Les Cinquante-trois Stations du Tōkaidō", titleen: "tokaidou" },
          { name: "Shuradō Emaki", titleen: "syuradou" },
          { name: "Nekkoku no Maki", titleen: "nekkokunomaki" },
        ],
      },
    ],
  },
  {
    era: "Shōwa",
    eraen: "showa",
    period: "1926–1989",
    periodGroup: "modern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "Une époque de bouleversements, de la guerre et de la reconstruction à la croissance économique.",
    catch:
      "Les vues à vol d’oiseau consignent la ville tandis que la tradition de l’emaki se poursuit.",
    keywords: ["Vue à vol d’oiseau", "Reconstruction", "Époque moderne"],
    entries: [],
  },
];

const es = [
  {
    era: "Antiguo Egipto",
    eraen: "ancient-egypt",
    period: "c. 1279–1213 a. C.",
    periodGroup: "ancient",
    regionTags: ["egypt", "africa"],
    worldEvent:
      "Del reinado de Ramsés II al final del Imperio Nuevo, el poder real y la visión del más allá florecieron junto al Nilo.",
    catch:
      "El Libro de los Muertos se pintó en papiro, registrando en imagen y palabra las creencias sobre el más allá.",
    keywords: ["Imperio Nuevo", "Libro de los Muertos", "Papiro"],
    entries: [],
  },
  {
    era: "Antigua Grecia",
    eraen: "classical-greece",
    period: "siglos V–IV a. C.",
    periodGroup: "ancient",
    regionTags: ["greece", "europe"],
    worldEvent:
      "Florecieron la democracia ateniense, las guerras médicas y la filosofía de Sócrates y Platón.",
    catch: "Los mitos y las fiestas se pintaron en vasos y copas.",
    keywords: ["Periodo clásico", "Pintura mitológica", "Figuras rojas"],
    entries: [],
  },
  {
    era: "Heian",
    eraen: "heiann",
    period: "794–1191",
    periodGroup: "ancient",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "Desde la caída de los Tang (907) hasta la Primera Cruzada (1096), Asia Oriental y Europa vivieron grandes cambios.",
    catch: "La época en que floreció la cultura aristocrática y nacieron los emaki",
    keywords: ["Cultura nacional (Kokufū)", "Mappō", "Insei (gobierno enclaustrado)"],
    entries: [
      {
        year: 1052,
        event: "La llegada del Fin del Dharma",
        story:
          "El año 1052 fue considerado el inicio de la era del Fin del Dharma (mappō), impulsando la fe de la Tierra Pura. La inquietud ante el más allá dio origen a rollos sobre los infiernos y los espíritus hambrientos.",
        emaki: [
          { name: "Jigokusōshi (Anji-in)", titleen: "jigokusoushi_anzyuin" },
          { name: "Jigokusōshi (Masuda)", titleen: "jigokusoushi_masuda_kou" },
          { name: "Gakisōshi (Kawamoto)", titleen: "gakisoushi_kawamoto" },
        ],
      },
      {
        year: 1098,
        event: "La historia de Genji en pinturas",
        story:
          "Los relatos cortesanos como La historia de Genji fueron plasmados en exquisitos rollos ilustrados, cima de la cultura nacional.",
        emaki: [{ name: "Genji Monogatari Emaki", titleen: "genjimonogatari-emaki-tokugawa" }],
      },
      {
        year: 1124,
        event: "La conspiración de la puerta Ōtenmon",
        story:
          "Una obra maestra de narración pictórica que dramatiza con gran fuerza la intriga palaciega del año 866.",
        emaki: [{ name: "Ban Dainagon Ekotoba", titleen: "ban-dainagon-ekotoba_upper" }],
      },
      {
        year: 1140,
        event: "El humor satírico en la era Insei",
        story:
          "El ingenio refinado de la aristocracia dio lugar a caricaturas de animales antropomorfos, consideradas a menudo el manga más antiguo de Japón.",
        emaki: [
          { name: "Chōjū-jinbutsu-giga (los 4 rollos)", href: "/hub/chouju-giga" },
          { name: "Chōjū-jinbutsu-giga (rollo Kō)", titleen: "Chōjū-jinbutsu-giga_first" },
        ],
      },
      {
        year: 1177,
        event: "Crónica de las ceremonias anuales",
        story:
          "Las ceremonias de la corte quedaron preservadas en rollos pictóricos, reflejando el esplendor de la era Insei.",
        emaki: [{ name: "Nenchū Gyōji Emaki", titleen: "annual-events-handscroll_16" }],
      },
    ],
  },
  {
    era: "Song del Norte",
    eraen: "northern-song",
    period: "960–1127",
    periodGroup: "medieval",
    regionTags: ["china", "east-asia"],
    worldEvent:
      "Con Kaifeng como capital prosperaron una burocracia meritocrática y la cultura urbana, y los pintores acudieron a la corte.",
    catch:
      "El bullicio urbano y los paisajes se plasmaron en rollos horizontales de fina factura.",
    keywords: ["Kaifeng", "Paisaje", "Pintura arquitectónica"],
    entries: [],
  },
  {
    era: "Edad Media europea",
    eraen: "medieval",
    period: "c. 1000–1200",
    periodGroup: "medieval",
    regionTags: ["europe"],
    worldEvent:
      "La conquista normanda (1066) y las cruzadas, mientras los monasterios sostenían el saber y las artes.",
    catch: "Un bordado narrativo fijó en tela las batallas y la realeza.",
    keywords: ["Tapiz de Bayeux", "Cruzadas", "Monasterios"],
    entries: [],
  },
  {
    era: "Kamakura",
    eraen: "kamakura",
    period: "1192–1335",
    periodGroup: "medieval",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "Gengis Kan funda el Imperio mongol (1206) y Marco Polo viaja a Oriente.",
    catch: "El ascenso de la clase guerrera y la difusión del budismo entre el pueblo",
    keywords: ["Shogunato Kamakura", "Cultura samurái", "Budismo popular"],
    entries: [
      {
        year: 1213,
        event: "Los diarios literarios se vuelven rollos",
        story:
          "Los diarios de damas de la corte y la vida del monje poeta Saigyō fueron ilustrados en emaki y transmitidos a la posteridad.",
        emaki: [
          { name: "Murasaki Shikibu Nikki Emaki", titleen: "murasaki-shikibu-nikki-emaki" },
          { name: "Saigyō Monogatari Emaki", titleen: "saigyomonogatariemaki" },
        ],
      },
      {
        year: 1250,
        event: "El surgimiento del kusōzu",
        story:
          "La noción budista de la impermanencia originó el kusōzu: rollos de contemplación que muestran la descomposición del cuerpo en nueve etapas.",
        emaki: [
          { name: "Kusōzu (las diez etapas)", href: "/hub/kusouzu" },
          { name: "Kusōzu Maki", titleen: "kusouzumaki" },
        ],
      },
      {
        year: 1293,
        event: "Memoria de las invasiones mongolas",
        story:
          "Tras las invasiones de 1274 y 1281, la corte conservó el recuerdo de aquella crisis en rollos documentales ilustrados.",
        emaki: [{ name: "Mōko Shūrai Ekotoba", titleen: "" }],
      },
      {
        year: 1326,
        event: "La vida cotidiana de la capital",
        story:
          "Las vivencias de un pintor humilde y de un letrado de Kioto fueron retratadas con ingenio, ampliando los protagonistas de los emaki.",
        emaki: [
          { name: "Eshi no Sōshi", titleen: "eshi-no-soshi_tohaku" },
          { name: "Naomoto Mōshibumi Ekotoba", titleen: "naomoto_moushibumi_ekotoba" },
        ],
      },
    ],
  },
  {
    era: "Siglo XIV",
    eraen: "14th-century",
    period: "1300–1399",
    periodGroup: "medieval",
    regionTags: ["italy", "europe"],
    worldEvent:
      "Las ciudades-estado italianas prosperaron, la pintura se renovó en Siena y Florencia tras la muerte de Giotto (1337) y la peste negra asoló Europa (1347–1351).",
    catch:
      "Surgieron frescos civiles sobre el buen y el mal gobierno que combinaban alegoría y paisaje urbano.",
    keywords: ["Siena", "Ciudades-estado", "Peste negra"],
    entries: [
      {
        year: 1338,
        event: "Alegoría y efectos del buen y del mal gobierno",
        story:
          "Ambrogio Lorenzetti pintó en la Sala dei Nove del Palazzo Pubblico de Siena unos frescos que contraponen la prosperidad del buen gobierno con la ruina del mal gobierno. En una época dominada por el arte religioso, es una rara obra maestra profana sobre los ideales cívicos.",
        emaki: [
          { name: "Alegoría y efectos del buen y del mal gobierno", titleen: "allegory_of_good_and_bad_government" },
        ],
      },
    ],
  },
  {
    era: "Muromachi",
    eraen: "muromachi",
    period: "1336–1572",
    periodGroup: "medieval",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "Florece el Renacimiento (siglos XIV–XVI), Colón llega a América (1492) y comienza la Reforma.",
    catch: "Floreció la cultura zen y la pintura a tinta mientras la guerra quedaba en los rollos",
    keywords: ["Cortes del Norte y del Sur", "Budismo zen", "Pintura a tinta"],
    entries: [
      {
        year: 1347,
        event: "Memorias de batalla",
        story:
          "La guerra de Gosannen (1083–87) fue narrada de nuevo en un rollo bélico, mantenido vivo en una época de conflictos.",
        emaki: [{ name: "Gosannen Kassen Emaki", titleen: "" }],
      },
      {
        year: 1351,
        event: "La devoción de los guerreros",
        story:
          "En tiempos convulsos se crearon rollos que retrataban la entrega espiritual de los samuráis al budismo.",
        emaki: [{ name: "Boki Ekotoba", titleen: "" }],
      },
      {
        year: 1450,
        event: "Los rollos poéticos kusōshi",
        story:
          "Al incorporar poemas al kusōzu nacieron los rollos kusōshi, uniendo pintura y literatura.",
        emaki: [{ name: "Kusōshi Emaki", titleen: "kusoushiemaki" }],
      },
      {
        year: 1485,
        event: "Testimonio de los rollos Tsukumogami",
        story:
          "El diario de Sanjōnishi Sanetaka (1485) registra haber visto una obra en dos rollos sobre tsukumogami, demostrando su existencia a finales de Muromachi.",
        emaki: [{ name: "Tsukumogami Emaki", titleen: "tsukumogami" }],
      },
    ],
  },
  {
    era: "Renacimiento",
    eraen: "renaissance",
    period: "siglos XIV–XVI",
    periodGroup: "earlyModern",
    regionTags: ["italy", "europe"],
    worldEvent:
      "Centrado en Italia, florecieron el renacer de la Antigüedad y la perspectiva lineal, y los artistas fueron llamados a las cortes.",
    catch:
      "Los relatos clásicos y el cuerpo humano florecieron en el espacio perspectivo.",
    keywords: ["Florencia", "Perspectiva", "Renacimiento clásico"],
    entries: [],
  },
  {
    era: "Mesoamérica precolombina",
    eraen: "mesoamerica",
    period: "siglo XVI",
    periodGroup: "earlyModern",
    regionTags: ["mesoamerica", "americas"],
    worldEvent:
      "Las ciudades aztecas y mayas prosperaron antes de que la llegada española transformara el mundo.",
    catch: "Calendarios y relatos de los dioses se pintaron en códices en biombo.",
    keywords: ["Azteca", "Códice", "Templo"],
    entries: [],
  },
  {
    era: "Azuchi–Momoyama",
    eraen: "aduchimomoyama",
    period: "1573–1602",
    periodGroup: "earlyModern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "Shakespeare escribía y se fundaba la Compañía de las Indias Orientales (1600), en plena Era de los Descubrimientos.",
    catch: "El esplendor de Momoyama produjo rollos decorativos que fusionan caligrafía y pintura",
    keywords: ["Cultura Momoyama", "Ceremonia del té", "Escuela Rinpa"],
    entries: [
      {
        year: 1602,
        event: "Colaboración de Kōetsu y Sōtatsu",
        story:
          "La caligrafía de Hon’ami Kōetsu y los dibujos de Tawaraya Sōtatsu se unen en una belleza artesanal que perduraría hasta Edo.",
        emaki: [{ name: "Tsuru no Shita-e Waka Kan", titleen: "tsuruzusitaewakamaki" }],
      },
    ],
  },
  {
    era: "Edo",
    eraen: "edo",
    period: "1603–1867",
    periodGroup: "earlyModern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "Del reinado de Luis XIV a la Revolución Industrial, pasando por la independencia de EE. UU. (1776) y la Revolución francesa (1789).",
    catch: "Auge de la cultura urbana, con crónicas cotidianas y devoción en los rollos",
    keywords: ["Cultura urbana", "Ukiyo-e", "Renacimiento del kusōzu"],
    entries: [
      {
        year: 1700,
        event: "Renacimiento del kusōzu",
        story:
          "Los temas clásicos renacieron como pintura budista de Edo tomando como modelos a la emperatriz Danrin y a Ono no Komachi.",
        emaki: [
          { name: "Kusōzu (las diez etapas)", href: "/hub/kusouzu" },
          { name: "Danrin Kōgō Kusōkan", titleen: "nine-stages-of-decay-empress-danrin" },
          { name: "Ono no Komachi Kusōzu", titleen: "kusouzu_wellcome_noble_lady" },
        ],
      },
      {
        year: 1800,
        event: "La vida cotidiana en Edo",
        story:
          "Bomberos, festivales y cortejos nupciales: toda la vitalidad de Edo quedó plasmada en rollos ilustrados.",
        emaki: [
          { name: "Chinka Anshin Zukan", titleen: "fire-fighting-edo-period" },
          { name: "Edo no Hana", titleen: "flowers-of-edo" },
          { name: "Festival del santuario Kanda", titleen: "kanda-shrine-festival-chart" },
          { name: "Cortejo nupcial de Tokugawa Tane-hime", titleen: "tokugawatanehimegyouretuzu" },
          { name: "Dōjōji Emaki", titleen: "dojoji-emaki-kokkai" },
        ],
      },
      {
        year: 1855,
        event: "El gran terremoto de Ansei",
        story:
          "Un rollo que documenta los daños del terremoto de 1855 preserva la memoria urbana de aquella catástrofe.",
        emaki: [{ name: "Rollo del terremoto de Ansei", titleen: "ansei-edo-earthquake" }],
      },
    ],
  },
  {
    era: "Meiji",
    eraen: "meiji",
    period: "1868–1912",
    periodGroup: "modern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "La era de las exposiciones universales, la luz eléctrica y el ferrocarril de vapor, hacia la víspera de la Primera Guerra Mundial.",
    catch: "Pese a la influencia occidental, la tradición del emaki continuó viva",
    keywords: ["Civilización e Ilustración", "Legado ukiyo-e", "Pintura moderna"],
    entries: [
      {
        year: 1880,
        event: "El kusōzu de un maestro del ukiyo-e",
        story:
          "Kobayashi Eitaku pintó un kusōzu inspirado en una cortesana moderna, llevando la sensibilidad de Edo hacia la era Meiji.",
        emaki: [
          { name: "Kusōzu (las diez etapas)", href: "/hub/kusouzu" },
          { name: "Kusōzu (Kobayashi Eitaku)", titleen: "kusouzu_kobayasieieitaku" },
        ],
      },
      {
        year: 1890,
        event: "Paisajes y relatos en rollo",
        story:
          "Temas del ukiyo-e —como la ruta Tōkaidō o el reino de Shuradō— siguieron pintándose en formato de emaki.",
        emaki: [
          { name: "Las cincuenta y tres estaciones del Tōkaidō", titleen: "tokaidou" },
          { name: "Shuradō Emaki", titleen: "syuradou" },
          { name: "Nekkoku no Maki", titleen: "nekkokunomaki" },
        ],
      },
    ],
  },
  {
    era: "Shōwa",
    eraen: "showa",
    period: "1926–1989",
    periodGroup: "modern",
    regionTags: ["japan", "east-asia"],
    worldEvent:
      "Una época convulsa, de la guerra y la reconstrucción al rápido crecimiento económico.",
    catch:
      "Las vistas aéreas registraron la ciudad mientras la tradición del emaki continuaba en la era moderna.",
    keywords: ["Vista aérea", "Reconstrucción", "Era moderna"],
    entries: [],
  },
];

const ko = [
  {
    "era": "고대 이집트",
    "eraen": "ancient-egypt",
    "period": "기원전 1279~1213년경",
    "periodGroup": "ancient",
    "regionTags": ["egypt", "africa"],
    "worldEvent": "람세스 2세의 치세부터 신왕국 말기까지 나일강 유역에서 왕권과 내세관이 번성한 시대.",
    "catch": "《사자의 책》이 파피루스에 그려져 고대의 내세관을 그림과 글로 엮었습니다.",
    "keywords": ["신왕국", "사자의 책", "파피루스"],
    "entries": []
  },
  {
    "era": "고대 그리스",
    "eraen": "classical-greece",
    "period": "기원전 5~4세기",
    "periodGroup": "ancient",
    "regionTags": ["greece", "europe"],
    "worldEvent": "아테네 민주정과 페르시아 전쟁, 소크라테스와 플라톤의 철학이 꽃핀 시대.",
    "catch": "신화와 제전 이야기가 도자기와 잔에 그려진 시대.",
    "keywords": ["고전기", "신화화", "적회식"],
    "entries": []
  },
  {
    "era": "헤이안",
    "eraen": "heiann",
    "period": "794〜1191",
    "periodGroup": "ancient",
    "regionTags": ["japan", "east-asia"],
    "worldEvent": "당나라 멸망(907년)부터 제1차 십자군(1096년)까지, 동아시아와 유럽 모두 큰 변동을 겪은 시대.",
    "catch": "귀족 문화가 꽃피고 그림 두루마리(에마키)가 탄생한 시대",
    "keywords": [
      "국풍문화",
      "말법사상",
      "원정(인세이)"
    ],
    "entries": [
      {
        "year": 1052,
        "event": "말법 시대의 도래",
        "story": "1052년을 기점으로 말법(末法)에 접어든다고 여겨져 정토 신앙이 유행했습니다. 사후 세계에 대한 불안은 지옥과 아귀를 그린 그림 두루마리를 탄생시켰습니다.",
        "emaki": [
          {
            "name": "지옥초지 (안주인본)",
            "titleen": "jigokusoushi_anzyuin"
          },
          {
            "name": "지옥초지 (마스다가본 갑권)",
            "titleen": "jigokusoushi_masuda_kou"
          },
          {
            "name": "아귀초지 (가와모토가본)",
            "titleen": "gakisoushi_kawamoto"
          }
        ]
      },
      {
        "year": 1098,
        "event": "겐지모노가타리의 에마키화",
        "story": "궁중에서 사랑받던 이야기 문학이 화려한 그림 두루마리로 제작되었습니다. 헤이안 국풍문화의 집대성입니다.",
        "emaki": [
          {
            "name": "겐지모노가타리 에마키",
            "titleen": "genjimonogatari-emaki-tokugawa"
          }
        ]
      },
      {
        "year": 1124,
        "event": "오텐몬의 변을 그리다",
        "story": "866년 궁중 정변을 소재로 박진감 넘치는 필치로 서사를 풀어낸 ‘회화 서사’의 걸작입니다.",
        "emaki": [
          {
            "name": "반다이나곤 에코토바",
            "titleen": "ban-dainagon-ekotoba_upper"
          }
        ]
      },
      {
        "year": 1140,
        "event": "원정기 귀족의 유희 정신",
        "story": "원정기 귀족 사회의 재기 발랄한 분위기가 동물을 의인화한 풍자화를 낳았습니다. ‘일본 최초의 만화’로도 불립니다.",
        "emaki": [
          {
            "name": "조수인물희화 목록 (전 4권)",
            "href": "/hub/chouju-giga"
          },
          {
            "name": "조수인물희화 갑권",
            "titleen": "Chōjū-jinbutsu-giga_first"
          }
        ]
      },
      {
        "year": 1177,
        "event": "연중행사의 기록",
        "story": "궁중의 우아한 의례와 행사를 그림 두루마리로 기록해 원정기 문화의 화려함을 전합니다.",
        "emaki": [
          {
            "name": "연중행사 에마키",
            "titleen": "annual-events-handscroll_16"
          }
        ]
      }
    ]
  },
  {
    "era": "북송",
    "eraen": "northern-song",
    "period": "960~1127",
    "periodGroup": "medieval",
    "regionTags": ["china", "east-asia"],
    "worldEvent": "개봉을 수도로 과거 관료제와 도시 문화가 번성하고 화가들이 궁정에 모인 시대.",
    "catch": "도시의 번화함과 산수 풍경이 정밀한 장권에 그려진 시대.",
    "keywords": ["개봉", "산수화", "계화"],
    "entries": []
  },
  {
    "era": "유럽 중세",
    "eraen": "medieval",
    "period": "1000~1200년경",
    "periodGroup": "medieval",
    "regionTags": ["europe"],
    "worldEvent": "노르만 정복(1066년)과 십자군의 시대, 수도원이 학예를 지탱했습니다.",
    "catch": "자수 이야기 그림이 전쟁과 왕권의 기억을 천에 새긴 시대.",
    "keywords": ["바이외 태피스트리", "십자군", "수도원"],
    "entries": []
  },
  {
    "era": "가마쿠라",
    "eraen": "kamakura",
    "period": "1192〜1335",
    "periodGroup": "medieval",
    "regionTags": ["japan", "east-asia"],
    "worldEvent": "칭기즈 칸이 몽골 제국을 세웠고(1206년), 마르코 폴로가 동방을 여행한 시대.",
    "catch": "무사의 시대가 열리고 불교가 민중 속으로 확산된 시대",
    "keywords": [
      "가마쿠라 막부",
      "무가 문화",
      "민중 불교"
    ],
    "entries": [
      {
        "year": 1213,
        "event": "일기 문학과 가인 전기의 에마키화",
        "story": "귀족의 일기 문학과 출가한 시인 사이교의 생애가 그림 두루마리로 후세에 전해졌습니다.",
        "emaki": [
          {
            "name": "무라사키 시키부 일기 에마키",
            "titleen": "murasaki-shikibu-nikki-emaki"
          },
          {
            "name": "사이교 모노가타리 에마키",
            "titleen": "saigyomonogatariemaki"
          }
        ]
      },
      {
        "year": 1250,
        "event": "구상도의 성립",
        "story": "불교의 무상관이 인간의 시신이 변화하는 아홉 단계를 그린 구상도를 낳았습니다. 관상 수행을 위한 그림 두루마리입니다.",
        "emaki": [
          {
            "name": "구상도 목록 (전 10장면)",
            "href": "/hub/kusouzu"
          },
          {
            "name": "구상도권",
            "titleen": "kusouzumaki"
          }
        ]
      },
      {
        "year": 1293,
        "event": "몽골 침입의 기록",
        "story": "1274년과 1281년의 여몽연합군 침공 위기를 극복한 기억을 기록화 형태의 에코토바로 남겼습니다.",
        "emaki": [
          {
            "name": "몽고습래 에코토바",
            "titleen": ""
          }
        ]
      },
      {
        "year": 1326,
        "event": "저잣거리 장인들의 이야기",
        "story": "수도에 살아가는 화가와 학자의 일상을 경묘한 필치로 그려내며 이야기의 주인공층이 넓어졌습니다.",
        "emaki": [
          {
            "name": "화사의 초지",
            "titleen": "eshi-no-soshi_tohaku"
          },
          {
            "name": "나오모토 신문 에코토바",
            "titleen": "naomoto_moushibumi_ekotoba"
          }
        ]
      }
    ]
  },
  {
    "era": "14세기",
    "eraen": "14th-century",
    "period": "1300~1399",
    "periodGroup": "medieval",
    "regionTags": ["italy", "europe"],
    "worldEvent": "이탈리아 도시국가들이 번성하고, 조토 사후(1337년) 시에나와 피렌체에서 회화가 새로워졌으며, 흑사병(1347~1351년)이 유럽을 휩쓸었다.",
    "catch": "우의와 도시 경관으로 선정과 악정을 그린 세속적 정치 프레스코가 등장한 시대.",
    "keywords": ["시에나", "도시국가", "흑사병"],
    "entries": [
      {
        "year": 1338,
        "event": "선정과 악정의 우의와 효과",
        "story": "암브로조 로렌체티가 시에나 시청사 9인 평의회의 방에 선정의 번영과 악정의 황폐를 대비한 프레스코를 그렸습니다. 종교화가 주류였던 시대에 도시의 정치적 이상을 담은 드문 세속 걸작입니다.",
        "emaki": [
          {
            "name": "선정과 악정의 우의와 효과",
            "titleen": "allegory_of_good_and_bad_government"
          }
        ]
      }
    ]
  },
  {
    "era": "무로마치",
    "eraen": "muromachi",
    "period": "1336〜1572",
    "periodGroup": "medieval",
    "regionTags": ["japan", "east-asia"],
    "worldEvent": "르네상스가 꽃피고(14~16세기), 콜럼버스가 아메리카에 도달했으며(1492년), 종교개혁이 시작된 시대.",
    "catch": "선종과 수묵화가 번성하고 전란의 기억이 에마키로 남은 시대",
    "keywords": [
      "남북조",
      "선종",
      "수묵화"
    ],
    "entries": [
      {
        "year": 1347,
        "event": "전투의 기억",
        "story": "후3년의 역(1083〜87)의 기억이 합전 그림 두루마리로 다시 그려져 전란의 시대에 전해졌습니다.",
        "emaki": [
          {
            "name": "후삼년합전 에마키",
            "titleen": ""
          }
        ]
      },
      {
        "year": 1351,
        "event": "무사들의 불교 귀의",
        "story": "전란의 세상 속에서 무사들이 불교에 귀의하는 모습을 그린 그림 두루마리가 제작되었습니다.",
        "emaki": [
          {
            "name": "모키 에코토바",
            "titleen": ""
          }
        ]
      },
      {
        "year": 1450,
        "event": "구상시의 성립",
        "story": "구상도에 시가를 곁들인 구상시 에마키가 탄생하며 회화와 문학이 깊이 결합했습니다.",
        "emaki": [
          {
            "name": "구상시 에마키",
            "titleen": "kusoushiemaki"
          }
        ]
      },
      {
        "year": 1485,
        "event": "츠쿠모가미 에마키의 등장",
        "story": "산조니시 사네타카의 《사네타카 공기》에 ‘츠쿠모가미 그림’을 보았다는 기록이 남아 있어 무로마치 후기에 이미 유행했음을 알 수 있습니다.",
        "emaki": [
          {
            "name": "츠쿠모가미 에마키",
            "titleen": "tsukumogami"
          }
        ]
      }
    ]
  },
  {
    "era": "르네상스",
    "eraen": "renaissance",
    "period": "14~16세기",
    "periodGroup": "earlyModern",
    "regionTags": ["italy", "europe"],
    "worldEvent": "이탈리아를 중심으로 고전 부흥과 원근법이 꽃피고 예술가들이 궁정에 초빙된 시대.",
    "catch": "고전 서사와 인체가 원근법 공간 속에 꽃핀 시대.",
    "keywords": ["피렌체", "원근법", "고전 부흥"],
    "entries": []
  },
  {
    "era": "선콜럼버스기 메소아메리카",
    "eraen": "mesoamerica",
    "period": "16세기",
    "periodGroup": "earlyModern",
    "regionTags": ["mesoamerica", "americas"],
    "worldEvent": "아스테카와 마야 도시가 번성하다 스페인의 도래로 세계가 급변한 시대.",
    "catch": "달력과 신들의 이야기가 병풍식 그림문서에 그려진 시대.",
    "keywords": ["아스테카", "그림문서", "신전"],
    "entries": []
  },
  {
    "era": "아즈치·모모야마",
    "eraen": "aduchimomoyama",
    "period": "1573〜1602",
    "periodGroup": "earlyModern",
    "regionTags": ["japan", "east-asia"],
    "worldEvent": "셰익스피어가 활약하고 동인도회사가 설립된(1600년), 대항해 시대 한가운데.",
    "catch": "모모야마 문화의 화려함 속에 글씨와 그림이 융합된 공예적 두루마리의 시대",
    "keywords": [
      "모모야마 문화",
      "다도",
      "린파"
    ],
    "entries": [
      {
        "year": 1602,
        "event": "고에쓰와 소타쓰의 합작",
        "story": "혼아미 고에쓰의 서예와 다와라야 소타쓰의 밑그림이 어우러져 모모야마에서 에도로 이어지는 공예미를 두루마리에 담았습니다.",
        "emaki": [
          {
            "name": "학 그림 밑그림 와카 두루마리",
            "titleen": "tsuruzusitaewakamaki"
          }
        ]
      }
    ]
  },
  {
    "era": "에도",
    "eraen": "edo",
    "period": "1603〜1867",
    "periodGroup": "earlyModern",
    "regionTags": ["japan", "east-asia"],
    "worldEvent": "루이 14세의 치세에서 산업혁명, 미국 독립(1776년)과 프랑스 혁명(1789년)을 거친 시대.",
    "catch": "조닌(상공업자) 문화가 꽃피고 기록과 신앙이 두루마리로 그려진 시대",
    "keywords": [
      "조닌 문화",
      "우키요에",
      "구상도의 부활"
    ],
    "entries": [
      {
        "year": 1700,
        "event": "구상도의 부활",
        "story": "고전의 주제가 에도 시대의 불교 회화로 되살아나 단린황후와 오노노 고마치를 모델로 그려졌습니다.",
        "emaki": [
          {
            "name": "구상도 목록 (전 10장면)",
            "href": "/hub/kusouzu"
          },
          {
            "name": "단린황후 구상도권",
            "titleen": "nine-stages-of-decay-empress-danrin"
          },
          {
            "name": "귀부인 구상도 (오노노 고마치)",
            "titleen": "kusouzu_wellcome_noble_lady"
          }
        ]
      },
      {
        "year": 1800,
        "event": "에도의 일상을 그리다",
        "story": "소방대와 축제, 혼례 행렬 등 에도 거리의 활기찬 풍속이 그림 두루마리로 기록되었습니다.",
        "emaki": [
          {
            "name": "진화안신도권",
            "titleen": "fire-fighting-edo-period"
          },
          {
            "name": "에도의 꽃",
            "titleen": "flowers-of-edo"
          },
          {
            "name": "간다 신사 제례도",
            "titleen": "kanda-shrine-festival-chart"
          },
          {
            "name": "도쿠가와 다네히메 혼례 행렬도",
            "titleen": "tokugawatanehimegyouretuzu"
          },
          {
            "name": "도조지 에마키",
            "titleen": "dojoji-emaki-kokkai"
          }
        ]
      },
      {
        "year": 1855,
        "event": "안세이 대지진 기록",
        "story": "1855년 대지진의 피해를 생생히 기록한 두루마리가 제작되어 에도의 재해 기억을 전합니다.",
        "emaki": [
          {
            "name": "안세이 대지진 재화도권",
            "titleen": "ansei-edo-earthquake"
          }
        ]
      }
    ]
  },
  {
    "era": "메이지",
    "eraen": "meiji",
    "period": "1868〜1912",
    "periodGroup": "modern",
    "regionTags": ["japan", "east-asia"],
    "worldEvent": "만국박람회, 전등과 증기기관차가 세계를 잇던 시대, 제1차 세계대전 전야로 향하던 시기.",
    "catch": "서양 문물의 영향을 받으면서도 전통 두루마리 회화가 계승된 시대",
    "keywords": [
      "문명개화",
      "우키요에의 계보",
      "근대 일본화"
    ],
    "entries": [
      {
        "year": 1880,
        "event": "우키요에 화가의 구상도",
        "story": "고바야시 에이타쿠가 근대 여성을 모델로 구상도를 그려 에도의 감성을 메이지 시대로 이어갔습니다.",
        "emaki": [
          {
            "name": "구상도 목록 (전 10장면)",
            "href": "/hub/kusouzu"
          },
          {
            "name": "구상도 (고바야시 에이타쿠)",
            "titleen": "kusouzu_kobayasieieitaku"
          }
        ]
      },
      {
        "year": 1890,
        "event": "풍경과 설화의 두루마리",
        "story": "도카이도와 수라도 등 우키요에의 주제가 그림 두루마리 형식으로 계속 그려졌습니다.",
        "emaki": [
          {
            "name": "도카이도 오십삼차 에마키",
            "titleen": "tokaidou"
          },
          {
            "name": "수라도 에마키",
            "titleen": "syuradou"
          },
          {
            "name": "열국지권",
            "titleen": "nekkokunomaki"
          }
        ]
      }
    ]
  },
  {
    "era": "쇼와",
    "eraen": "showa",
    "period": "1926~1989",
    "periodGroup": "modern",
    "regionTags": ["japan", "east-asia"],
    "worldEvent": "전쟁과 부흥을 거쳐 고도 경제성장으로 향한 격동의 시대.",
    "catch": "조감도가 도시의 모습을 기록하고 에마키 전통이 근대까지 이어진 시대.",
    "keywords": ["조감도", "부흥", "근대"],
    "entries": []
  }
];

const TIMELINE_SIMPLE_BY_LOCALE = {
  ja,
  en,
  "zh-Hans": zhHans,
  fr,
  es,
  ko,
};

function getTimelineSimpleForLocale(locale) {
  const list = TIMELINE_SIMPLE_BY_LOCALE[locale];
  return Array.isArray(list) && list.length ? list : ja;
}

export { ja, en, zhHans, fr, es, ko, TIMELINE_SIMPLE_BY_LOCALE, getTimelineSimpleForLocale };
