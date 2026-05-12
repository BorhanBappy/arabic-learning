# CLAUDE.md

## Stack
.NET 8 MVC, EF Core 8, SQL Server, Autofac, Serilog, Identity (Cookie+JWT).

## Projects
Common, Entities, Repository, Services, Web, Rbac.

## Conventions
- Tables: `<module>_<snake_case>` (acare_, pcare_, lis_, rbac_, scm_, sys_, hrm_, acc_, geo_, queue_, emerg_).
- Entities inherit `AuditableEntity` (Created/LastModified, CreatedBy/LastModifiedBy, IsActive/IsDeleted).
- Per-area folders: `Areas/<MOD>/Controllers|Models|Views` + matching `Areas/<MOD>` in Repository/Services.
- Pair pattern: `IXxxRepository`+`XxxRepository`, `IXxxUnitOfWork`+`XxxUnitOfWork`, `IXxxService`+`XxxService`. Register in `HMS.Web/Startup.cs`.
- New columns on existing tables → nullable (avoid backfill failures).
- DbContext: `HMS.Repository/ApplicationDbContext.cs`. Add DbSets here.

## Migrations
```
dotnet ef migrations add <Name> --project HMS.Repository --startup-project HMS.Web
dotnet ef database update --project HMS.Repository --startup-project HMS.Web
```

## Run
`dotnet run --project HMS.Web` — login `admin`/`HMSapp@12345`.

## Docs (don't duplicate)
- README.md — full setup
- docs/CREATE_FEATURE_GUIDE.md — end-to-end feature recipe
- docs/modules/ — per-module manuals

## Style
- No emojis. Terse responses. Edit existing files; don't create new ones unless asked.
- Lock schema before coding (user preference).
