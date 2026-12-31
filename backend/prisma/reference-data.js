const services = [
  ['Cleaning','CLEANING'],['Electrical Maintenance','ELECTRICAL_MAINTENANCE'],
  ['Plumbing','PLUMBING'],['AC Maintenance','AC_MAINTENANCE'],['Furniture Repair','FURNITURE_REPAIR']
];

export async function seedReferenceData(tx) {
  await tx.hostelBlock.createMany({ data:Array.from({length:20},(_,i)=>({
    id:i+1,blockName:String.fromCharCode(65+i)+' Block'
  })),skipDuplicates:true });
  await tx.serviceCategory.createMany({data:services.map(([categoryName,serviceRole],i)=>({
    id:i+1,categoryName,serviceRole
  })),skipDuplicates:true});
  await tx.complaintCategory.createMany({data:[{id:1,categoryName:'General'}],skipDuplicates:true});
  for (const table of ['hostel_block','service_category','complaint_category']) {
    // The identifiers are fixed here and never derived from input.
    await tx.$executeRawUnsafe("SELECT setval(pg_get_serial_sequence('"+table+"','id'),GREATEST((SELECT MAX(id) FROM "+table+"),nextval(pg_get_serial_sequence('"+table+"','id'))),true)");
  }
}
