// إضافة اختيارية للنسخة 7: تملأ قاعدة بيانات تجريبية منفصلة ببيانات وهمية + حسابين تجريبيين.
// لا تغيّر كود الموقع. التشغيل (من Codespaces بعد ما يكون .env.local فيه MONGODB_URI لقاعدة اسمها فيه demo):
//   node --env-file=.env.local scripts/seed-demo.mjs            (أول مرة)
//   node --env-file=.env.local scripts/seed-demo.mjs --reset    (إعادة البيانات التجريبية من الأول)
import crypto from 'node:crypto';
import { buildDemoData } from './demo-data.mjs';

if (process.argv.includes('--dry')) {
  const d = buildDemoData({ now: new Date(), newId: () => crypto.randomUUID() });
  console.log(`dry-run: ${d.products.length} منتج، ${d.warehouse.length} صنف مخزن، ${d.movements.length} حركة، ${d.sales.length} فاتورة`);
  process.exit(0);
}

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('❌ MONGODB_URI غير موجود. تأكد من ملف .env.local');
  process.exit(1);
}
const reset = process.argv.includes('--reset');
const { default: mongoose } = await import('mongoose');
const { default: bcrypt } = await import('bcryptjs');

function randomPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  for (;;) {
    let p = '';
    for (let i = 0; i < 12; i++) p += chars[crypto.randomInt(chars.length)];
    if (/[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p)) return p;
  }
}

await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
const db = mongoose.connection.db;
const dbName = mongoose.connection.name;

// أمان: يرفض العمل على قاعدة الموقع الحقيقية
if (!/demo/i.test(dbName)) {
  console.error(`❌ اسم قاعدة البيانات "${dbName}" لا يحتوي على demo. استخدم قاعدة منفصلة (مثلاً matrix_demo) في MONGODB_URI.`);
  process.exit(1);
}

if (reset) {
  for (const c of ['products', 'sales', 'warehouseitems', 'warehousemovements', 'monthlysummaries']) await db.collection(c).deleteMany({});
} else if ((await db.collection('products').countDocuments({})) > 0) {
  console.log('ℹ️  فيه بيانات موجودة بالفعل. استخدم --reset لإعادة البيانات التجريبية من الأول.');
  await mongoose.disconnect();
  process.exit(0);
}

const given = (process.env.DEMO_PASSWORD || '').trim();
if (given && given.length < 8) {
  console.error('❌ DEMO_PASSWORD لازم يكون 8 حروف على الأقل');
  process.exit(1);
}
const password = given || randomPassword();
const passwordHash = await bcrypt.hash(password, 12);

const users = db.collection('users');
await users.createIndex({ username: 1 }, { unique: true });
for (const u of [
  { username: 'demo', displayName: 'مستخدم تجريبي (مالك)', role: 'owner', branch: null },
  { username: 'demobranch', displayName: 'فرع تجريبي', role: 'branch', branch: 'fada' },
]) {
  await users.updateOne(
    { username: u.username },
    {
      $set: { ...u, passwordHash, active: true, failedAttempts: 0, lockUntil: null, updatedAt: new Date() },
      $setOnInsert: { lastLoginAt: null, createdAt: new Date(), __v: 0 },
      $inc: { tokenVersion: 1 },
    },
    { upsert: true }
  );
}

const data = buildDemoData({ now: new Date(), newId: () => new mongoose.Types.ObjectId() });
await db.collection('products').insertMany(data.products);
await db.collection('warehouseitems').insertMany(data.warehouse);
await db.collection('warehousemovements').insertMany(data.movements);
await db.collection('sales').insertMany(data.sales);
await db.collection('products').createIndex({ barcode: 1 }, { unique: true });
await db.collection('warehouseitems').createIndex({ barcode: 1 }, { unique: true });

console.log(`\n✅ تمت تهيئة النسخة التجريبية: ${data.products.length} منتج، ${data.warehouse.length} صنف في المخزن، ${data.sales.length} فاتورة.`);
console.table([
  { 'اسم المستخدم': 'demo', 'الدور': 'مالك (يرى كل الفروع والتقارير والمخزن)', 'كلمة المرور': password },
  { 'اسم المستخدم': 'demobranch', 'الدور': 'فرع (يرى مخزون الكل ويعدّل فرعه فقط)', 'كلمة المرور': password },
]);
await mongoose.disconnect();
