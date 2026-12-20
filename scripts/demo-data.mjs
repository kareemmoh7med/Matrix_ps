// مولّد بيانات تجريبية (وهمية) للنسخة العامة من الموقع. نفس الناتج في كل مرة (seed ثابت) مع تواريخ نسبية لوقت التشغيل.
const BRANCHES = ['fada', 'hanfeya', 'bianki'];

// [اسم, سعر بيع, تكلفة]
const CATALOG = [
  ['كابل شحن USB-C سريع 1م', 85, 48], ['شاحن جداري 25 وات', 240, 150], ['سماعة بلوتوث لاسلكية', 420, 265],
  ['باور بانك 10000 mAh', 560, 360], ['ماوس لاسلكي هادئ', 310, 190], ['فلاشة 64 جيجا USB 3.0', 180, 105],
  ['حافظة موبايل شفافة', 60, 28], ['واقي شاشة زجاج', 45, 18], ['كشاف LED قابل للشحن', 275, 170],
  ['ستاند موبايل مكتب', 95, 52], ['كارت ذاكرة 128 جيجا', 330, 215], ['سماعة سلكية Type-C', 150, 82],
  ['كابل HDMI 2 متر', 120, 70], ['لوحة مفاتيح لاسلكية', 380, 235], ['حامل لابتوب قابل للطي', 290, 175],
  ['محول OTG Type-C', 40, 16], ['سبيكر بلوتوث صغير', 480, 300], ['شاحن سيارة مزدوج', 130, 72],
];

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const round2 = (n) => Math.round(n * 100) / 100;

// newId: دالة تُرجع _id جديد (ObjectId في السكربت الفعلي)
export function buildDemoData({ now = new Date(), newId, days = 21 } = {}) {
  const rand = rng(20261029);
  const int = (a, b) => a + Math.floor(rand() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const ts = (d) => new Date(d);

  const products = CATALOG.map(([name, price, cost], i) => ({
    _id: newId(),
    barcode: `62210010${String(i * 7 + 11).padStart(5, '0')}`,
    name,
    price,
    cost,
    notes: '',
    stock: { fada: int(0, 40), hanfeya: int(0, 40), bianki: int(0, 40) },
    lowStockThreshold: 5,
    lastUpdated: ts(now),
    __v: 0,
  }));
  // نتأكد إن فيه أمثلة واضحة لمخزون منخفض ونافد (للتنبيهات)
  products[2].stock.bianki = 0;
  products[8].stock.hanfeya = 0;
  products[7].stock.fada = 2;
  products[1].stock.hanfeya = 3;

  const warehouse = CATALOG.slice(0, 10).map(([name, price, cost], i) => ({
    _id: newId(),
    barcode: products[i].barcode,
    name,
    price,
    cost,
    notes: '',
    qty: int(40, 600),
    createdAt: ts(now),
    updatedAt: ts(now),
    __v: 0,
  }));

  const movements = [];
  const types = ['receive', 'transfer', 'return', 'adjust'];
  for (let i = 0; i < 14; i++) {
    const w = warehouse[i % warehouse.length];
    const type = types[i % types.length];
    const qty = int(5, 60);
    const before = w.qty + (type === 'transfer' ? qty : -qty);
    movements.push({
      _id: newId(),
      item: w._id,
      barcode: w.barcode,
      name: w.name,
      type,
      qty,
      qtyBefore: Math.max(0, before),
      qtyAfter: w.qty,
      branch: type === 'transfer' || type === 'return' ? pick(BRANCHES) : null,
      note: type === 'adjust' ? 'جرد شهري' : '',
      byName: 'مستخدم تجريبي (مالك)',
      createdAt: ts(now - (i * 11 + 3) * 3600000),
    });
  }

  const sales = [];
  const dayMs = 86400000;
  for (let d = days - 1; d >= 0; d--) {
    for (const branch of BRANCHES) {
      const n = int(6, 22);
      for (let k = 0; k < n; k++) {
        const nItems = int(1, 4);
        const used = new Set();
        const items = [];
        while (items.length < nItems) {
          const p = pick(products);
          if (used.has(p.barcode)) continue;
          used.add(p.barcode);
          items.push({ product: p._id, barcode: p.barcode, name: p.name, price: p.price, cost: p.cost, qty: int(1, 3) });
        }
        const subtotal = round2(items.reduce((s, x) => s + x.price * x.qty, 0));
        const costTotal = round2(items.reduce((s, x) => s + x.cost * x.qty, 0));
        const discount = rand() < 0.15 ? Math.min(subtotal, pick([5, 10, 20, 25])) : 0;
        const total = round2(subtotal - discount);
        // وقت عشوائي من 8 صباحاً لـ 9 مساءً بتوقيت القاهرة تقريباً (6 إلى 19 UTC)
        const when = new Date(now.getTime() - d * dayMs);
        when.setUTCHours(int(6, 19), int(0, 59), int(0, 59), 0);
        if (when > now) continue; // لا فواتير في المستقبل (اليوم الحالي)
        sales.push({
          _id: newId(),
          branch,
          items,
          subtotal,
          discount,
          total,
          costTotal,
          profit: round2(total - costTotal),
          paymentMethod: pick(['cash', 'cash', 'cash', 'card', 'wallet']),
          cashierName: `كاشير ${BRANCHES.indexOf(branch) + 1}`,
          createdAt: when,
          updatedAt: when,
          __v: 0,
        });
      }
    }
  }
  sales.sort((a, b) => a.createdAt - b.createdAt);
  return { products, warehouse, movements, sales };
}
