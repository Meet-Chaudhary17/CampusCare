import { Prisma } from '@prisma/client';
import { BaseRepository } from './base.repository.js';
import { consumeOtp } from '../services/otp.js';

export class AuthRepository extends BaseRepository {
  // Retrieve credentials and the public profile in one trip to PostgreSQL.
  async loginRecord(identifier) {
    const byEmail = identifier.includes('@');
    const [row] = await this.prisma.$queryRaw`
      SELECT c.user_id AS id, c.user_type AS role, c.email, c.password_hash AS "passwordHash",
        c.email_verified AS verified, c.session_version AS version,
        COALESCE(s.full_name,t.full_name,a.full_name) AS name,
        COALESCE(s.block_id,t.block_id) AS "blockId", b.block_name AS block,
        s.room_number AS "roomNumber", t.service_role AS "serviceRole",
        COALESCE(NOT s.is_blocked,t.is_active,a.id IS NOT NULL) AS active
      FROM account_credentials c
      LEFT JOIN student s ON c.user_type='STUDENT' AND s.id=c.user_id
      LEFT JOIN staff t ON c.user_type='STAFF' AND t.id=c.user_id
      LEFT JOIN administrator a ON c.user_type='ADMINISTRATOR' AND a.id=c.user_id
      LEFT JOIN hostel_block b ON b.id=COALESCE(s.block_id,t.block_id)
      WHERE ${byEmail ? Prisma.sql`c.email=${identifier.toLowerCase()}` : Prisma.sql`c.user_type='ADMINISTRATOR' AND c.user_id=(SELECT id FROM administrator WHERE username=${identifier})`}
      LIMIT 1`;
    return row;
  }

  findCredential(email) {
    return this.prisma.accountCredential.findUnique({where:{email},select:{id:true,userId:true,userType:true,emailVerified:true}});
  }

  createVerifiedUser(record) {
    const p = JSON.parse(record.payload);
    return this.prisma.$transaction(async tx => {
      await consumeOtp(tx, record);
      const common = {fullName:p.full_name, email:p.email, phoneNumber:p.phone_number,blockId:p.block_id};
      const user = record.userType === 'STUDENT'
        ? await tx.student.create({ data:{ ...common, registrationNumber:p.registration_number,roomNumber:p.room_number,
            floor:/^\d{3,6}$/.test(p.room_number) ? Number(p.room_number.slice(0,-2)) : 0 } })
        : await tx.staff.create({data:{...common, employeeId:p.employee_id, serviceRole:p.primary_role, primaryRole:p.primary_role,isActive:false}});
      await tx.accountCredential.create({data:{email:p.email,passwordHash:p.passwordHash,
        emailVerified:true,userType:record.userType,userId:user.id}});
    });
  }
}
