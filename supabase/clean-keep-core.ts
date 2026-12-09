import "dotenv/config";
import pg from "pg";

async function main() {
  const connectionString =
    process.env.DIRECT_URL ||
    process.env.DATABASE_URL?.replace(":6543/", ":5432/").replace("?pgbouncer=true", "");

  if (!connectionString) {
    console.error("Missing DIRECT_URL or DATABASE_URL");
    process.exit(1);
  }

  const client = new pg.Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();
  console.log("Connected");

  await client.query("BEGIN");
  try {
    // Wipe transactional / demo data.
    // Keep: SUPER_ADMIN users, plans, kyc_questions, cms_faq_items, schema_migrations
    await client.query(`
      TRUNCATE TABLE
        chat_messages,
        chat_sessions,
        support_tickets,
        contact_messages,
        learn_progress,
        notifications,
        notification_preferences,
        push_tokens,
        disputes,
        payouts,
        payments,
        reviews,
        homework,
        student_progress,
        class_sessions,
        class_bookings,
        availability,
        subscriptions,
        custom_plan_requests,
        kyc_answers,
        kyc_attempts,
        teacher_documents,
        teachers,
        children,
        students,
        sessions,
        auth_tokens,
        rate_limits,
        audit_log
      RESTART IDENTITY CASCADE
    `);

    const del = await client.query(
      `DELETE FROM users WHERE role <> 'SUPER_ADMIN' RETURNING email, role`
    );
    console.log("Deleted users:", del.rows);

    await client.query("REFRESH MATERIALIZED VIEW admin_kpi_summary");

    const keptUsers = await client.query(
      `SELECT email, role, full_name, status FROM users ORDER BY role`
    );
    const plans = await client.query(
      `SELECT slug, name FROM plans ORDER BY sort_order`
    );
    const kyc = await client.query(`SELECT COUNT(*)::int AS n FROM kyc_questions`);
    const counts = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM teachers) AS teachers,
        (SELECT COUNT(*) FROM students) AS students,
        (SELECT COUNT(*) FROM class_bookings) AS bookings,
        (SELECT COUNT(*) FROM sessions) AS sessions,
        (SELECT COUNT(*) FROM plans) AS plans,
        (SELECT COUNT(*) FROM kyc_questions) AS kyc_questions
    `);

    await client.query("COMMIT");

    console.log("Kept users:", keptUsers.rows);
    console.log("Kept plans:", plans.rows);
    console.log("Kept KYC questions:", kyc.rows[0].n);
    console.log("Counts:", counts.rows[0]);
    console.log("DB cleaned successfully");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
