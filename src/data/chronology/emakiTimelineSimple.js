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
    era: "平安",
    eraen: "heiann",
    period: "794〜1191",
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
    era: "鎌倉",
    eraen: "kamakura",
    period: "1192〜1335",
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
    era: "室町",
    eraen: "muromachi",
    period: "1336〜1572",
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
    era: "安土・桃山",
    eraen: "aduchimomoyama",
    period: "1573〜1602",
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
];

const en = [
  {
    era: "Heian",
    eraen: "heiann",
    period: "794–1191",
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
    era: "Kamakura",
    eraen: "kamakura",
    period: "1192–1335",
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
    era: "Muromachi",
    eraen: "muromachi",
    period: "1336–1572",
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
    era: "Azuchi–Momoyama",
    eraen: "aduchimomoyama",
    period: "1573–1602",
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
];

const zhHans = [
  {
    era: "平安",
    eraen: "heiann",
    period: "794–1191",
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
    era: "镰仓",
    eraen: "kamakura",
    period: "1192–1335",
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
    era: "室町",
    eraen: "muromachi",
    period: "1336–1572",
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
    era: "安土·桃山",
    eraen: "aduchimomoyama",
    period: "1573–1602",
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
];

const fr = [
  {
    era: "Heian",
    eraen: "heiann",
    period: "794–1191",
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
    era: "Azuchi–Momoyama",
    eraen: "aduchimomoyama",
    period: "1573–1602",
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
];

const es = [
  {
    era: "Heian",
    eraen: "heiann",
    period: "794–1191",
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
    era: "Kamakura",
    eraen: "kamakura",
    period: "1192–1335",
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
    era: "Muromachi",
    eraen: "muromachi",
    period: "1336–1572",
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
    era: "Azuchma",
    period: "1573–1602",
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
];

const TIMELINE_SIMPLE_BY_LOCALE = {
  ja,
  en,
  "zh-Hans": zhHans,
  fr,
  es,
};

function getTimelineSimpleForLocale(locale) {
  const list = TIMELINE_SIMPLE_BY_LOCALE[locale];
  return Array.isArray(list) && list.length ? list : ja;
}

export { ja, en, zhHans, fr, es, TIMELINE_SIMPLE_BY_LOCALE, getTimelineSimpleForLocale };
