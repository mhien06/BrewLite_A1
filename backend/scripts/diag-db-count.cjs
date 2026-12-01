require('dotenv').config();
const { Client } = require('pg');
const c = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
c.connect()
  .then(() => c.query('select (select count(*) from "Product") p, (select count(*) from "Ingredient") i'))
  .then((r) => console.log(r.rows[0]))
  .catch((e) => console.log(e.message))
  .finally(() => c.end());

