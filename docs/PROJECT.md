# HMS

Hospital Management System — ASP.NET Core 8 MVC, EF Core 8, SQL Server, Autofac.

## Layers
- HMS.Common — enums, constants
- HMS.Entities — domain (AuditableEntity base)
- HMS.Repository — DbContext, repos, UoW, migrations
- HMS.Services — service layer
- HMS.Web — MVC Areas (27 modules)
- HMS.Rbac — auth/permissions

## DB Convention
Tables: `<module>_<snake_case>` (acare_, pcare_, lis_, rbac_, scm_, sys_, hrm_, acc_, geo_, queue_).

## Run
```bash
dotnet ef database update --project HMS.Repository --startup-project HMS.Web
dotnet run --project HMS.Web
```
Login: `admin` / `HMSapp@12345`.

## Docs
- Modules: [docs/modules/README.md](docs/modules/README.md)
- Feature guide: [docs/CREATE_FEATURE_GUIDE.md](docs/CREATE_FEATURE_GUIDE.md)
- Full README: [README.md](README.md)
