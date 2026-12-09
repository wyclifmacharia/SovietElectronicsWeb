const { sql, getPool } = require("../config/db");

const ALLOWED_TRANSITIONS = {
  PENDING: ["APPROVED", "REJECTED"],
  APPROVED: ["ARCHIVED"],
  REJECTED: ["PENDING", "ARCHIVED"],
  ARCHIVED: [],
};

const findTestimonialInTransaction = async (
  transaction,
  id,
  lock = true
) => {
  const hint = lock
    ? "WITH (UPDLOCK, HOLDLOCK)"
    : "";

  const result = await new sql.Request(transaction)
    .input("id", sql.BigInt, id)
    .query(`
      SELECT
        id,
        status,
        is_featured AS isFeatured,
        sort_order AS sortOrder,
        admin_notes AS adminNotes,
        consent_to_publish AS consentToPublish,
        approved_at AS approvedAt,
        updated_at AS updatedAt
      FROM dbo.testimonials ${hint}
      WHERE id = @id;
    `);

  return result.recordset[0] || null;
};

// ============================================
// APPLY MODERATION CHANGE TRANSACTIONALLY
// ============================================

const applyTestimonialModeration = async ({
  id,
  changeType,
  value,
  changeNote,
  changedBy,
}) => {
  const transaction = new sql.Transaction(getPool());
  await transaction.begin();

  let finished = false;

  try {
    const before = await findTestimonialInTransaction(
      transaction,
      id
    );

    if (!before) {
      await transaction.rollback();
      finished = true;
      return { outcome: "NOT_FOUND" };
    }

    let updateSql;
    const updateRequest = new sql.Request(transaction)
      .input("id", sql.BigInt, id);

    // ----------------------------------------
    // STATUS MODERATION
    // ----------------------------------------

    if (changeType === "STATUS") {
      if (before.status === value) {
        await transaction.commit();
        finished = true;
        return {
          outcome: "UNCHANGED",
          testimonial: before,
        };
      }

      const allowed =
        ALLOWED_TRANSITIONS[before.status] || [];

      if (!allowed.includes(value)) {
        await transaction.rollback();
        finished = true;

        return {
          outcome: "CONFLICT",
          reason: "Invalid moderation status transition",
          currentStatus: before.status,
          allowedTransitions: allowed,
        };
      }

      if (
        value === "APPROVED" &&
        !before.consentToPublish
      ) {
        await transaction.rollback();
        finished = true;

        return {
          outcome: "CONFLICT",
          reason: "Publication consent is required",
        };
      }

      updateRequest.input(
        "value",
        sql.NVarChar(20),
        value
      );

      updateSql = `
        UPDATE dbo.testimonials
        SET
          status = @value,
          is_featured =
            CASE
              WHEN @value = N'APPROVED'
              THEN is_featured
              ELSE 0
            END,
          approved_at =
            CASE
              WHEN @value = N'APPROVED'
              THEN SYSUTCDATETIME()
              ELSE NULL
            END,
          updated_at = SYSUTCDATETIME()
        WHERE id = @id;
      `;
    }

    // ----------------------------------------
    // FEATURED STATUS
    // ----------------------------------------

    else if (changeType === "FEATURED") {
      if (
        before.status !== "APPROVED" ||
        !before.consentToPublish
      ) {
        await transaction.rollback();
        finished = true;

        return {
          outcome: "CONFLICT",
          reason:
            "Only approved testimonials with publication consent can be featured",
        };
      }

      if (Boolean(before.isFeatured) === value) {
        await transaction.commit();
        finished = true;

        return {
          outcome: "UNCHANGED",
          testimonial: before,
        };
      }

      updateRequest.input(
        "value",
        sql.Bit,
        value
      );

      updateSql = `
        UPDATE dbo.testimonials
        SET
          is_featured = @value,
          updated_at = SYSUTCDATETIME()
        WHERE id = @id;
      `;
    }

    // ----------------------------------------
    // DISPLAY ORDER
    // ----------------------------------------

    else if (changeType === "SORT_ORDER") {
      if (before.status !== "APPROVED") {
        await transaction.rollback();
        finished = true;

        return {
          outcome: "CONFLICT",
          reason:
            "Only approved testimonials can have their display order changed",
        };
      }

      if (before.sortOrder === value) {
        await transaction.commit();
        finished = true;

        return {
          outcome: "UNCHANGED",
          testimonial: before,
        };
      }

      updateRequest.input(
        "value",
        sql.Int,
        value
      );

      updateSql = `
        UPDATE dbo.testimonials
        SET
          sort_order = @value,
          updated_at = SYSUTCDATETIME()
        WHERE id = @id;
      `;
    }

    // ----------------------------------------
    // ADMINISTRATOR NOTES
    // ----------------------------------------

    else if (changeType === "NOTES") {
      if (before.adminNotes === value) {
        await transaction.commit();
        finished = true;

        return {
          outcome: "UNCHANGED",
          testimonial: before,
        };
      }

      updateRequest.input(
        "value",
        sql.NVarChar(2000),
        value
      );

      updateSql = `
        UPDATE dbo.testimonials
        SET
          admin_notes = @value,
          updated_at = SYSUTCDATETIME()
        WHERE id = @id;
      `;
    }

    else {
      throw new Error("Unsupported moderation action");
    }

    // Apply the requested modification.
    await updateRequest.query(updateSql);

    // Read the changed values in the same transaction.
    const after = await findTestimonialInTransaction(
      transaction,
      id,
      false
    );

    // Record the before and after states.
    await new sql.Request(transaction)
      .input("id", sql.BigInt, id)
      .input("changeType", sql.NVarChar(20), changeType)
      .input("oldStatus", sql.NVarChar(20), before.status)
      .input("newStatus", sql.NVarChar(20), after.status)
      .input("oldFeatured", sql.Bit, before.isFeatured)
      .input("newFeatured", sql.Bit, after.isFeatured)
      .input("oldOrder", sql.Int, before.sortOrder)
      .input("newOrder", sql.Int, after.sortOrder)
      .input("oldNotes", sql.NVarChar(2000), before.adminNotes)
      .input("newNotes", sql.NVarChar(2000), after.adminNotes)
      .input("changeNote", sql.NVarChar(1000), changeNote)
      .input("changedBy", sql.NVarChar(150), changedBy)
      .query(`
        INSERT INTO dbo.testimonial_moderation_history
        (
          testimonial_id,
          change_type,
          old_status,
          new_status,
          old_is_featured,
          new_is_featured,
          old_sort_order,
          new_sort_order,
          old_admin_notes,
          new_admin_notes,
          change_note,
          changed_by
        )
        VALUES
        (
          @id,
          @changeType,
          @oldStatus,
          @newStatus,
          @oldFeatured,
          @newFeatured,
          @oldOrder,
          @newOrder,
          @oldNotes,
          @newNotes,
          @changeNote,
          @changedBy
        );
      `);

    await transaction.commit();
    finished = true;

    return {
      outcome: "UPDATED",
      previous: before,
      testimonial: after,
    };

  } catch (error) {
    if (!finished) {
      try {
        await transaction.rollback();
      } catch (_) {
        // The database may already have rolled back.
      }
    }

    throw error;
  }
};

// ============================================
// RETRIEVE MODERATION HISTORY
// ============================================

const getTestimonialModerationHistory = async (id) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("id", sql.BigInt, id)
    .query(`
      SELECT id
      FROM dbo.testimonials
      WHERE id = @id;

      SELECT
        id,
        testimonial_id AS testimonialId,
        change_type AS changeType,
        old_status AS oldStatus,
        new_status AS newStatus,
        old_is_featured AS oldIsFeatured,
        new_is_featured AS newIsFeatured,
        old_sort_order AS oldSortOrder,
        new_sort_order AS newSortOrder,
        old_admin_notes AS oldAdminNotes,
        new_admin_notes AS newAdminNotes,
        change_note AS changeNote,
        changed_by AS changedBy,
        changed_at AS changedAt
      FROM dbo.testimonial_moderation_history
      WHERE testimonial_id = @id
      ORDER BY changed_at DESC, id DESC;
    `);

  if (result.recordsets[0].length === 0) {
    return null;
  }

  return result.recordsets[1];
};

module.exports = {
  applyTestimonialModeration,
  getTestimonialModerationHistory,
};