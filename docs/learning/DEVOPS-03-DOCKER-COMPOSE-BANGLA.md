# Docker Compose (Bangla)

> Multi-container app এক command এ। (Docker basics এর জন্য [DOCKER-MASTERY-BANGLA.md](DOCKER-MASTERY-BANGLA.md))

## কেন

HMS চালাতে:
- Web app
- SQL Server
- Redis (cache)
- Seq (log viewer)

প্রতিটা আলাদা `docker run` ক্লান্তিকর। Compose এ একটা yaml file → এক command।

## docker-compose.yml

```yaml
version: "3.9"
services:
  web:
    build: .
    ports: ["5000:80"]
    depends_on: [db]
    environment:
      - ConnectionStrings__Default=Server=db;Database=HMS;User=sa;Password=Pass@123
  db:
    image: mcr.microsoft.com/mssql/server:2022-latest
    environment:
      - ACCEPT_EULA=Y
      - SA_PASSWORD=Pass@123
    volumes:
      - dbdata:/var/opt/mssql
    ports: ["1433:1433"]
volumes:
  dbdata:
```

## Commands

```bash
docker compose up -d            # start (background)
docker compose down             # stop + remove
docker compose logs -f web      # follow logs
docker compose ps               # status
docker compose restart web
docker compose exec web bash    # ভিতরে ঢুকো
```

## Build vs Image

```yaml
web:
  build: .                   # local Dockerfile থেকে
  # OR
  image: myorg/hms:latest    # registry থেকে
```

## Networks

Default network এ সব service service-name দিয়ে reach করে। উপরে `web` সাকার `db:1433` থেকে DB hit করে।

## Volumes

| Type | example | use |
|---|---|---|
| Named | `dbdata:/var/opt/mssql` | persist |
| Bind | `./logs:/app/logs` | local dev |

## Profiles

কখন কোনটা চালাবে:
```yaml
services:
  seq:
    image: datalust/seq
    profiles: [dev]
```
```bash
docker compose --profile dev up
```

## .env file

```yaml
environment:
  - SA_PASSWORD=${SA_PASSWORD}
```
```env
SA_PASSWORD=Pass@123
```

## Healthcheck

```yaml
db:
  healthcheck:
    test: ["CMD", "/opt/mssql-tools/bin/sqlcmd", "-Q", "SELECT 1"]
    interval: 10s
web:
  depends_on:
    db:
      condition: service_healthy
```

## Common mistake

- `depends_on` only start order, ready না — healthcheck use করো
- Production data bind mount এ — named volume use
- `latest` tag — version pin করো
- Secret yaml এ — `.env` + gitignore

## পরবর্তী

- [DEVOPS-04-KUBERNETES-BANGLA.md](DEVOPS-04-KUBERNETES-BANGLA.md)
