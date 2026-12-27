export const WORKSHOP = {
  name: 'AMIR TECH ROG GLOBAL',
  shortName: 'AMIR TECH',
  subtitle: 'Aircond Kereta Specialist',
  ssm: '202403182465 (KT0572654-K)',
  tagline: 'Fokus pada punca — bukan sekadar tambah gas tanpa pemeriksaan.',
  phoneDisplay: '013-313 3519',
  whatsappNumber: '60133133519',
  websiteUrl: 'https://amirtechrog.my/',
  address: 'Lot 257, Kampung Hutan Banggol, Jalan Pantai Cahaya Bulan, 15350 Kota Bharu, Kelantan.',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=AMIR%20TECH%20ROG%20GLOBAL%20Kampung%20Hutan%20Banggol%20Kota%20Bharu',
  wazeUrl: 'https://waze.com/ul?q=AMIR%20TECH%20ROG%20GLOBAL%20Kampung%20Hutan%20Banggol%20Kota%20Bharu',
  hoursSummary: 'Ahad – Khamis, 10:00 pagi – 6:00 petang (Rehat 1:00 – 2:00 petang) · Jumaat & Sabtu Tutup',
};

export const ANALYTICS_CONFIG = {
  supabaseUrl: 'https://gubkcbnjknvhtntkyrqd.supabase.co',
  publishableKey: 'sb_publishable_Qk4tgU4mN4k5p32lVN3I_w_1VAI7cJP',
};

export const PRIMARY_SYMPTOMS = [
  {
    id: 'kurang_sejuk',
    label: 'Sejuk sikit / lambat sejuk',
    desc: 'Rasa sejuk lemah walaupun sudah lama pasang A/C',
    quickLabel: 'Kurang sejuk',
    icon: 'thermometer',
  },
  {
    id: 'sejuk_jalan_panas_berhenti',
    label: 'Sejuk bila memandu, panas bila berhenti / jem',
    desc: 'Laju okay, tapi bila lampu isyarat atau jem terus panas',
    quickLabel: 'Panas masa jem',
    icon: 'traffic',
  },
  {
    id: 'angin_panas',
    label: 'Keluar angin panas / biasa sahaja',
    desc: 'Angin kuat keluar tetapi langsung tiada rasa sejuk',
    quickLabel: 'Angin panas',
    icon: 'flame',
  },
  {
    id: 'sejuk_kejap_panas',
    label: 'Mula-mula sejuk, lepas 10–20 minit jadi panas',
    desc: 'Sejuk putus-putus atau hilang selepas memandu seketika',
    quickLabel: 'Sejuk kejap',
    icon: 'clock',
  },
  {
    id: 'angin_perlahan',
    label: 'Angin sangat perlahan atau tiada angin',
    desc: 'Sudah naikkan kelajuan kipas, angin tetap lemah',
    icon: 'wind',
  },
  {
    id: 'sebelah_sejuk',
    label: 'Sebelah sejuk, sebelah panas',
    desc: 'Suhu corong kiri dan kanan / depan dan belakang berbeza',
    icon: 'split',
  },
  {
    id: 'bau_atau_air',
    label: 'Berbau busuk / hapak atau air menitik dalam kabin',
    desc: 'Bau tidak menyenangkan atau lantai depan basah',
    quickLabel: 'Berbau / air',
    icon: 'droplet',
  },
  {
    id: 'bunyi_pelik',
    label: 'Ada bunyi pelik bila pasang aircond',
    desc: 'Bunyi ketik, dengung kasar, berdesis atau kipas bising',
    icon: 'volume',
  },
];

export const TIMING_OPTIONS = [
  { id: 'sepanjang_masa', label: 'Sepanjang masa', desc: 'Pagi, malam atau tengah hari tetap sama' },
  { id: 'tengah_hari_panas', label: 'Tengah hari / cuaca panas', desc: 'Malam okay, siang terik jadi tak sejuk' },
  { id: 'waktu_jem', label: 'Waktu berhenti / jem', desc: 'Masa kereta tak bergerak atau idling' },
  { id: 'lepas_lama_guna', label: 'Lepas 10–30 minit memandu', desc: 'Awal perjalanan sejuk, lama-lama lemah' },
  { id: 'baru_hidup', label: 'Baru hidupkan enjin / A/C', desc: 'Terus jadi sejurus tekan butang A/C' },
];

export const SERVICE_HISTORY_OPTIONS = [
  { id: 'tak_pernah_lama', label: 'Sudah lebih 1–2 tahun tak servis', desc: 'Jarang flushing atau tukar filter kabin' },
  { id: 'baru_tambah_gas_cepat_habis', label: 'Baru tambah gas tapi cepat habis', desc: 'Pernah top-up dalam beberapa minggu / bulan lepas' },
  { id: 'baru_servis', label: 'Baru servis / repair baru-baru ini', desc: 'Masalah muncul atau berulang selepas servis' },
  { id: 'tiba_tiba', label: 'Tiba-tiba berlaku tanpa amaran', desc: 'Sebelum ini sejuk elok, terus jadi hari ini' },
];

export const EXTRA_SIGNS = [
  { id: 'bunyi_ketik_tak_jalan', label: 'Bunyi "ketik" berulang / kompressor tak pusing' },
  { id: 'bunyi_kasar_dengung', label: 'Bunyi kasar, geseran atau dengung kuat dari enjin' },
  { id: 'bunyi_berdesis', label: 'Bunyi berdesis ("ssss") di balik dashboard' },
  { id: 'bunyi_blower', label: 'Bunyi kipas bising / bergetar dalam kabin' },
  { id: 'bau_hapak', label: 'Bau hapak, lembap atau masam' },
  { id: 'bau_hangit_kimia', label: 'Bau hangit getah / kabel atau bau kimia tajam' },
  { id: 'air_menitik', label: 'Air menitik / lantai depan sebelah penumpang basah' },
  { id: 'paip_berais', label: 'Paip aircond kelihatan berais / berkabus putih' },
  { id: 'enjin_panas', label: 'Suhu enjin naik / hampir overheat bila pasang A/C' },
  { id: 'lampu_ac_berkelip', label: 'Lampu butang A/C berkelip atau panel error' },
  { id: 'tiada', label: 'Tiada tanda tambahan yang perasan' },
];

export const VEHICLE_BRANDS = [
  'Perodua',
  'Proton',
  'Honda',
  'Toyota',
  'Nissan',
  'Mazda',
  'Mitsubishi',
  'Lain-lain',
];

export const VEHICLE_TYPES = [
  { id: 'petrol_diesel', label: 'Petrol / Diesel', badge: 'R134a standard' },
  { id: 'hybrid_ev', label: 'Hybrid / EV', badge: 'Semakan khas' },
];

export const REFERENCE_PRICING = [
  { category: 'Pemeriksaan', item: 'Pemeriksaan / Diagnosis', price: 'RM50', note: 'Siasat simptom & bacaan tekanan' },
  { category: 'Servis Utama', item: 'Flushing Aircond (Harga Asas)', price: 'RM150', note: 'Upah flushing sahaja (gas & minyak berasingan)' },
  { category: 'Bahan Penyejuk', item: 'Gas R134a', price: 'RM25 / 100g', note: 'Ikut spesifikasi label kenderaan' },
  { category: 'Pelincir', item: 'Minyak Compressor', price: 'RM18 – RM90', note: '30ml RM18 · 50ml RM30 · 100ml RM60 · 150ml RM90' },
  { category: 'Upah & Ujian', item: 'Vacuum + Recharge (Upah)', price: 'RM50 – RM80', note: 'Kosongkan lembapan & isi semula ikut sukatan' },
  { category: 'Upah & Ujian', item: 'Leak Test / UV Dye', price: 'RM50 – RM200', note: 'Ujian kebocoran asas hingga UV dye' },
  { category: 'Komponen', item: 'O-ring / Kebocoran Kecil', price: 'RM50 – RM200+', note: 'Bergantung lokasi sambungan' },
  { category: 'Komponen', item: 'Hose / Paip Aircond', price: 'RM100 – RM600+', note: 'Baiki kebocoran RM100–300+ · Baharu RM150–600+' },
  { category: 'Komponen', item: 'Kipas Condenser / Motor', price: 'RM280 – RM580+', note: 'Penting untuk buang haba masa jem' },
  { category: 'Komponen', item: 'Magnetic Clutch / Coil', price: 'RM250 – RM450+', note: 'Jika kompressor tak engage / clutch terbakar' },
  { category: 'Komponen', item: 'Expansion Valve (TXV)', price: 'RM120 – RM300+', note: 'Kawal aliran gas ke cooling coil' },
  { category: 'Komponen', item: 'Filter Drier + Kerja Berkaitan', price: 'RM250 – RM450+', note: 'Unit sahaja RM80–180+' },
  { category: 'Komponen', item: 'Condenser (Unit Sahaja)', price: 'RM300 – RM1,000+', note: 'Aftermarket RM300–600+ · OEM RM500–1,000+' },
  { category: 'Komponen', item: 'Cooling Coil + Upah Buka Dashboard', price: 'RM650 – RM1,500+', note: 'Unit RM350–900+ · Upah dashboard RM300–600+' },
  { category: 'Komponen', item: 'Repair / Tukar Compressor Recon', price: 'RM350 – RM2,800+', note: 'Repair RM350–800+ · Recon + kerja RM1,200–2,800+' },
];

export const FAULT_CATALOG = {
  gas_leak: {
    id: 'gas_leak',
    title: 'Kebocoran / Kekurangan Gas Aircond',
    shortSummary: 'Paras bahan penyejuk (refrigerant) dipercayai berkurangan akibat bocor halus atau sambungan getah haus.',
    plainExplanation: 'Gas aircond sebenarnya tidak "habis" sendiri seperti petrol. Jika sejuk makin lemah atau cepat hilang selepas tambah gas, biasanya ada kebocoran kecil pada O-ring, paip, condenser, atau cooling coil.',
    workshopChecks: [
      'Baca tekanan Low Pressure (LP) & High Pressure (HP) menggunakan manifold gauge.',
      'Buat ujian kebocoran (leak test / UV dye) pada paip, condenser, O-ring & bahagian kabin.',
      'Semak berat gas sebenar mengikut spesifikasi label kereta anda.',
    ],
    tempTips: [
      'Elakkan sekadar "tambah gas" berulang kali tanpa cari punca bocor — ia membazir dan boleh rosakkan kompressor.',
      'Jangan biarkan sistem kosong terlalu lama supaya lembapan tidak masuk ke dalam paip.',
    ],
    estimatedServices: [
      { label: 'Leak Test / UV Dye', range: 'RM50 – RM200' },
      { label: 'O-ring / Kebocoran Kecil', range: 'RM50 – RM200+' },
      { label: 'Gas R134a (ikut gram)', range: 'RM25 / 100g' },
      { label: 'Hose / Paip Aircond (jika perlu)', range: 'RM100 – RM600+' },
    ],
    baseUrgency: 'medium',
  },
  condenser_fan: {
    id: 'condenser_fan',
    title: 'Kipas Condenser Lemah / Rosak',
    shortSummary: 'Haba di hadapan radiator/condenser gagal dibuang dengan baik ketika kereta berhenti atau bergerak perlahan.',
    plainExplanation: 'Bila kereta laju, angin semula jadi membantu sejukkan condenser. Tetapi bila berhenti atau jem, kipas di hadapan enjin yang buat kerja. Jika kipas lemah atau mati, aircond terus rasa panas dan suhu enjin pun boleh naik.',
    workshopChecks: [
      'Uji pusingan, kelajuan dan arus motor kipas condenser & radiator.',
      'Periksa relay, fius, soket serta sirip condenser sama ada tersumbat kotoran.',
      'Pantau lonjakan tekanan HP ketika enjin idling.',
    ],
    tempTips: [
      'Sentiasa perhatikan meter suhu enjin. Jika menghampiri garisan panas, MATIKAN A/C segera.',
      'Elakkan duduk lama di dalam kereta sambil idling dengan A/C terpasang sehingga diperiksa.',
    ],
    estimatedServices: [
      { label: 'Kipas Condenser / Motor', range: 'RM280 – RM580+' },
      { label: 'Condenser (jika tersumbat/bocor)', range: 'RM300 – RM1,000+' },
    ],
    baseUrgency: 'high',
  },
  magnetic_clutch: {
    id: 'magnetic_clutch',
    title: 'Magnetic Clutch / Coil Kompressor Bermasalah',
    shortSummary: 'Kompressor tidak dapat "melekat" atau gagal berpusing apabila suis A/C ditekan.',
    plainExplanation: 'Di depan kompressor ada suis magnet (magnetic clutch). Jika coil terbakar atau relay/wayar bermasalah, enjin tetap hidup dan angin tetap keluar, tetapi kompressor tidak berputar untuk menghasilkan sejuk.',
    workshopChecks: [
      'Uji bekalan elektrik ke coil kompressor, relay & fius A/C.',
      'Periksa jurang (gap) magnetic clutch, bearing & tanda kesan hangit.',
      'Pastikan suis tekanan (pressure switch) tidak memotong arus akibat gas kosong.',
    ],
    tempTips: [
      'Matikan butang A/C jika terdengar bunyi "ketik" berulang atau bau hangit supaya belt tidak putus.',
      'Jangan paksa pasang A/C semasa cuaca terik jika kompressor sudah tidak engagé.',
    ],
    estimatedServices: [
      { label: 'Magnetic Clutch / Coil', range: 'RM250 – RM450+' },
      { label: 'Gas R134a (jika perlu buka sistem)', range: 'RM25 / 100g' },
    ],
    baseUrgency: 'high',
  },
  compressor_wear: {
    id: 'compressor_wear',
    title: 'Kompressor Lemah / Haus Dalaman',
    shortSummary: 'Keupayaan mampatan kompressor semakin menurun atau bearing/piston dalaman mula berbunyi kasar.',
    plainExplanation: 'Kompressor ialah "jantung" sistem aircond. Jika minyak sudah hitam, kotor, atau kompressor terlalu uzur, ia tidak lagi mampu memampatkan gas dengan kuat — terutama waktu panas terik atau ketika berhenti.',
    workshopChecks: [
      'Analisis perbezaan tekanan LP/HP ketika idle dan pada RPM 1,500–2,000.',
      'Periksa warna minyak kompressor sama ada kelabu/hitam (tanda serbuk besi).',
      'Dengar bunyi bearing, pulley dan badan kompressor semasa operasi.',
    ],
    tempTips: [
      'Jika ada bunyi kasar atau dengung kuat, MATIKAN A/C segera untuk elak serpihan besi merebak ke seluruh paip.',
      'Jangan teruskan tambah gas sebelum keadaan minyak & kompressor disemak.',
    ],
    estimatedServices: [
      { label: 'Repair Compressor', range: 'RM350 – RM800+' },
      { label: 'Flushing Aircond (Asas)', range: 'RM150' },
      { label: 'Tukar Compressor Recon + Kerja', range: 'RM1,200 – RM2,800+' },
    ],
    baseUrgency: 'high',
  },
  dirty_coil_filter: {
    id: 'dirty_coil_filter',
    title: 'Filter Kabin / Cooling Coil Kotor & Berhabuk',
    shortSummary: 'Habuk tebal dan lembapan menyekat aliran udara sejuk serta menjadi punca bau hapak.',
    plainExplanation: 'Cooling coil berada di sebalik dashboard. Apabila filter kabin jarang ditukar, habuk dan kulat melekat pada coil. Ini menyebabkan angin jadi lemah, kurang sejuk dan keluar bau masam atau hapak.',
    workshopChecks: [
      'Periksa keadaan filter kabin (cabin air filter) di belakang laci dashboard.',
      'Semak aliran udara setiap corong & suhu keluar (vent temperature).',
      'Periksa kemungkinan cooling coil bocor atau tersumbat habuk tebal.',
    ],
    tempTips: [
      'Matikan suis A/C (biar kipas sahaja jalan) 2–3 minit sebelum sampai destinasi supaya coil sempat kering.',
      'Elakkan semburan pewangi kuat terus ke dalam corong kerana boleh memerangkap lagi banyak habuk.',
    ],
    estimatedServices: [
      { label: 'Flushing Aircond (Asas)', range: 'RM150' },
      { label: 'Cooling Coil + Upah Buka Dashboard', range: 'RM650 – RM1,500+' },
    ],
    baseUrgency: 'low',
  },
  clogged_drain: {
    id: 'clogged_drain',
    title: 'Saluran Paip Air Aircond Tersumbat',
    shortSummary: 'Air kondensasi tidak dapat keluar ke bawah kereta dan melimpah masuk ke ruang kaki penumpang.',
    plainExplanation: 'Apabila aircond menyejuk, titisan air terhasil secara semula jadi dan sepatutnya mengalir keluar ke bawah kereta melalui paip kecil. Bila paip ini tersumbat oleh lendir atau habuk, air bertakung dan menitik ke atas karpet.',
    workshopChecks: [
      'Periksa & cuci saluran paip buang air (evaporator drain hose).',
      'Semak kotak blower dan alas lantai bagi mengesan lembapan terperangkap.',
      'Pastikan paip buang tidak terlipat atau tersumbat kotoran dari bawah.',
    ],
    tempTips: [
      'Lap kering karpet lantai dan alaskan kain sementara supaya tidak berbau busuk atau berkarat.',
      'Kurangkan penggunaan kipas pada tahap paling perlahan jika air masih menitik.',
    ],
    estimatedServices: [
      { label: 'Pemeriksaan / Diagnosis', range: 'RM50' },
      { label: 'O-ring / Kebocoran Kecil (jika berkaitan)', range: 'RM50 – RM200+' },
    ],
    baseUrgency: 'low',
  },
  txv_icing: {
    id: 'txv_icing',
    title: 'Injap Pengembangan (TXV) / Cooling Coil Berais',
    shortSummary: 'Aliran gas tidak terkawal atau sensor suhu tidak tepat menyebabkan paip membeku selepas lama memandu.',
    plainExplanation: 'Injap TXV mengawal berapa banyak gas sejuk masuk ke cooling coil. Jika ia tersumbat atau sensor beku gagal, ais akan menyelimuti coil — mula-mula sejuk, tetapi bila ais menebal, angin jadi tersumbat dan kabin terasa panas.',
    workshopChecks: [
      'Uji bacaan tekanan LP/HP dan kesan pembekuan pada paip & cooling coil.',
      'Semak prestasi expansion valve (TXV), receiver drier & sensor suhu evaporator.',
      'Periksa sama ada sistem mempunyai lembapan atau kotoran minyak lama.',
    ],
    tempTips: [
      'Jika angin tiba-tiba melemah selepas lama memandu, matikan butang A/C (biar kipas jalan) selama 5 minit untuk cairkan ais.',
      'Elakkan menetapkan suhu pada mod paling rendah ("LO") secara berterusan.',
    ],
    estimatedServices: [
      { label: 'Expansion Valve (TXV)', range: 'RM120 – RM300+' },
      { label: 'Filter Drier + Kerja Berkaitan', range: 'RM250 – RM450+' },
      { label: 'Vacuum + Recharge (Upah)', range: 'RM50 – RM80' },
    ],
    baseUrgency: 'medium',
  },
  blower_motor: {
    id: 'blower_motor',
    title: 'Motor Kipas Blower / Resistor Bermasalah',
    shortSummary: 'Kipas dalaman kabin lemah, berbunyi bising atau gagal berpusing pada kelajuan tertentu.',
    plainExplanation: 'Blower ialah kipas di dalam dashboard yang meniup angin sejuk ke muka anda. Jika motor blower uzur atau resistornya rosak, sistem mungkin masih sejuk tetapi angin keluar sangat perlahan atau langsung senyap.',
    workshopChecks: [
      'Uji semua tahap kelajuan kipas (speed 1 hingga max) dan arus motor blower.',
      'Periksa blower resistor, fius dan soket penyambung di bawah dashboard.',
      'Pastikan tiada daun, tisu atau objek asing masuk ke bilah kipas.',
    ],
    tempTips: [
      'Jika angin hanya keluar pada tahap maksimum (MAX), besar kemungkinan resistor sudah rosak — masih selamat dipandu sementara.',
      'Matikan suis blower jika terdengar bunyi geseran kuat atau terhidu bau wayar panas.',
    ],
    estimatedServices: [
      { label: 'Pemeriksaan / Diagnosis', range: 'RM50' },
      { label: 'Anggaran baik pulih komponen dalaman', range: 'Disahkan selepas pemeriksaan' },
    ],
    baseUrgency: 'low',
  },
  needs_flushing: {
    id: 'needs_flushing',
    title: 'Minyak & Sistem Kotor (Perlu Flushing)',
    shortSummary: 'Minyak kompressor lama, lembapan atau kekotoran dalaman menurunkan kecekapan penyejukan.',
    plainExplanation: 'Sama seperti minyak enjin, minyak kompressor dan bahan dalam sistem aircond juga akan teroksida bila lama tidak diservis. Apabila sistem menjadi kotor dan berat, sejuk akan terasa "suam-suam kuku" terutama waktu tengah hari.',
    workshopChecks: [
      'Periksa warna serta tahap minyak kompressor semasa proses diagnosis.',
      'Sahkan prestasi pemindahan haba condenser dan tekanan kerja sistem.',
      'Cadangkan flushing menyeluruh hanya jika benar-benar sesuai dengan keadaan kereta.',
    ],
    tempTips: [
      'Parkir di tempat teduh bila boleh dan buka sedikit tingkap 1–2 minit awal sebelum memasang A/C supaya haba cepat keluar.',
      'Tukar filter kabin secara berkala untuk bantu ringankan beban sistem.',
    ],
    estimatedServices: [
      { label: 'Flushing Aircond (Harga Asas AMIR TECH)', range: 'RM150' },
      { label: 'Gas R134a (berasingan)', range: 'RM25 / 100g' },
      { label: 'Minyak Compressor (berasingan)', range: 'RM18 – RM90' },
    ],
    baseUrgency: 'low',
  },
  electrical_blend_door: {
    id: 'electrical_blend_door',
    title: 'Masalah Kawalan Suhu / Blend Door / Pendawaian',
    shortSummary: 'Pintu campur angin (blend door), sensor kabin atau litar kawalan A/C gagal bertindak balas dengan betul.',
    plainExplanation: 'Kereta moden menggunakan motor kecil dan sensor untuk melaraskan suhu kiri/kanan. Jika motor pintu angin tersangkut, sensor suhu ralat, atau ada masalah litar, sebelah boleh jadi panas manakala sebelah lagi sejuk atau lampu A/C berkelip.',
    workshopChecks: [
      'Imbas kod ralat (diagnostic scan) jika ada lampu A/C berkelip atau panel digital.',
      'Uji pergerakan actuator blend door, relay, suis tekanan & pendawaian.',
      'Bandingkan suhu setiap corong menggunakan termometer digital.',
    ],
    tempTips: [
      'Cuba matikan enjin & suis A/C seketika, kemudian hidupkan semula untuk melihat sama ada simptom kekal.',
      'Ambil gambar atau video ringkas jika lampu A/C berkelip supaya mudah ditunjukkan kepada bengkel.',
    ],
    estimatedServices: [
      { label: 'Pemeriksaan / Diagnosis', range: 'RM50' },
      { label: 'Kos komponen kawalan / elektrik', range: 'Disahkan selepas pemeriksaan' },
    ],
    baseUrgency: 'medium',
  },
};

export const HYBRID_EV_ADVISORY = {
  title: 'Nota Khas Kenderaan Hybrid / EV',
  body: 'Sistem aircond Hybrid / EV menggunakan kompressor elektrik voltan tinggi serta bahan penyejuk khusus (kadang kala bukan R134a, contohnya R1234yf atau R744). Minyak kompressor juga wajib jenis penebat (POE/ND-11). Sila sahkan dengan AMIR TECH sebelum sebarang kerja tambah gas atau flushing dilakukan.',
};
