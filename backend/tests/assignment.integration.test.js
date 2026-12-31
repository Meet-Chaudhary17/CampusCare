import { testDatabase,cleanFixtures } from './database.js';
import { beforeAll,afterAll,it,expect,vi } from 'vitest';
import request from 'supertest';

process.env.NODE_ENV='test';
process.env.DATABASE_URL=testDatabase();
process.env.JWT_SECRET='isolated-test-only-placeholder-not-for-deployment';

const { prisma:db }=await import('../src/config/prisma.js');
const { assignRequest,reassign }=await import('../src/services/assignment.js');
const { emailService }=await import('../src/services/email.service.js');
const { app }=await import('../src/app.js');
const { seedReferenceData }=await import('../prisma/reference-data.js');
const email=vi.spyOn(emailService,'sendOtp').mockResolvedValue();
const payload={title:'Repair AC',description:'No airflow',category_id:4,room_number:'spoofed'};
const staff=(id,blockId,serviceRole,isActive=true)=>({blockId,serviceRole,primaryRole:serviceRole,isActive,fullName:'Technician '+id,email:'tech'+id+'@example.com'});
beforeAll(async()=>{
  await cleanFixtures(db);
  await db.$transaction(seedReferenceData);
  expect(await db.administrator.count()).toBe(0);
  await db.staff.createMany({data:[staff(1,7,'AC_MAINTENANCE'),staff(2,7,'AC_MAINTENANCE'),
    staff(3,7,'AC_MAINTENANCE'),staff(4,8,'AC_MAINTENANCE'),staff(5,7,'PLUMBING'),staff(6,7,'AC_MAINTENANCE',false)]});
  await db.student.createMany({data:Array.from({length:13},(_,i)=>({
    registrationNumber:'T'+i,fullName:'Resident '+i,email:'resident'+i+'@example.com',
    blockId:i===12?8:7,roomNumber:i===12?'100':String(100+i)
  }))});
});
afterAll(async()=>{await cleanFixtures(db);await db.$disconnect()});

it('balances ten concurrent G block requests and commits each before responding',async()=>{
  const results=await Promise.all(Array.from({length:10},(_,i)=>assignRequest(db,i+1,payload)));
  expect(results.map(r=>r.roomNumber)).toEqual(Array.from({length:10},(_,i)=>String(i+100)));
  const loads=[1,2,3].map(id=>results.filter(r=>r.assignedStaffId===id).length);
  expect(loads.sort()).toEqual([3,3,4]);
  expect(await db.serviceRequest.count()).toBe(10);
  const extra=results.find(r=>results.filter(x=>x.assignedStaffId===r.assignedStaffId).length===4);
  await db.serviceRequest.updateMany({where:{assignedStaffId:extra.assignedStaffId},data:{requestStatus:'COMPLETED'}});
  expect((await assignRequest(db,11,payload)).assignedStaffId).toBe(extra.assignedStaffId);
});
it('serializes duplicates but permits the same room number in a different block',async()=>{
  const attempts=await Promise.allSettled([assignRequest(db,12,payload),assignRequest(db,12,payload)]);
  expect(attempts.filter(x=>x.status==='fulfilled')).toHaveLength(1);
  expect(attempts.find(x=>x.status==='rejected').reason.code).toBe('DUPLICATE_REQUEST');
  const result=await assignRequest(db,13,payload);
  expect(result.assignedStaffId).toBe(4);
  await expect(assignRequest(db,13,{...payload,category_id:3})).rejects.toMatchObject({code:'NO_STAFF_AVAILABLE'});
  await expect(reassign(db,result.id,1)).rejects.toMatchObject({code:'INELIGIBLE_STAFF'});
  const job=await db.serviceRequest.findFirst({where:{studentId:12}});
  for (const id of [4,5,6]) await expect(reassign(db,job.id,id)).rejects.toMatchObject({code:'INELIGIBLE_STAFF'});
});
it('rejects secondary skills and protects registration, login, reset, revocation and replay',async()=>{
  const post=(route,data)=>request(app).post('/api/v1/auth/'+route).send(data);
  const password='Test-only!837';
  const profile={email:'alice@example.org',full_name:'Alice Test',block_id:7,password,confirm_password:password};
  await post('register/staff',{...profile,primary_role:'CLEANING',secondary_role:'PLUMBING'}).expect(400);
  await post('register/student',{...profile,room_number:'300',registration_number:'A101'}).expect(201);
  const code=email.mock.lastCall[0].otp;
  const credentials={email:profile.email,password};
  await post('verify-otp',{email:profile.email,otp:code}).expect(200);
  await post('verify-otp',{email:profile.email,otp:code}).expect(410);
  const response=await post('login',credentials).expect(200);
  const token=response.body.data.token;
  const profileRoute=()=>request(app).get('/api/v1/students/profile').set('Authorization','Bearer '+token);
  await profileRoute().expect(200);
  await post('forgot-password',{email:profile.email}).expect(200);
  const reset={email:profile.email,otp:email.mock.lastCall[0].otp,newPassword:'Test-changed!837'};
  await post('reset-password',reset).expect(200);
  await post('reset-password',reset).expect(410);
  await profileRoute().expect(401);
  await post('login',credentials).expect(401);
  await post('login',{email:profile.email,password:reset.newPassword}).expect(200);
});

it('requires staff approval and revokes prior sessions permanently on suspension',async()=>{
  const post=(route,data)=>request(app).post('/api/v1/auth/'+route).send(data);
  const credentials={email:'single-role@example.org',password:'Strong!3492'};
  await post('register/staff',{...credentials,confirm_password:credentials.password,employee_id:'E001',
    full_name:'Staff Test',block_id:7,primary_role:'AC_MAINTENANCE'}).expect(201);
  await post('verify-otp',{email:credentials.email,otp:email.mock.lastCall[0].otp}).expect(200);
  await post('login',credentials).expect(403);
  const staff=await db.staff.findUnique({where:{email:credentials.email}});
  expect(staff).toMatchObject({isActive:false,blockId:7,serviceRole:'AC_MAINTENANCE'});
  const admin=await db.administrator.create({data:{username:'test_admin',fullName:'Test Admin'}});
  const {adminService}=await import('../src/services/admin.service.js');
  const applicants=await adminService.listStaff({search:'E001'});
  expect(applicants.staff[0]).toMatchObject({employeeId:'E001',isActive:false});
  const status=value=>adminService.updateStaffStatus(staff.id,value,undefined,admin.id,'127.0.0.1');
  await status('Active');
  const login=await post('login',credentials).expect(200);
  const token='Bearer '+login.body.data.token;
  const get=path=>request(app).get('/api/v1/'+path).set('Authorization',token);
  await get('students/profile').expect(403);
  await get('admin/dashboard').expect(403);
  await get('staff/profile').expect(200);
  const notice={role:'STAFF',userId:staff.id,title:'New job',type:'SERVICE_REQUEST',message:'test'};
  await db.notification.create({data:{...notice,role:'STUDENT'}});
  const own=await db.notification.create({data:notice});
  const inbox=await get('staff/notifications').expect(200);
  expect(inbox.body.data.map(n=>n.id)).toEqual([own.id]);
  await request(app).patch('/api/v1/staff/notifications').set('Authorization',token).send({through:own.id}).expect(204);
  expect(await db.notification.count({where:{isRead:true}})).toBe(1);
  await status('Blocked');
  await get('staff/profile').expect(401);
  await status('Active');
  await get('staff/profile').expect(401);
},15000);

it('limits verification guesses, rejects reuse and removes undelivered OTPs',async()=>{
  const emailAddress='challenge@example.org';
  const data={email:emailAddress,full_name:'OTP Test',password:'Strong!3492',confirm_password:'Strong!3492',registration_number:'R123',block_id:7,room_number:'411'};
  const register=()=>request(app).post('/api/v1/auth/register/student').send(data);
  const verify=otp=>request(app).post('/api/v1/auth/verify-otp').send({email:emailAddress,otp});
  const { AppError }=await import('../src/utils/app-error.js');
  email.mockRejectedValueOnce(new AppError(503,'EMAIL_UNAVAILABLE','Unavailable'));
  await register().expect(503);
  const where={scope:'register:'+emailAddress};
  expect(await db.otpVerification.findUnique({where})).toBeNull();
  await register().expect(201);
  const code=email.mock.lastCall[0].otp;
  const row=await db.otpVerification.findUnique({where});
  expect(row.otpCode).toHaveLength(64);
  expect(row.payload).not.toContain(data.password);
  for(let i=0;i<5;i++)await verify('000000').expect(400);
  await verify(code).expect(410);
  await register().expect(201);
  const latest=email.mock.lastCall[0].otp;
  const result=await Promise.all([verify(latest),verify(latest)]);
  expect(result.map(r=>r.status).sort()).toEqual([200,410]);
},15000);

it('rejects unknown origins, unauthenticated requests and oversized JSON', async()=>{
  await request(app).get('/api/v1/health').set('Origin','https://unknown.example.org').expect(403);
  await request(app).get('/api/v1/admin/dashboard').expect(401);
  await request(app).post('/api/v1/auth/login').send({email:'test',password:'x'.repeat(34000)}).expect(413);
  await request(app).get('/api/v1/staff/requests?limit=500').expect(400);
});
it('applies the account sign-in limit even with changing forwarded headers',async()=>{
  for(let i=0;i<11;i++){
    await request(app).post('/api/v1/auth/login').set('X-Forwarded-For','192.0.2.'+(i+1))
      .send({email:'unknown@example.org',password:'Test-only!837'}).expect(i<10?401:429);
  }
},15000);
