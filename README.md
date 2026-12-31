# CampusCare

[Open CampusCare](https://campus-care-hub.vercel.app/) · [Release and database guide](backend/RELEASE.md)

CampusCare manages hostel cleaning and maintenance requests. Students can report issues, track progress, verify completed work and leave feedback. Staff see their assigned jobs. Administrators manage accounts, blocks, service categories and requests.

The backend selects active staff in the student's block with the required service role. It assigns the request to a staff member with the lowest active workload, choosing randomly among ties.

## Development

Use Node.js 22 and PostgreSQL. Run `npm ci` in both `backend` and `frontend`. Copy the example environment files in those directories to local `.env` files. Keep credentials on the server. The browser only needs the public API endpoint.

1. In `backend`, configure a local database and run `npm run prisma:generate`, `npm run prisma:deploy` and `npm run prisma:seed`. The seed creates reference data only. Start the API with `npm run dev`.
2. In `frontend`, run `npm run dev` to start Vite.
3. Follow the [isolated PostgreSQL test instructions](backend/RELEASE.md#local-integration-tests) before running `npm test` from the project root.

The [API routes](backend/src/routes/index.js) define the current endpoints. The older design documents and OpenAPI specification describe earlier versions of the project.
