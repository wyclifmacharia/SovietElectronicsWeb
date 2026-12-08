const { sql, getPool } = require("../config/db");

// Permitted administrative status transitions.
const ALLOWED_TRANSITIONS = {
  NEW: ["READ", "ARCHIVED"],
  READ: ["REPLIED", "ARCHIVED"],
  REPLIED: ["ARCHIVED"],
  ARCHIVED: [],
};

// ============================================
// LOCK A MESSAGE INSIDE A TRANSACTION
// ============================================

const getLockedMessage = async (transaction, id) => {
  const result = await new sql.Request(transaction)
    .input("id", sql.BigInt, id)
    .query(`
      SELECT
        id,
        status,
        admin_notes AS adminNotes,
        replied_at AS repliedAt
      FROM dbo.contact_messages
        WITH (UPDLOCK, HOLDLOCK)
      WHERE id = @id;
    `);

  return result.recordset[0] || null;
};

// ============================================
// CHANGE CONTACT MESSAGE STATUS
// ============================================

const changeContactMessageStatus = async ({
  id,
  newStatus,
  changeNote,
}) => {
  const transaction = new sql.Transaction(getPool());

  await transaction.begin();

  try {
    const message = await getLockedMessage(
      transaction,
      id
    );

    if (!message) {
      await transaction.rollback();
      return { outcome: "NOT_FOUND" };
    }

    const oldStatus = message.status;

    // Repeating the current status is a no-op.
    if (oldStatus === newStatus) {
      await transaction.commit();

      return {
        outcome: "UNCHANGED",
        status: oldStatus,
      };
    }

    const allowed =
      ALLOWED_TRANSITIONS[oldStatus] || [];

    if (!allowed.includes(newStatus)) {
      await transaction.rollback();

      return {
        outcome: "INVALID_TRANSITION",
        currentStatus: oldStatus,
        allowedTransitions: allowed,
      };
    }

    const updateResult =
      await new sql.Request(transaction)
        .input("id", sql.BigInt, id)
        .input(
          "newStatus",
          sql.NVarChar(20),
          newStatus
        )
        .query(`
          UPDATE dbo.contact_messages
          SET
            status = @newStatus,

            replied_at =
              CASE
                WHEN @newStatus = N'REPLIED'
                THEN COALESCE(
                  replied_at,
                  SYSUTCDATETIME()
                )
                ELSE replied_at
              END,

            updated_at = SYSUTCDATETIME()

          OUTPUT
            INSERTED.id,
            INSERTED.status,
            INSERTED.replied_at AS repliedAt,
            INSERTED.updated_at AS updatedAt

          WHERE id = @id;
        `);

    // Write the history inside the same transaction.
    await new sql.Request(transaction)
      .input("id", sql.BigInt, id)
      .input(
        "oldStatus",
        sql.NVarChar(20),
        oldStatus
      )
      .input(
        "newStatus",
        sql.NVarChar(20),
        newStatus
      )
      .input(
        "changeNote",
        sql.NVarChar(1000),
        changeNote
      )
      .query(`
        INSERT INTO dbo.contact_message_status_history
        (
          contact_message_id,
          old_status,
          new_status,
          change_note
        )
        VALUES
        (
          @id,
          @oldStatus,
          @newStatus,
          @changeNote
        );
      `);

    await transaction.commit();

    return {
      outcome: "UPDATED",
      message: updateResult.recordset[0],
      previousStatus: oldStatus,
    };

  } catch (error) {
    try {
      await transaction.rollback();
    } catch (_) {
      // The transaction may already have rolled back.
    }

    throw error;
  }
};

// ============================================
// UPDATE ADMINISTRATOR NOTES
// ============================================

const updateContactMessageNotes = async ({
  id,
  adminNotes,
}) => {
  const transaction = new sql.Transaction(getPool());

  await transaction.begin();

  try {
    const message = await getLockedMessage(
      transaction,
      id
    );

    if (!message) {
      await transaction.rollback();
      return { outcome: "NOT_FOUND" };
    }

    const oldNotes = message.adminNotes;

    if (oldNotes === adminNotes) {
      await transaction.commit();

      return {
        outcome: "UNCHANGED",
        adminNotes: oldNotes,
      };
    }

    const updateResult =
      await new sql.Request(transaction)
        .input("id", sql.BigInt, id)
        .input(
          "adminNotes",
          sql.NVarChar(2000),
          adminNotes
        )
        .query(`
          UPDATE dbo.contact_messages
          SET
            admin_notes = @adminNotes,
            updated_at = SYSUTCDATETIME()

          OUTPUT
            INSERTED.id,
            INSERTED.admin_notes AS adminNotes,
            INSERTED.updated_at AS updatedAt

          WHERE id = @id;
        `);

    await new sql.Request(transaction)
      .input("id", sql.BigInt, id)
      .input(
        "oldNotes",
        sql.NVarChar(2000),
        oldNotes
      )
      .input(
        "newNotes",
        sql.NVarChar(2000),
        adminNotes
      )
      .query(`
        INSERT INTO dbo.contact_message_notes_history
        (
          contact_message_id,
          old_notes,
          new_notes
        )
        VALUES
        (
          @id,
          @oldNotes,
          @newNotes
        );
      `);

    await transaction.commit();

    return {
      outcome: "UPDATED",
      message: updateResult.recordset[0],
    };

  } catch (error) {
    try {
      await transaction.rollback();
    } catch (_) {
      // The transaction may already have rolled back.
    }

    throw error;
  }
};

// ============================================
// GET STATUS HISTORY
// ============================================

const getContactStatusHistory = async (id) => {
  const result = await getPool()
    .request()
    .input("id", sql.BigInt, id)
    .query(`
      SELECT
        id,
        contact_message_id AS contactMessageId,
        old_status AS oldStatus,
        new_status AS newStatus,
        change_note AS changeNote,
        changed_at AS changedAt
      FROM dbo.contact_message_status_history
      WHERE contact_message_id = @id
      ORDER BY changed_at DESC, id DESC;
    `);

  return result.recordset;
};

// ============================================
// GET NOTES HISTORY
// ============================================

const getContactNotesHistory = async (id) => {
  const result = await getPool()
    .request()
    .input("id", sql.BigInt, id)
    .query(`
      SELECT
        id,
        contact_message_id AS contactMessageId,
        old_notes AS oldNotes,
        new_notes AS newNotes,
        changed_at AS changedAt
      FROM dbo.contact_message_notes_history
      WHERE contact_message_id = @id
      ORDER BY changed_at DESC, id DESC;
    `);

  return result.recordset;
};

module.exports = {
  changeContactMessageStatus,
  updateContactMessageNotes,
  getContactStatusHistory,
  getContactNotesHistory,
};