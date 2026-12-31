// Do not load the deployment URL or run fixture cleanup outside the test schema.
export function testDatabase() {
  const url = new URL(process.env.TEST_DATABASE_URL || 'postgresql://postgres@127.0.0.1:55437/postgres?schema=test');
  if (!['localhost','127.0.0.1'].includes(url.hostname) || url.search !== '?schema=test' || url.protocol !== 'postgresql:') {
    throw new Error('TEST_DATABASE_URL must point to a local PostgreSQL database with ?schema=test');
  }
  return url.href;
}

export async function cleanFixtures(db) {
  const [schema] = await db.$queryRaw`SELECT current_schema() AS name`;
  if (schema.name !== 'test') throw new Error('Refusing to clear a non-test database');
  await db.$executeRaw`TRUNCATE test.notification, test.audit_log, test.feedback, test.complaint,
    test.complaint_category, test.service_request, test.otp_verification, test.account_credentials,
    test.student, test.staff, test.administrator, test.hostel_block, test.service_category RESTART IDENTITY`;
}
