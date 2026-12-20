// فحص سريع: ليه الموقع مش شغال؟ (من Codespaces)
//   node --env-file=.env.local scripts/check-connection.mjs
import mongoose from 'mongoose';

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.log('❌ MONGODB_URI غير موجود في ملف .env.local');
  process.exit(1);
}
console.log('الرابط:', uri.replace(/\/\/([^:]+):[^@]*@/, '//$1:****@'));
if (/[<>]/.test(uri)) console.log('⚠️  الرابط فيه علامات < > لازم تتشال (واستبدل <password> بالباسورد الفعلي)');
if (/\s/.test(uri)) console.log('⚠️  الرابط فيه مسافات لازم تتشال');
if (!/mongodb(\+srv)?:\/\/[^/]+\/[^?]+/.test(uri)) console.log('⚠️  الرابط ناقص اسم قاعدة البيانات بعد / وقبل علامة ؟ (مثلاً /matrix_demo)');

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  const db = mongoose.connection.db;
  console.log('✅ الاتصال نجح. قاعدة البيانات:', mongoose.connection.name);
  const cols = (await db.listCollections().toArray()).map((c) => c.name);
  console.log('الجداول:', cols.join(', ') || '(فاضية)');
  const users = await db.collection('users').find({}, { projection: { username: 1, role: 1, active: 1 } }).toArray();
  console.log('المستخدمون:', users.map((u) => `${u.username} (${u.role}${u.active === false ? '، معطّل' : ''})`).join('، ') || '(مفيش مستخدمين: شغّل seed-demo.mjs)');
} catch (e) {
  console.log('❌ فشل الاتصال:', e.message);
  const m = e.message || '';
  if (/bad auth|Authentication failed/i.test(m)) console.log('→ اسم المستخدم أو الباسورد غلط، أو مستخدم قاعدة البيانات اتمسح. راجع Atlas ← Database Access.');
  else if (/ENOTFOUND|querySrv|getaddrinfo/i.test(m)) console.log('→ عنوان الـ Cluster في الرابط غلط. انسخ الرابط من Atlas ← Connect ← Drivers من جديد.');
  else if (/timed out|ECONNREFUSED|ReplicaSetNoPrimary|Server selection/i.test(m)) console.log('→ Atlas رافض الاتصال: فعّل 0.0.0.0/0 في Network Access (في نفس الـ Project)، أو الـ Cluster واقف مؤقتاً (اضغط Resume).');
  process.exitCode = 1;
}

const js = process.env.JWT_SECRET;
if (js) console.log(js.length >= 32 ? `✅ JWT_SECRET طوله ${js.length}` : `❌ JWT_SECRET قصير (${js.length}). لازم 32 حرف أو أكتر`);
else console.log('ℹ️  JWT_SECRET مش موجود في .env.local. لازم يكون موجود في Vercel (32 حرف أو أكتر)');
await mongoose.disconnect().catch(() => {});
process.exit(process.exitCode || 0);
