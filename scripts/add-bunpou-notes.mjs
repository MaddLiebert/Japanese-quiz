// Tambah 57 catatan penjelasan bunpou ke src/data/grammarNotes.json.
//
// WAJIB: notes.test.js menolak item grammar tanpa `desc` >= 40 karakter dan
// minimal 1 contoh {w,k,m}. Jadi soal baru tanpa catatan = test gagal.
// File ini menulis catatan untuk 57 id baru saja, tanpa menyentuh 53 yang lama.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(ROOT, 'src/data/grammarNotes.json');

const NOTES = {
  // ── Adverbs ────────────────────────────────────────────────────────────────
  g_itsumo_habit: {
    desc: 'いつも (itsumo) berarti "selalu / setiap kali" — menunjukkan kebiasaan yang tidak pernah berubah. Letaknya sebelum kata kerja, dan tidak dipakai untuk hal yang baru sekali terjadi.',
    pola: 'いつも + kata kerja (bentuk positif/negatif)',
    ex: [
      { w: 'わたしは あさ いつも パンを たべます。', k: 'watashi wa asa itsumo pan o tabemasu', m: 'Saya selalu makan roti di pagi hari.' },
      { w: 'たなかさんは いつも げんきです。', k: 'tanaka-san wa itsumo genki desu', m: 'Tanaka selalu sehat.' },
    ],
  },
  g_yoku_freq: {
    desc: 'よく (yoku) berarti "sering" — frekuensinya tinggi tapi tidak mutlak seperti いつも. Bisa juga berarti "dengan baik" kalau diikuti kata kerja seperti わかります, jadi perhatikan konteksnya.',
    pola: 'よく + kata kerja',
    ex: [
      { w: 'たなかさんは よく えいがを みます。', k: 'tanaka-san wa yoku eiga o mimasu', m: 'Tanaka sering menonton film.' },
      { w: 'わたしは よく この みせへ いきます。', k: 'watashi wa yoku kono mise e ikimasu', m: 'Saya sering pergi ke toko ini.' },
    ],
  },
  g_tokidoki_freq: {
    desc: 'ときどき (tokidoki) berarti "kadang-kadang" — frekuensinya lebih rendah dari よく. Cocok untuk kegiatan yang tidak rutin tapi juga bukan hal langka.',
    pola: 'ときどき + kata kerja',
    ex: [
      { w: 'にちようびに ときどき テニスを します。', k: 'nichiyōbi ni tokidoki tenisu o shimasu', m: 'Pada hari Minggu kadang-kadang bermain tenis.' },
      { w: 'ときどき えいがを みます。', k: 'tokidoki eiga o mimasu', m: 'Kadang-kadang menonton film.' },
    ],
  },
  g_amari_neg: {
    desc: 'あまり (amari) berarti "tidak begitu / tidak terlalu" dan WAJIB dipakai dengan kata kerja atau kata sifat bentuk NEGATIF. Kalau dipakai dengan bentuk positif, kalimatnya jadi salah.',
    pola: 'あまり + kata kerja/sifat negatif',
    ex: [
      { w: 'この ほんは あまり おもしろくないです。', k: 'kono hon wa amari omoshirokunai desu', m: 'Buku ini tidak begitu menarik.' },
      { w: 'あまり たかくないです。', k: 'amari takakunai desu', m: 'Tidak terlalu mahal.' },
    ],
  },
  g_takusan_qty: {
    desc: 'たくさん (takusan) berarti "banyak" — dipakai untuk jumlah yang besar, baik benda maupun kegiatan. Bisa dipakai dengan bentuk positif tanpa masalah.',
    pola: 'たくさん + benda / kata kerja',
    ex: [
      { w: 'スーパーで くだものを たくさん かいました。', k: 'sūpā de kudamono o takusan kaimashita', m: 'Membeli banyak buah di supermarket.' },
      { w: 'きょうは たくさん べんきょうしました。', k: 'kyō wa takusan benkyō shimashita', m: 'Hari ini belajar banyak.' },
    ],
  },
  g_sukoshi_qty: {
    desc: 'すこし (sukoshi) berarti "sedikit" — jumlah kecil tapi masih ada. Berbeda dari あまり yang menuntut bentuk negatif, すこし justru dipakai dengan bentuk positif.',
    pola: 'すこし + benda / kata kerja',
    ex: [
      { w: 'にほんごが すこし わかります。', k: 'nihongo ga sukoshi wakarimasu', m: 'Sedikit mengerti bahasa Jepang.' },
      { w: 'すこし やすみましょう。', k: 'sukoshi yasumimashō', m: 'Mari istirahat sebentar.' },
    ],
  },
  g_mou_done: {
    desc: 'もう (mō) berarti "sudah" — menandakan suatu tindakan sudah selesai. Sering berpasangan dengan bentuk lampau ました. Lawan katanya adalah まだ.',
    pola: 'もう + kata kerja bentuk lampau',
    ex: [
      { w: 'あさごはんは もう たべました。', k: 'asagohan wa mō tabemashita', m: 'Sarapan sudah makan.' },
      { w: 'しゅくだいは もう おわりました。', k: 'shukudai wa mō owarimashita', m: 'PR sudah selesai.' },
    ],
  },
  g_mada_notyet: {
    desc: 'まだ (mada) berarti "belum" — dipakai bersama bentuk NEGATIF untuk menyatakan sesuatu yang belum terjadi. Kalau dipakai dengan bentuk positif, artinya berubah jadi "masih".',
    pola: 'まだ + kata kerja bentuk negatif',
    ex: [
      { w: 'しゅくだいは まだ していません。', k: 'shukudai wa mada shite imasen', m: 'PR belum dikerjakan.' },
      { w: 'まだ たべていません。', k: 'mada tabete imasen', m: 'Belum makan.' },
    ],
  },
  g_zenzen_neg: {
    desc: 'ぜんぜん (zenzen) berarti "sama sekali tidak" — penekanan paling kuat untuk bentuk negatif. Wajib diikuti kata kerja atau kata sifat negatif.',
    pola: 'ぜんぜん + bentuk negatif',
    ex: [
      { w: 'この へやは ぜんぜん しずかじゃありません。', k: 'kono heya wa zenzen shizuka ja arimasen', m: 'Kamar ini sama sekali tidak tenang.' },
      { w: 'ぜんぜん わかりません。', k: 'zenzen wakarimasen', m: 'Sama sekali tidak mengerti.' },
    ],
  },
  g_sugu_soon: {
    desc: 'すぐ (sugu) berarti "segera / langsung" — jarak waktunya sangat pendek setelah kejadian sebelumnya. Sering dipakai bersama すぐに.',
    pola: 'kata kerja て + すぐ / すぐ + kata kerja',
    ex: [
      { w: 'うちへ かえって、すぐ ねました。', k: 'uchi e kaette, sugu nemashita', m: 'Pulang ke rumah, langsung tidur.' },
      { w: 'すぐ いきます。', k: 'sugu ikimasu', m: 'Segera pergi.' },
    ],
  },

  // ── Conjunctions ────────────────────────────────────────────────────────────
  g_demo_but: {
    desc: 'でも (demo) berarti "tapi / namun" — dipakai di AWAL kalimat untuk menentang isi kalimat sebelumnya. Bentuk kasual dari しかし, dan paling sering dipakai dalam percakapan sehari-hari.',
    pola: 'kalimat。でも、kalimat berlawanan。',
    ex: [
      { w: 'この みせは たかいです。でも、おいしいです。', k: 'kono mise wa takai desu. demo, oishii desu', m: 'Toko ini mahal. Tapi enak.' },
      { w: 'あめです。でも、でかけます。', k: 'ame desu. demo, dekakemasu', m: 'Hujan. Tapi tetap keluar.' },
    ],
  },
  g_sorekara_then: {
    desc: 'それから (sorekara) berarti "setelah itu / lalu" — menyambung dua tindakan yang berurutan waktunya. Berbeda dari そして yang lebih menambahkan daripada mengurutkan.',
    pola: 'tindakan。それから、tindakan berikutnya。',
    ex: [
      { w: 'あさごはんを たべます。それから、がっこうへ いきます。', k: 'asagohan o tabemasu. sorekara, gakkō e ikimasu', m: 'Makan sarapan. Setelah itu pergi ke sekolah.' },
      { w: 'シャワーを あびます。それから、でかけます。', k: 'shawā o abimasu. sorekara, dekakemasu', m: 'Mandi. Lalu keluar.' },
    ],
  },
  g_dakara_because: {
    desc: 'だから (dakara) berarti "karena itu / makanya" — menyimpulkan akibat dari kalimat sebelumnya. Versi sopannya ですから. Letaknya di awal kalimat kedua.',
    pola: 'sebab。だから、akibat。',
    ex: [
      { w: 'あしたは テストです。だから、べんきょうします。', k: 'ashita wa tesuto desu. dakara, benkyō shimasu', m: 'Besok ujian. Karena itu belajar.' },
      { w: 'さむいです。だから、コートを きます。', k: 'samui desu. dakara, kōto o kimasu', m: 'Dingin. Makanya pakai mantel.' },
    ],
  },
  g_soshite_and: {
    desc: 'そして (soshite) berarti "dan / lalu" — menambahkan informasi yang sejalan, bukan berlawanan. Dipakai untuk merangkai dua hal yang sama-sama benar atau sama-sama dilakukan.',
    pola: 'kalimat。そして、kalimat tambahan。',
    ex: [
      { w: 'たなかさんは せんせいです。そして、わたしの ともだちです。', k: 'tanaka-san wa sensei desu. soshite, watashi no tomodachi desu', m: 'Tanaka adalah guru. Dan juga teman saya.' },
      { w: 'ごはんを たべました。そして、ねました。', k: 'gohan o tabemashita. soshite, nemashita', m: 'Makan. Lalu tidur.' },
    ],
  },
  g_keredomo_but: {
    desc: 'けれども (keredomo) berarti "tetapi" — bentuk sopan dari でも yang diletakkan SETELAH kalimat pertama, bukan di awal kalimat baru. Sering disingkat jadi けど dalam percakapan.',
    pola: 'kalimat けれども、kalimat berlawanan。',
    ex: [
      { w: 'この へやは せまいです けれども、しずかです。', k: 'kono heya wa semai desu keredomo, shizuka desu', m: 'Kamar ini sempit, tetapi tenang.' },
      { w: 'たかいです けれども、かいます。', k: 'takai desu keredomo, kaimasu', m: 'Mahal, tetapi membelinya.' },
    ],
  },
  g_shikashi_but: {
    desc: 'しかし (shikashi) berarti "namun" — konjungsi penentang yang lebih formal dan tertulis daripada でも. Cocok untuk kalimat yang serius atau laporan.',
    pola: 'kalimat。しかし、kalimat berlawanan。',
    ex: [
      { w: 'いっしょうけんめい べんきょうしました。しかし、テストは むずかしかったです。', k: 'isshōkenmei benkyō shimashita. shikashi, tesuto wa muzukashikatta desu', m: 'Belajar dengan keras. Namun ujiannya sulit.' },
      { w: 'やすみたいです。しかし、しごとが あります。', k: 'yasumitai desu. shikashi, shigoto ga arimasu', m: 'Ingin istirahat. Namun ada pekerjaan.' },
    ],
  },
  g_soredewa_then: {
    desc: 'それでは (soredewa) berarti "kalau begitu / baiklah" — dipakai saat memulai sesuatu berdasarkan keadaan sebelumnya. Sering muncul ketika guru memulai pelajaran.',
    pola: 'それでは、kalimat ajakan/permulaan。',
    ex: [
      { w: 'それでは、じゅぎょうを はじめましょう。', k: 'soredewa, jugyō o hajimemashō', m: 'Kalau begitu, mari mulai pelajaran.' },
      { w: 'それでは、また あした。', k: 'soredewa, mata ashita', m: 'Kalau begitu, sampai besok.' },
    ],
  },
  g_jaa_then: {
    desc: 'じゃあ (jaa) adalah bentuk kasual dari それでは, berarti "kalau begitu / ya sudah". Dipakai saat berpamitan atau memutuskan sesuatu dalam percakapan santai.',
    pola: 'じゃあ、kalimat。',
    ex: [
      { w: 'じゃあ、また あした。', k: 'jaa, mata ashita', m: 'Ya sudah, sampai besok.' },
      { w: 'じゃあ、いっしょに いきましょう。', k: 'jaa, issho ni ikimashō', m: 'Kalau begitu, mari pergi bersama.' },
    ],
  },
  g_mata_again: {
    desc: 'また (mata) berarti "lagi / nanti" — dipakai saat berjanji bertemu kembali atau mengulang kegiatan. Dalam salam perpisahan また あした berarti "sampai besok".',
    pola: 'また + kata kerja / また + waktu',
    ex: [
      { w: 'また あした あいましょう。', k: 'mata ashita aimashō', m: 'Mari bertemu lagi besok.' },
      { w: 'また きました。', k: 'mata kimashita', m: 'Datang lagi.' },
    ],
  },
  g_mazu_first: {
    desc: 'まず (mazu) berarti "pertama-tama" — menandai langkah awal sebelum langkah berikutnya. Sering berpasangan dengan それから atau つぎに di kalimat selanjutnya.',
    pola: 'まず、langkah pertama。それから、langkah kedua。',
    ex: [
      { w: 'まず、てを あらいましょう。', k: 'mazu, te o araimashō', m: 'Pertama-tama, mari cuci tangan.' },
      { w: 'まず、しゅくだいを します。', k: 'mazu, shukudai o shimasu', m: 'Pertama, mengerjakan PR.' },
    ],
  },

  // ── Comparisons ─────────────────────────────────────────────────────────────
  g_yori_train: {
    desc: 'より (yori) berarti "daripada" — dipakai untuk membandingkan dua hal, dan diletakkan SETELAH pembanding. Pola: A は B より + kata sifat.',
    pola: 'A は B より + kata sifat',
    ex: [
      { w: 'でんしゃは バスより はやいです。', k: 'densha wa basu yori hayai desu', m: 'Kereta lebih cepat daripada bus.' },
      { w: 'きょうは きのうより あついです。', k: 'kyō wa kinō yori atsui desu', m: 'Hari ini lebih panas daripada kemarin.' },
    ],
  },
  g_hodo_neg: {
    desc: 'ほど (hodo) dipakai dalam perbandingan NEGATIF: "A は B ほど + kata sifat negatif" berarti "A tidak se-... B". Berbeda dari より yang memakai bentuk positif.',
    pola: 'A は B ほど + kata sifat negatif',
    ex: [
      { w: 'きょうは きのうほど さむくないです。', k: 'kyō wa kinō hodo samukunai desu', m: 'Hari ini tidak sedingin kemarin.' },
      { w: 'わたしは たなかさんほど せが たかくないです。', k: 'watashi wa tanaka-san hodo se ga takakunai desu', m: 'Saya tidak setinggi Tanaka.' },
    ],
  },
  g_nohouga: {
    desc: 'のほうが (no hō ga) berarti "yang lebih..." — dipakai untuk menegaskan mana yang lebih unggul. Pola: A より B のほうが + kata sifat.',
    pola: 'A より B のほうが + kata sifat',
    ex: [
      { w: 'バスより でんしゃのほうが はやいです。', k: 'basu yori densha no hō ga hayai desu', m: 'Kereta lebih cepat daripada bus.' },
      { w: 'コーヒーより おちゃのほうが すきです。', k: 'kōhī yori ocha no hō ga suki desu', m: 'Lebih suka teh daripada kopi.' },
    ],
  },
  g_dore_which: {
    desc: 'どれ (dore) berarti "yang mana" — dipakai kalau pilihan yang tersedia ADA TIGA atau lebih. Kalau hanya dua pilihan, pakai どちら.',
    pola: 'pilihan の なかで、どれ が いちばん...？',
    ex: [
      { w: 'この みっつの なかで、どれが いちばん いいですか。', k: 'kono mittsu no naka de, dore ga ichiban ii desu ka', m: 'Dari tiga ini, mana yang paling bagus?' },
      { w: 'どれが あなたの かさですか。', k: 'dore ga anata no kasa desu ka', m: 'Mana payung kamu?' },
    ],
  },
  g_kurai_about: {
    desc: 'くらい (atau ぐらい) berarti "kira-kira / sekitar" — menunjukkan perkiraan jumlah atau derajat. Juga dipakai dalam pola おなじ くらい untuk menyatakan "setara".',
    pola: 'jumlah + くらい / おなじ くらい',
    ex: [
      { w: 'この かばんは わたしの かばんと おなじ くらいです。', k: 'kono kaban wa watashi no kaban to onaji kurai desu', m: 'Tas ini kira-kira sama dengan tas saya.' },
      { w: 'じゅっぷん くらい かかります。', k: 'juppun kurai kakarimasu', m: 'Butuh sekitar sepuluh menit.' },
    ],
  },
  g_ichiban_super: {
    desc: 'いちばん (ichiban) berarti "paling" — membentuk tingkat superlatif. Dipakai bersama の なかで untuk menyatakan yang paling unggul di antara kelompok.',
    pola: 'kelompok の なかで + いちばん + kata sifat',
    ex: [
      { w: 'クラスで たなかさんが いちばん せが たかいです。', k: 'kurasu de tanaka-san ga ichiban se ga takai desu', m: 'Di kelas, Tanaka paling tinggi.' },
      { w: 'くだものの なかで、りんごが いちばん すきです。', k: 'kudamono no naka de, ringo ga ichiban suki desu', m: 'Di antara buah, paling suka apel.' },
    ],
  },
  g_dochira_choice: {
    desc: 'どちら (dochira) berarti "yang mana" — khusus untuk memilih di antara DUA hal. Juga bisa berarti "ke mana" dalam bentuk sopan.',
    pola: 'A と B と、どちら が...？',
    ex: [
      { w: 'コーヒーと おちゃと、どちらが のみたいですか。', k: 'kōhī to ocha to, dochira ga nomitai desu ka', m: 'Kopi dan teh, mana yang ingin diminum?' },
      { w: 'おくには どちらですか。', k: 'okuni wa dochira desu ka', m: 'Kampung halaman Anda mana?' },
    ],
  },

  // ── GivingReceiving ─────────────────────────────────────────────────────────
  g_ageru_present: {
    desc: 'あげます (agemasu) berarti "memberi" — dipakai kalau PEMBERINYA adalah pembicara atau pihak ketiga, dan penerimanya BUKAN pembicara. Arahnya keluar dari pembicara.',
    pola: 'pemberi は  penerima に  benda を あげます',
    ex: [
      { w: 'わたしは ともだちに えんぴつを あげます。', k: 'watashi wa tomodachi ni enpitsu o agemasu', m: 'Saya memberi pensil ke teman.' },
      { w: 'あには いもうとに ほんを あげます。', k: 'ani wa imōto ni hon o agemasu', m: 'Kakak laki-laki memberi buku ke adik perempuan.' },
    ],
  },
  g_morau_present: {
    desc: 'もらいます (moraimasu) berarti "menerima" — dipakai kalau PENERIMANYA adalah pembicara. Perhatikan partikelnya: pemberi memakai に atau から.',
    pola: 'penerima は  pemberi に/から  benda を もらいます',
    ex: [
      { w: 'わたしは せんせいに ほんを もらいます。', k: 'watashi wa sensei ni hon o moraimasu', m: 'Saya menerima buku dari guru.' },
      { w: 'たなかさんから てがみを もらいました。', k: 'tanaka-san kara tegami o moraimashita', m: 'Menerima surat dari Tanaka.' },
    ],
  },
  g_kureru_present: {
    desc: 'くれます (kuremasu) berarti "memberi kepada saya" — dipakai kalau PENERIMANYA adalah pembicara. Ini kebalikan dari あげます: pelakunya orang lain, yang menerima adalah saya.',
    pola: 'pemberi は  わたし に  benda を  くれます',
    ex: [
      { w: 'せんせいは わたしに じしょを くれます。', k: 'sensei wa watashi ni jisho o kuremasu', m: 'Guru memberi saya kamus.' },
      { w: 'たなかさんは わたしに はなを くれました。', k: 'tanaka-san wa watashi ni hana o kuremashita', m: 'Tanaka memberi saya bunga.' },
    ],
  },
  g_yaru_animal: {
    desc: 'やります (yarimasu) adalah bentuk kasual dari あげます, dipakai untuk memberi kepada hewan atau tanaman. Untuk orang dewasa sebaiknya pakai あげます karena やる terasa merendahkan.',
    pola: 'pemberi は  hewan/tanaman に  benda を  やります',
    ex: [
      { w: 'わたしは いぬに えさを やります。', k: 'watashi wa inu ni esa o yarimasu', m: 'Saya memberi makan anjing.' },
      { w: 'はなに みずを やりました。', k: 'hana ni mizu o yarimashita', m: 'Menyirami bunga.' },
    ],
  },
  g_morau_te: {
    desc: 'もらって adalah bentuk て dari もらいます. Dalam pola てもらう, maknanya "menerima jasa/pertolongan" dari seseorang — pembicara yang diuntungkan.',
    pola: 'penerima は  pemberi に  benda を もらって、...',
    ex: [
      { w: 'わたしは たなかさんに チケットを もらって、とても うれしかったです。', k: 'watashi wa tanaka-san ni chiketto o moratte, totemo ureshikatta desu', m: 'Saya menerima tiket dari Tanaka dan sangat senang.' },
      { w: 'ともだちに ほんを もらって、よみました。', k: 'tomodachi ni hon o moratte, yomimashita', m: 'Menerima buku dari teman lalu membacanya.' },
    ],
  },
  g_kureru_te: {
    desc: 'くれて adalah bentuk て dari くれます. Pelakunya orang lain dan pembicara yang menerima, jadi kalimatnya selalu berpusat pada rasa syukur pembicara.',
    pola: 'pemberi は  わたし に  benda を  くれて、...',
    ex: [
      { w: 'たなかさんは わたしに チケットを くれて、わたしは とても うれしかったです。', k: 'tanaka-san wa watashi ni chiketto o kurete, watashi wa totemo ureshikatta desu', m: 'Tanaka memberi saya tiket dan saya sangat senang.' },
      { w: 'ちちは わたしに じてんしゃを くれて、まいにち のっています。', k: 'chichi wa watashi ni jitensha o kurete, mainichi notte imasu', m: 'Ayah memberi saya sepeda dan tiap hari saya pakai.' },
    ],
  },
  g_ageru_te: {
    desc: 'あげて adalah bentuk て dari あげます. Dipakai saat pembicara memberi sesuatu kepada orang lain lalu melanjutkan ke tindakan berikutnya dalam satu kalimat.',
    pola: 'pemberi は  penerima に  benda を  あげて、...',
    ex: [
      { w: 'わたしは たなかさんに チケットを あげて、いっしょに えいがを みました。', k: 'watashi wa tanaka-san ni chiketto o agete, issho ni eiga o mimashita', m: 'Saya memberi tiket ke Tanaka lalu menonton film bersama.' },
      { w: 'いもうとに ほんを あげて、よませました。', k: 'imōto ni hon o agete, yomasemashita', m: 'Memberi buku ke adik lalu menyuruhnya membaca.' },
    ],
  },

  // ── VerbForms ───────────────────────────────────────────────────────────────
  g_masen_neg: {
    desc: 'ません adalah bentuk NEGATIF sopan dari kata kerja. Dipakai untuk menyatakan "tidak melakukan" dalam situasi formal atau kepada orang yang belum akrab.',
    pola: 'kata kerja (masu-stem) + ません',
    ex: [
      { w: 'あしたは がっこうへ いきません。', k: 'ashita wa gakkō e ikimasen', m: 'Besok tidak pergi ke sekolah.' },
      { w: 'きょうは テレビを みません。', k: 'kyō wa terebi o mimasen', m: 'Hari ini tidak menonton TV.' },
    ],
  },
  g_mashita_past: {
    desc: 'ました adalah bentuk LAMPAU sopan dari kata kerja, menyatakan tindakan yang sudah selesai. Ini bentuk paling dasar untuk bercerita tentang kejadian kemarin.',
    pola: 'kata kerja (masu-stem) + ました',
    ex: [
      { w: 'きのう えいがを みました。', k: 'kinō eiga o mimashita', m: 'Kemarin menonton film.' },
      { w: 'あさ パンを たべました。', k: 'asa pan o tabemashita', m: 'Pagi makan roti.' },
    ],
  },
  g_masendeshita: {
    desc: 'ませんでした adalah bentuk LAMPAU NEGATIF sopan, berarti "tidak melakukan (di masa lalu)". Jangan tertukar dengan ません yang hanya untuk masa sekarang atau akan datang.',
    pola: 'kata kerja (masu-stem) + ませんでした',
    ex: [
      { w: 'きのうは べんきょうしませんでした。', k: 'kinō wa benkyō shimasen deshita', m: 'Kemarin tidak belajar.' },
      { w: 'あさごはんを たべませんでした。', k: 'asagohan o tabemasen deshita', m: 'Tidak makan sarapan.' },
    ],
  },
  g_mashouka_offer: {
    desc: 'ましょうか berarti "mau saya bantu?" — menawarkan bantuan kepada lawan bicara. Berbeda dari ませんか yang mengajak bersama, ましょうか justru pelakunya adalah pembicara.',
    pola: 'kata kerja (masu-stem) + ましょうか',
    ex: [
      { w: 'でんきを けしましょうか。', k: 'denki o keshimashō ka', m: 'Mau saya matikan lampunya?' },
      { w: 'にもつを もちましょうか。', k: 'nimotsu o mochimashō ka', m: 'Mau saya bawa barangnya?' },
    ],
  },
  g_tekara_after: {
    desc: 'てから berarti "setelah melakukan..." — menekankan urutan yang tegas: kegiatan kedua baru boleh terjadi setelah yang pertama selesai.',
    pola: 'kata kerja て + から、kegiatan berikutnya',
    ex: [
      { w: 'ごはんを たべてから、さんぽします。', k: 'gohan o tabete kara, sanpo shimasu', m: 'Setelah makan, berjalan-jalan.' },
      { w: 'しゅくだいを してから、テレビを みます。', k: 'shukudai o shite kara, terebi o mimasu', m: 'Setelah mengerjakan PR, menonton TV.' },
    ],
  },
  g_takotogaaru: {
    desc: 'たことがあります berarti "pernah melakukan" — menyatakan pengalaman. Kalau ingin menyatakan TIDAK pernah, ubah た menjadi ない: たことがありません.',
    pola: 'kata kerja bentuk た + ことが あります',
    ex: [
      { w: 'にほんへ いったことがあります。', k: 'nihon e itta koto ga arimasu', m: 'Pernah pergi ke Jepang.' },
      { w: 'すしを たべたことがあります。', k: 'sushi o tabeta koto ga arimasu', m: 'Pernah makan sushi.' },
    ],
  },
  g_tearimasu: {
    desc: 'てあります menyatakan keadaan yang TERSISA sebagai hasil tindakan seseorang di masa lalu. Fokusnya bukan pada pelakunya, tapi pada kondisi benda sekarang.',
    pola: 'benda が + kata kerja て + あります',
    ex: [
      { w: 'まどが あけてあります。', k: 'mado ga akete arimasu', m: 'Jendela dalam keadaan terbuka.' },
      { w: 'つくえの うえに ほんが おいてあります。', k: 'tsukue no ue ni hon ga oite arimasu', m: 'Di atas meja ada buku terletak.' },
    ],
  },
  g_teokimasu: {
    desc: 'ておきます berarti "melakukan lebih dulu untuk persiapan" — tindakan yang disengaja agar nanti lebih mudah. Sering muncul dalam instruksi kerja.',
    pola: 'kata kerja て + おきます',
    ex: [
      { w: 'まえもって しらべておきます。', k: 'maemotte shirabete okimasu', m: 'Menyelidiki lebih dulu sebagai persiapan.' },
      { w: 'あしたの ために ごはんを つくっておきます。', k: 'ashita no tame ni gohan o tsukutte okimasu', m: 'Memasak lebih dulu untuk besok.' },
    ],
  },
  g_teshimaimashita: {
    desc: 'てしまいました menyatakan tindakan yang sudah selesai dan biasanya TIDAK DIINGINKAN atau disesali. Nadanya seperti "sayangnya sudah terlanjur".',
    pola: 'kata kerja て + しまいました',
    ex: [
      { w: 'ケーキを たべてしまいました。', k: 'kēki o tabeteshimaimashita', m: 'Kuenya sudah terlanjur dimakan.' },
      { w: 'でんしゃに のりおくれてしまいました。', k: 'densha ni noriokureteshimaimashita', m: 'Sayangnya ketinggalan kereta.' },
    ],
  },
  g_temimasu: {
    desc: 'てみます berarti "mencoba melakukan" — mencoba sesuatu untuk melihat hasilnya. Tidak ada jaminan berhasil, hanya keinginan mencoba.',
    pola: 'kata kerja て + みます',
    ex: [
      { w: 'この ふくを きてみます。', k: 'kono fuku o kitemimasu', m: 'Mencoba memakai baju ini.' },
      { w: 'にほんの たべものを たべてみたいです。', k: 'nihon no tabemono o tabetemitai desu', m: 'Ingin mencoba makanan Jepang.' },
    ],
  },
  g_nakerebanaranai: {
    desc: 'なければなりません berarti "harus" — kewajiban yang tidak bisa dihindari. Bentuk kasualnya なきゃ dan versi lebih ringan なくてはいけません.',
    pola: 'kata kerja bentuk ない (tanpa い) + ければなりません',
    ex: [
      { w: 'あした はやく おきなければなりません。', k: 'ashita hayaku okinakereba narimasen', m: 'Besok harus bangun pagi.' },
      { w: 'くすりを のまなければなりません。', k: 'kusuri o nomanakereba narimasen', m: 'Harus minum obat.' },
    ],
  },
  g_naidekudasai: {
    desc: 'ないでください berarti "tolong jangan..." — larangan sopan. Berbeda dari てはいけません yang berupa aturan keras, ini lebih seperti permintaan.',
    pola: 'kata kerja bentuk ない + でください',
    ex: [
      { w: 'ここで しゃしんを とらないでください。', k: 'koko de shashin o toranaide kudasai', m: 'Tolong jangan memotret di sini.' },
      { w: 'しんぱいしないでください。', k: 'shinpai shinaide kudasai', m: 'Tolong jangan khawatir.' },
    ],
  },
  g_teimasen: {
    desc: 'ていません adalah bentuk NEGATIF dari ています, menyatakan kegiatan yang belum atau tidak sedang berlangsung. Sering dipakai bersama まだ untuk "belum".',
    pola: 'kata kerja て + いません',
    ex: [
      { w: 'いま、あめは ふっていません。', k: 'ima, ame wa futte imasen', m: 'Sekarang hujan tidak turun.' },
      { w: 'まだ たべていません。', k: 'mada tabete imasen', m: 'Belum makan.' },
    ],
  },

  // ── VerbFormsExt ────────────────────────────────────────────────────────────
  g_toki_when: {
    desc: 'とき berarti "ketika / saat" — menunjukkan waktu terjadinya sesuatu. Kata kerja sebelum とき memakai bentuk biasa, bukan bentuk sopan.',
    pola: 'kata kerja/sifat biasa + とき、kalimat',
    ex: [
      { w: 'こどものとき、よく あそびました。', k: 'kodomo no toki, yoku asobimashita', m: 'Waktu kecil sering bermain.' },
      { w: 'にほんへ いくとき、カメラを かいます。', k: 'nihon e iku toki, kamera o kaimasu', m: 'Saat pergi ke Jepang, membeli kamera.' },
    ],
  },
  g_tokoro_place: {
    desc: 'ところ bisa berarti "tempat", tapi dalam pola ているところ berarti "sedang dalam proses melakukan". Ada juga たところ untuk "baru saja selesai".',
    pola: 'kata kerja て + いるところ です',
    ex: [
      { w: 'いま ごはんを たべているところです。', k: 'ima gohan o tabete iru tokoro desu', m: 'Sekarang sedang makan.' },
      { w: 'これから でかけるところです。', k: 'korekara dekakeru tokoro desu', m: 'Sekarang mau keluar.' },
    ],
  },
  g_maeni2: {
    desc: 'まえに berarti "sebelum" — kegiatan setelah まえに belum dilakukan. Kata kerja sebelum まえに selalu bentuk kamus (bukan た), meski kejadiannya di masa lalu.',
    pola: 'kata kerja bentuk kamus + まえに、kalimat',
    ex: [
      { w: 'ごはんを たべるまえに、てを あらいます。', k: 'gohan o taberu mae ni, te o araimasu', m: 'Sebelum makan, cuci tangan.' },
      { w: 'ねるまえに、はを みがきます。', k: 'neru mae ni, ha o migakimasu', m: 'Sebelum tidur, sikat gigi.' },
    ],
  },
  g_atode2: {
    desc: 'あとで berarti "sesudah / nanti" — kegiatan pertama sudah selesai lebih dulu. Berbeda dari まえに, kata kerja sebelum あとで memakai bentuk た.',
    pola: 'kata kerja bentuk た + あとで、kalimat',
    ex: [
      { w: 'しゅくだいを したあとで、テレビを みます。', k: 'shukudai o shita ato de, terebi o mimasu', m: 'Setelah mengerjakan PR, menonton TV.' },
      { w: 'ごはんを たべたあとで、くすりを のみます。', k: 'gohan o tabeta ato de, kusuri o nomimasu', m: 'Setelah makan, minum obat.' },
    ],
  },
  g_nagara2: {
    desc: 'ながら berarti "sambil" — dua kegiatan dilakukan bersamaan oleh SATU orang. Kata kerja sebelum ながら memakai bentuk masu-stem, dan kegiatan utamanya ada di belakang.',
    pola: 'kata kerja (masu-stem) + ながら、kegiatan utama',
    ex: [
      { w: 'テレビを みながら、ごはんを たべます。', k: 'terebi o minagara, gohan o tabemasu', m: 'Makan sambil menonton TV.' },
      { w: 'おんがくを ききながら、べんきょうします。', k: 'ongaku o kikinagara, benkyō shimasu', m: 'Belajar sambil mendengarkan musik.' },
    ],
  },
  g_tsumori2: {
    desc: 'つもり berarti "berniat / berencana" — menyatakan maksud yang sudah dipikirkan. Bentuk negatifnya つもりはありません berarti "tidak berniat".',
    pola: 'kata kerja bentuk kamus + つもり です',
    ex: [
      { w: 'らいねん にほんへ いくつもりです。', k: 'rainen nihon e iku tsumori desu', m: 'Berencana pergi ke Jepang tahun depan.' },
      { w: 'あしたは かいものに いくつもりです。', k: 'ashita wa kaimono ni iku tsumori desu', m: 'Besok berniat berbelanja.' },
    ],
  },
  g_tari2: {
    desc: 'たり...たり します berarti "melakukan ini dan itu" — menyebutkan beberapa kegiatan sebagai contoh, bukan urutan lengkap. Bentuknya たり untuk tiap kegiatan.',
    pola: 'kata kerja た + り、kata kerja た + り します',
    ex: [
      { w: 'どようびは テニスを したり、えいがを みたり します。', k: 'doyōbi wa tenisu o shitari, eiga o mitari shimasu', m: 'Hari Sabtu melakukan tenis dan menonton film.' },
      { w: 'やすみの ひは ほんを よんだり、さんぽしたり します。', k: 'yasumi no hi wa hon o yondari, sanposhitari shimasu', m: 'Hari libur membaca buku dan berjalan-jalan.' },
    ],
  },
  g_koto2: {
    desc: 'こと mengubah kata kerja menjadi kata benda, sehingga bisa jadi topik atau pelengkap. Dalam pola しゅみは...こと です, dipakai untuk menyebut hobi.',
    pola: 'kata kerja bentuk kamus + こと です',
    ex: [
      { w: 'わたしの しゅみは ほんを よむことです。', k: 'watashi no shumi wa hon o yomu koto desu', m: 'Hobi saya adalah membaca buku.' },
      { w: 'にほんごを はなすことが できます。', k: 'nihongo o hanasu koto ga dekimasu', m: 'Bisa berbicara bahasa Jepang.' },
    ],
  },
  g_narimasu2: {
    desc: 'なります berarti "menjadi" — menunjukkan perubahan keadaan. Untuk kata sifat い, akhiran い dibuang lalu ditambah く; untuk kata benda dan な-sifat ditambah に.',
    pola: 'kata sifat く / kata benda に + なります',
    ex: [
      { w: 'たなかさんは せんせいに なりました。', k: 'tanaka-san wa sensei ni narimashita', m: 'Tanaka menjadi guru.' },
      { w: 'あしたは さむく なります。', k: 'ashita wa samuku narimasu', m: 'Besok akan menjadi dingin.' },
    ],
  },
  g_shiteimasu2: {
    desc: 'しています adalah bentuk ています dari します, menyatakan kegiatan yang sedang berlangsung atau kebiasaan yang berulang. Jangan tertukar dengan てあります yang menyatakan keadaan.',
    pola: 'kata kerja て + います',
    ex: [
      { w: 'ちちは かいしゃで はたらしています。', k: 'chichi wa kaisha de hataraite imasu', m: 'Ayah bekerja di perusahaan.' },
      { w: 'たなかさんは メガネを かけています。', k: 'tanaka-san wa megane o kakete imasu', m: 'Tanaka memakai kacamata.' },
    ],
  },
};

const existing = JSON.parse(readFileSync(FILE, 'utf8'));
const grammar = JSON.parse(readFileSync(join(ROOT, 'src/data/grammar.json'), 'utf8'));
const grammarIds = new Set(grammar.map((g) => g.id));

const problems = [];
for (const [id, n] of Object.entries(NOTES)) {
  if (!grammarIds.has(id)) problems.push(`id tidak ada di grammar.json: ${id}`);
  if (existing[id]) problems.push(`sudah ada catatan: ${id}`);
  if (!n.desc || n.desc.length < 40) problems.push(`${id}: desc < 40 karakter`);
  if (!n.pola) problems.push(`${id}: pola kosong`);
  if (!Array.isArray(n.ex) || n.ex.length === 0) problems.push(`${id}: ex kosong`);
  for (const e of n.ex || []) {
    if (!e.w || !e.k || !e.m) problems.push(`${id}: contoh tidak lengkap`);
  }
}

// Pastikan SEMUA item grammar punya catatan setelah merge
const merged = { ...existing, ...NOTES };
const missing = grammar.filter((g) => !merged[g.id]?.desc).map((g) => g.id);
if (missing.length) problems.push(`masih tanpa catatan: ${missing.join(', ')}`);

console.log(`catatan baru : ${Object.keys(NOTES).length}`);
console.log(`catatan total: ${Object.keys(merged).length - 1} (tanpa _readme)`);
console.log(`grammar item : ${grammar.length}`);

if (problems.length) {
  console.log('\n✖ MASALAH:');
  for (const p of problems) console.log('  -', p);
  process.exit(1);
}

if (process.argv.includes('--check')) {
  console.log('\n✔ Dry run bersih.');
  process.exit(0);
}

writeFileSync(FILE, JSON.stringify(merged, null, 2) + '\n');
console.log(`\n✔ Ditulis ke src/data/grammarNotes.json`);
