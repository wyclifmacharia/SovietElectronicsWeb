
const { sql, getPool } = require("../config/db");

const recordVisitor = async (visitorId) => {
  const pool = getPool();

  await pool
    .request()
    .input("visitorId", sql.UniqueIdentifier, visitorId)
    .query(`
      SET XACT_ABORT ON;

      BEGIN TRY
        BEGIN TRANSACTION;

        UPDATE dbo.website_visitors
        WITH (UPDLOCK, SERIALIZABLE)
        SET last_seen_at = SYSUTCDATETIME()
        WHERE visitor_id = @visitorId;

        IF @@ROWCOUNT = 0
        BEGIN
          INSERT INTO dbo.website_visitors (visitor_id)
          VALUES (@visitorId);
        END;

        COMMIT TRANSACTION;
      END TRY
      BEGIN CATCH
        IF @@TRANCOUNT > 0
          ROLLBACK TRANSACTION;

        THROW;
      END CATCH;
    `);
};

module.exports = {
  recordVisitor,
};
