const sql = require("mssql");

const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  port: Number(process.env.DB_PORT) || 1433,
  database: process.env.DB_NAME,

  options: {
    encrypt: process.env.DB_ENCRYPT === "true",
    trustServerCertificate:
      process.env.DB_TRUST_SERVER_CERTIFICATE === "true",
  },

  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

let pool;

const connectDatabase = async () => {
  try {
    if (pool) {
      return pool;
    }

    pool = await sql.connect(dbConfig);

    console.log("SQL Server connected successfully");

    return pool;
  } catch (error) {
    console.error("SQL Server connection failed:");
    console.error(error.message);

    throw error;
  }
};

const getPool = () => {
  if (!pool) {
    throw new Error("Database connection has not been initialized.");
  }

  return pool;
};

module.exports = {
  sql,
  connectDatabase,
  getPool,
};