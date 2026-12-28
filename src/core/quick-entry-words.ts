// Words that reveal the category of a quick entry, or that it is income, in every language of the app.
// Separated by spaces. Plurals that only add "s", accents, and the Arabic article need no word of their own.
import type { Locale } from "@/i18n";
import type { Category } from "./quick-entry";

export type Kind = Exclude<Category, "other"> | "income";

export const WORDS: Record<Locale, Record<Kind, string>> = {
  en: {
    income: "income salary wage paycheck bonus allowance received",
    food: "food meal breakfast lunch dinner supper snack coffee tea drink juice milk bread rice noodle egg meat chicken fish fruit vegetable pizza burger groceries grocery restaurant cafe",
    transport: "transport transportation fuel petrol gasoline parking toll taxi cab uber grab bus train metro subway ferry flight fare",
    shopping: "shopping clothes shirt pants dress shoe bag hat",
    bills: "bill electricity water gas internet wifi phone rent installment insurance mortgage loan subscription tax taxes",
    entertainment: "entertainment movie cinema film game concert netflix spotify music party museum theater theatre karaoke",
    health: "health medicine doctor pharmacy clinic hospital dentist vitamin gym",
  },
  id: {
    income: "pemasukan gaji bonus terima masuk upah thr",
    food: "makan makanan minum minuman kopi teh sarapan jajan nasi bakso mie ayam roti telur ikan daging buah sayur susu jus camilan warteg restoran",
    transport: "transportasi bensin parkir tol ojek ojol gojek grab taksi bus kereta krl mrt lrt angkot transjakarta pesawat",
    shopping: "belanja baju celana sepatu tas kaos jaket",
    bills: "tagihan listrik air pulsa kuota internet wifi kos kontrakan sewa cicilan asuransi pajak bpjs",
    entertainment: "hiburan nonton bioskop film game konser netflix spotify karaoke",
    health: "kesehatan obat dokter apotek vitamin klinik puskesmas",
  },
  // Chinese has no spaces, so these are found anywhere in the text.
  zh: {
    income: "收入 工资 薪水 薪资 奖金 津贴 收到",
    food: "餐饮 吃饭 早饭 早餐 午饭 午餐 晚饭 晚餐 夜宵 外卖 零食 咖啡 奶茶 茶 饮料 水果 蔬菜 买菜 面包 米饭 面条 牛奶 鸡蛋 肉 饭 餐",
    transport: "交通 地铁 公交 出租车 打车 滴滴 火车 高铁 飞机 机票 加油 停车 过路费 车票",
    shopping: "购物 衣服 裤子 裙子 鞋 包包 帽子 淘宝 京东",
    bills: "账单 电费 水费 燃气 煤气 房租 租金 话费 网费 宽带 保险 贷款 分期 物业",
    entertainment: "娱乐 电影 游戏 演唱会 音乐 唱歌 网飞 博物馆",
    health: "健康 药 医生 医院 看病 诊所 牙医 维生素 健身",
  },
  hi: {
    income: "आमदनी आय वेतन तनख्वाह सैलरी बोनस पगार",
    food: "खाना भोजन नाश्ता लंच डिनर चाय कॉफी दूध पानी जूस रोटी चावल दाल सब्जी फल अंडा मांस चिकन मछली मिठाई राशन किराना रेस्टोरेंट",
    transport: "यातायात परिवहन पेट्रोल डीजल पार्किंग टोल टैक्सी ऑटो रिक्शा बस ट्रेन मेट्रो फ्लाइट",
    shopping: "खरीदारी शॉपिंग कपड़े कपड़ा जूते जूता बैग शर्ट साड़ी",
    bills: "बिल बिजली गैस इंटरनेट वाईफाई फोन रिचार्ज किराया किस्त बीमा लोन",
    entertainment: "मनोरंजन फिल्म सिनेमा मूवी गेम संगीत कॉन्सर्ट पार्टी",
    health: "स्वास्थ्य दवा दवाई डॉक्टर अस्पताल क्लिनिक विटामिन जिम",
  },
  es: {
    income: "ingreso salario sueldo nomina bono paga aguinaldo",
    food: "comida desayuno almuerzo cena merienda cafe te bebida jugo zumo leche agua pan arroz huevo carne pollo pescado fruta verdura pizza restaurante supermercado",
    transport: "transporte gasolina combustible parking aparcamiento estacionamiento peaje taxi autobus bus tren metro vuelo pasaje",
    shopping: "compra ropa camisa pantalon pantalones vestido zapato bolso",
    bills: "factura electricidad luz gas internet wifi telefono alquiler renta cuota seguro hipoteca prestamo impuesto",
    entertainment: "ocio entretenimiento cine pelicula juego concierto musica fiesta museo teatro",
    health: "salud medicina medicamento medico doctor farmacia clinica hospital dentista vitamina gimnasio",
  },
  ar: {
    income: "دخل راتب مرتب معاش مكافأة علاوة استلام",
    food: "طعام أكل فطور إفطار غداء عشاء قهوة شاي عصير حليب ماء خبز أرز بيض لحم دجاج سمك فواكه خضار بقالة مطعم وجبة",
    transport: "مواصلات نقل بنزين وقود موقف تاكسي أوبر كريم حافلة باص قطار مترو طيران",
    shopping: "تسوق ملابس قميص بنطلون فستان حذاء أحذية حقيبة",
    bills: "فواتير فاتورة كهرباء مياه غاز إنترنت نت هاتف جوال إيجار قسط أقساط تأمين قرض",
    entertainment: "ترفيه سينما فيلم لعبة ألعاب حفلة موسيقى متحف",
    health: "صحة دواء أدوية طبيب دكتور صيدلية عيادة مستشفى فيتامين نادي",
  },
  fr: {
    income: "revenu salaire paie prime bonus recu",
    food: "repas nourriture dejeuner diner gouter cafe the boisson jus lait eau pain riz oeuf viande poulet poisson fruit legume pizza restaurant resto courses epicerie",
    transport: "transport essence carburant parking stationnement peage taxi bus train metro tram vol",
    shopping: "achat vetement chemise pantalon robe chaussure sac",
    bills: "facture electricite gaz internet wifi telephone loyer mensualite assurance credit pret impot abonnement",
    entertainment: "loisir cinema film jeu jeux concert musique fete musee theatre",
    health: "sante medicament medecin docteur pharmacie clinique hopital dentiste vitamine gym",
  },
  bn: {
    income: "আয় বেতন মাইনে বোনাস মজুরি",
    food: "খাবার খাওয়া নাশতা নাস্তা চা কফি দুধ পানি জুস রুটি ভাত চাল ডাল ডিম মাংস মুরগি মাছ ফল সবজি বাজার মিষ্টি রেস্টুরেন্ট",
    transport: "যাতায়াত পরিবহন পেট্রোল পার্কিং টোল ট্যাক্সি রিকশা সিএনজি বাস ট্রেন মেট্রো উবার বিমান",
    shopping: "কেনাকাটা শপিং কাপড় জামা শার্ট শাড়ি জুতা জুতো ব্যাগ",
    bills: "বিল বিদ্যুৎ কারেন্ট গ্যাস ইন্টারনেট ওয়াইফাই ফোন রিচার্জ ভাড়া কিস্তি বীমা ঋণ",
    entertainment: "বিনোদন সিনেমা মুভি গেম কনসার্ট গান পার্টি",
    health: "স্বাস্থ্য ওষুধ ঔষধ ডাক্তার হাসপাতাল ক্লিনিক ফার্মেসি ভিটামিন জিম",
  },
  pt: {
    income: "receita renda salario bonus pagamento recebi",
    food: "alimentacao comida refeicao almoco jantar lanche cafe cha bebida suco leite agua pao arroz ovo carne frango peixe fruta verdura pizza restaurante mercado supermercado",
    transport: "transporte gasolina combustivel estacionamento pedagio taxi uber onibus trem metro voo passagem",
    shopping: "compra roupa camisa calca vestido sapato bolsa",
    bills: "conta luz eletricidade gas internet wifi telefone celular aluguel parcela seguro emprestimo imposto",
    entertainment: "lazer cinema filme jogo show musica festa museu teatro",
    health: "saude remedio medico doutor farmacia clinica hospital dentista vitamina academia",
  },
  ur: {
    income: "آمدنی تنخواہ بونس اجرت",
    food: "کھانا ناشتہ چائے کافی دودھ پانی جوس روٹی چاول دال انڈا گوشت چکن مچھلی پھل سبزی مٹھائی راشن ریسٹورنٹ",
    transport: "رفت پٹرول پیٹرول پارکنگ ٹول ٹیکسی رکشہ بس ٹرین میٹرو پرواز",
    shopping: "خریداری شاپنگ کپڑے قمیض جوتے جوتا بیگ",
    bills: "بل بجلی گیس انٹرنیٹ فون ریچارج کرایہ قسط بیمہ قرض",
    entertainment: "تفریح فلم سینما گیم موسیقی پارٹی",
    health: "صحت دوا دوائی ڈاکٹر ہسپتال کلینک فارمیسی وٹامن جم",
  },
};

/** "And" between two entries. English and Indonesian always work, the others only in their own language. */
export const AND: Record<Locale, string> = {
  en: "and",
  id: "dan",
  zh: "和",
  hi: "और",
  es: "y",
  ar: "و",
  fr: "et",
  bn: "এবং|আর",
  pt: "e",
  ur: "اور",
};
