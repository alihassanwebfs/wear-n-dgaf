import mysql from 'mysql2/promise';

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'wear_n_dgaf',
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
  enableKeepAlive: true,
  ssl: process.env.DB_SSL === 'true'
    ? { rejectUnauthorized: true }
    : undefined
});

pool.getConnection()
  .then(connection => {
    console.log('MySQL database connected successfully!');
    connection.release();
  })
  .catch(error => {
    console.error('MySQL connection failed:', error.code, error.message);
  });

export default pool;
