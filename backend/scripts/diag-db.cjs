// Chẩn đoán kết nối DB (không in mật khẩu). Chạy: node scripts/diag-db.cjs [--connect]
require('dotenv').config();
const raw = process.env.DATABASE_URL;
if (!raw) {
  console.log('THIẾU DATABASE_URL trong backend/.env');
  process.exit(1);
}
const quoted = /^["'].*["']$/.test(raw.trim());
const hasSpace = raw !== raw.trim();
let u;
try {
  u = new URL(raw);
} catch (e) {
  console.log('URL KHÔNG HỢP LỆ:', e.message, '(thường do ký tự đặc biệt trong mật khẩu chưa được encode)');
  process.exit(1);
}
const info = {
  protocol: u.protocol, 
  user: u.username,
  passwordLength: u.password.length,
  host: u.hostname,
  hostIsInternal: !u.hostname.includes('.'),
  port: u.port || '(mặc định 5432)',
  database: u.pathname.replace('/', ''),
  params: u.search,
  quotedValue: quoted,
  leadingTrailingSpace: hasSpace,
};
console.log(info);
if (info.hostIsInternal) {
  console.log('=> Host không có domain: đây là Internal URL của Render, chỉ dùng được trong Render. Từ Windows phải dùng External URL (dpg-xxx.<region>-postgres.render.com).');
}
if (!/sslmode=|ssl=/.test(u.search)) {
  console.log('=> Chưa có sslmode. Render yêu cầu SSL khi kết nối External.');
}

if (process.argv.includes('--connect')) {
  const { Client } = require('pg');
  const client = new Client({
    connectionString: raw,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15000,
  });
  client
    .connect()
    .then(() => client.query('select current_database() db, current_user usr, version() v'))
    .then((r) => {
      console.log('KẾT NỐI OK:', r.rows[0]);
      return client.query("select count(*)::int n from information_schema.tables where table_schema='public'");
    })
    .then((r) => console.log('Số bảng trong schema public:', r.rows[0].n))
    .catch((e) => console.log('LỖI KẾT NỐI:', e.code, e.message))
    .finally(() => client.end().catch(() => {}));
}

