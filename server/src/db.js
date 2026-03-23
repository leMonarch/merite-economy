import mysql from 'mysql2/promise';

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST ?? 'localhost',
  port: Number(process.env.MYSQL_PORT ?? 3306),
  user: process.env.MYSQL_USER ?? 'root',
  password: process.env.MYSQL_PASSWORD ?? '',
  database: process.env.MYSQL_DATABASE ?? 'merite_economy',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

let connected = false;

export const db = {
  get pool() {
    return pool;
  },
  get connected() {
    return connected;
  },
  async query(sql, params) {
    const [rows] = await pool.execute(sql, params);
    return rows;
  },
};

pool.getConnection()
  .then((conn) => {
    conn.release();
    connected = true;
    console.log('MySQL connected');
  })
  .catch((err) => {
    console.error('MySQL connection failed:', err.message);
  });
