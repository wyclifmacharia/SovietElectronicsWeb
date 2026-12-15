'use strict';

const { sql, getPool } = require('../config/db');

async function getBookingTrend(req, res, next) {
  try {
    const days = Number(req.query.days ?? 14);
    if (![7, 14, 30].includes(days)) {
      return res.status(400).json({
        success: false,
        message: 'days must be 7, 14 or 30',
      });
    }

    const pool = getPool();
    const result = await pool.request()
      .input('days', sql.Int, days)
      .query(`
        WITH dates AS (
          SELECT 0 AS i
          UNION ALL
          SELECT i + 1 FROM dates WHERE i + 1 < @days
        ), counts AS (
          SELECT CAST(created_at AS date) AS booking_date,
                 COUNT_BIG(*) AS booking_count
          FROM dbo.bookings
          WHERE created_at >= DATEADD(day, 1 - @days, CAST(SYSDATETIME() AS date))
            AND created_at < DATEADD(day, 1, CAST(SYSDATETIME() AS date))
          GROUP BY CAST(created_at AS date)
        )
        SELECT
          CONVERT(varchar(10), DATEADD(day, d.i,
            DATEADD(day, 1 - @days, CAST(SYSDATETIME() AS date))), 23) AS day,
          CAST(COALESCE(c.booking_count, 0) AS int) AS total
        FROM dates d
        LEFT JOIN counts c
          ON c.booking_date = DATEADD(day, d.i,
            DATEADD(day, 1 - @days, CAST(SYSDATETIME() AS date)))
        ORDER BY d.i ASC
        OPTION (MAXRECURSION 100);
      `);

    return res.status(200).json({
      success: true,
      metric: 'bookings_created',
      days,
      refreshIntervalSeconds: 30,
      points: result.recordset,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getBookingTrend };
