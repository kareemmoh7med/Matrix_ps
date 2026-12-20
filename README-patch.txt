تحديث النسخة 7 لنسخة تجريبية عامة (4 ملفات فقط)
1) ارفع المحتويات على GitHub كما هي: src/app/login/LoginForm.js (يستبدل القديم) + 3 ملفات في scripts
2) Codespaces: git pull
3) node --env-file=.env.local scripts/check-connection.mjs
4) node --env-file=.env.local scripts/seed-demo.mjs
