# Docker Mastery Guide (Bangla + English)

> এই একটা file পড়লেই Docker এ master হয়ে যাবা — কোনো video দেখা লাগবে না।
> Zero থেকে advanced। HMS project এর real example দিয়ে শেখানো।
> সময়: ১ দিন full mone diye porle complete kora possible.

---

## সূচিপত্র (Table of Contents)

1. [Docker কী এবং কেন? (Why Docker?)](#1-docker-কী-এবং-কেন-why-docker)
2. [মূল ৫টা concept (5 core concepts)](#2-মূল-৫টা-concept-5-core-concepts)
3. [Docker install + প্রথম command](#3-docker-install--প্রথম-command)
4. [প্রথম container চালানো (Hello World থেকে nginx)](#4-প্রথম-container-চালানো)
5. [Image বনাম Container — পার্থক্য](#5-image-বনাম-container)
6. [Dockerfile — নিজের image বানানো](#6-dockerfile--নিজের-image-বানানো)
7. [HMS Dockerfile লাইন বাই লাইন](#7-hms-dockerfile-লাইন-বাই-লাইন)
8. [Docker Compose — multiple container](#8-docker-compose--multiple-container)
9. [HMS docker-compose.yml বুঝা](#9-hms-docker-composeyml-বুঝা)
10. [HMS পুরো project Docker এ চালানো](#10-hms-পুরো-project-docker-এ-চালানো)
11. [Volumes — data persistence](#11-volumes--data-persistence)
12. [Networks — container communication](#12-networks--container-communication)
13. [Environment variables + secrets](#13-environment-variables--secrets)
14. [Docker Hub — push/pull](#14-docker-hub--pushpull)
15. [Image optimization — ছোট, fast image](#15-image-optimization)
16. [Health checks + restart policy](#16-health-checks--restart-policy)
17. [Debugging — যখন কিছু ভাঙে](#17-debugging)
18. [সব command এর reference list](#18-সব-command-এর-reference-list)
19. [৭ দিনের practice plan](#19-৭-দিনের-practice-plan)
20. [Common mistakes + best practices](#20-common-mistakes--best-practices)

---

## 1. Docker কী এবং কেন? (Why Docker?)

### সমস্যা (The problem)

ধরো তুমি HMS তোমার laptop এ চালাও। সব কাজ করে। তারপর তুমি project টা তোমার বন্ধুকে দিলে — সে চালাতে গিয়ে error পেলো:

- ".NET 8 install নেই"
- "SQL Server version mismatch"
- "Connection string ভুল"
- "Port 5000 already in use"
- "Linux এ চলে, Windows এ চলে না"

এই বিখ্যাত সমস্যাটার নাম: **"It works on my machine!"** (আমার কম্পিউটারে তো ঠিক চলে!)

### সমাধান: Docker

Docker একটা **box (container)** তৈরি করে যেখানে তোমার পুরো app থাকে:
- তোমার code
- .NET runtime
- Config file
- Dependencies
- OS libraries

এই box যেকোনো computer এ — Windows, Linux, Mac, server, cloud — একইভাবে চলবে। কোনো setup লাগবে না।

### বাস্তব উদাহরণ (Real-life analogy)

**Container = Shipping container 🚢**

আগে জাহাজে মাল পাঠাতে হলে আলাদা আলাদা handle করতে হতো — চাল বস্তায়, কাপড় বাক্সে, মেশিন আলাদা ভাবে। প্রত্যেকটা port এ নতুন করে load/unload।

তারপর কেউ একজন বলল: "সব steel box এ ভরে দাও — একই size, একই shape।" এই box যেকোনো ship, truck, port এ একই রকম handle হয়।

Docker container ঠিক এই কাজটাই করে software এর জন্য।

### Docker vs Virtual Machine (VM)

**VM:** পুরো একটা OS install করে (Windows বা Linux)। Slow, heavy (২-৪ GB)। Boot হতে minutes লাগে।

**Container:** শুধু তোমার app + libraries। Host এর OS kernel share করে। Fast, light (২০-২০০ MB)। Start হতে seconds।

```
Virtual Machine                 Docker Container
+----------------+              +----------------+
|     App        |              |     App        |
+----------------+              +----------------+
|   Libraries    |              |   Libraries    |
+----------------+              +----------------+
| Guest OS (full)|              | Container      |  <- shared kernel
+----------------+              +----------------+
|   Hypervisor   |              | Docker Engine  |
+----------------+              +----------------+
|   Host OS      |              |   Host OS      |
+----------------+              +----------------+
```

---

## 2. মূল ৫টা concept (5 core concepts)

এই ৫টা না বুঝলে Docker এ confusion থাকবে। এগুলো দিয়ে শুরু করো।

### 2.1 Image (ছবি / blueprint)

Image হলো একটা **recipe** বা **template** — একটা read-only file।
এটাতে লেখা: "এই app চালাতে কী কী লাগবে।"

উদাহরণ:
- `mcr.microsoft.com/dotnet/aspnet:8.0` — .NET 8 runtime image
- `nginx:latest` — Nginx web server image
- `mcr.microsoft.com/mssql/server:2022-latest` — SQL Server image

**Image নিজে চলে না।** এটা শুধু blueprint।

### 2.2 Container (চলমান box)

Container হলো image থেকে তৈরি একটা **চলমান instance**।

```
Image  =  cake recipe
Container  =  সেই recipe দিয়ে বানানো আসল cake
```

একটা image থেকে তুমি ১০টা container বানাতে পারো — সবগুলো একই রকম হবে কিন্তু আলাদা আলাদা চলবে।

### 2.3 Dockerfile (instruction list)

Dockerfile একটা plain text file। এতে step-by-step লেখা: "আমার image কীভাবে বানাবে।"

উদাহরণ:
```dockerfile
FROM ubuntu:22.04                    # base = Ubuntu
RUN apt update && apt install nginx  # nginx install করো
COPY index.html /var/www/html/       # আমার HTML copy করো
EXPOSE 80                            # port 80 খুলো
CMD ["nginx", "-g", "daemon off;"]   # nginx চালু করো
```

### 2.4 Registry (image এর store)

Registry হলো image রাখার জায়গা। App store এর মতো।

- **Docker Hub** — সবচেয়ে famous (free, public)
- **Azure Container Registry (ACR)** — Microsoft এর
- **GitHub Container Registry (ghcr.io)** — GitHub এর
- **AWS ECR** — Amazon এর

তুমি image তৈরি করে registry তে **push** করো। অন্য কেউ **pull** করে চালায়।

### 2.5 Volume (data save করার জায়গা)

Container delete হলে ভিতরের সব data হারায়। Volume হলো host machine এ data save করার উপায় — container মুছে গেলেও data থাকবে।

Database container এ volume **must** — না হলে data হারাবে।

### 2.6 দুটি extra: Network + Compose

- **Network**: Container গুলো কীভাবে কথা বলে (একই network এ থাকলে container নাম দিয়ে চিনতে পারে)
- **Compose**: একসাথে multiple container manage করার tool (YAML file)

---

## 3. Docker install + প্রথম command

### Windows এ install

1. https://www.docker.com/products/docker-desktop থেকে Docker Desktop download করো
2. WSL 2 enable থাকতে হবে (installer auto করে)
3. Install শেষ → restart → Docker Desktop চালু করো
4. Taskbar এ whale icon 🐳 দেখবা — stable হলে ready

### Install verify করো

```powershell
docker --version
# Output: Docker version 29.x.x

docker compose version
# Output: Docker Compose version v2.x.x

docker info
# অনেক info দেখাবে — Docker daemon ঠিক চলছে কিনা
```

### প্রথম command — Hello World

```powershell
docker run hello-world
```

**এই command যা করে (step by step):**
1. `hello-world` image তোমার PC তে আছে কিনা দেখে
2. না থাকলে Docker Hub থেকে download করে
3. Image থেকে container বানায়
4. Container চলে → একটা message print করে → বন্ধ হয়
5. Container exit হয়ে যায় (কিন্তু delete হয় না)

```powershell
docker ps          # চলমান container দেখাবে (এখন খালি — hello-world বন্ধ)
docker ps -a       # সব container দেখাবে (exited সহ)
```

---

## 4. প্রথম container চালানো

আসল hands-on। নিচের command গুলো এক এক করে চালাও।

### 4.1 Nginx web server চালানো

```powershell
docker run -d -p 8080:80 --name my-nginx nginx
```

**Breakdown:**
- `docker run` — container চালু করো
- `-d` — **detached** (background এ চলবে, terminal block করবে না)
- `-p 8080:80` — তোমার PC এর port `8080` → container এর port `80`
- `--name my-nginx` — container এর নাম দাও
- `nginx` — image নাম (Docker Hub থেকে pull করবে)

Browser এ যাও: **http://localhost:8080** — Nginx welcome page দেখবা।

### 4.2 Container manage করা

```powershell
docker ps                     # চলমান container দেখো
docker logs my-nginx          # log দেখো
docker logs -f my-nginx       # live log (Ctrl+C দিয়ে বের হও)
docker stop my-nginx          # বন্ধ করো
docker start my-nginx         # আবার চালু করো
docker restart my-nginx       # restart
docker rm my-nginx            # delete (আগে stop করতে হবে)
docker rm -f my-nginx         # force delete (চলমান হলেও)
```

### 4.3 Container এর ভিতরে যাও (shell)

```powershell
docker exec -it my-nginx bash
# এখন তুমি container এর ভিতরে
ls /
exit
```

`-it` মানে **interactive terminal** — keyboard input দিতে পারবা।

### 4.4 SQL Server container চালাও

```powershell
docker run -d `
  --name test-sql `
  -p 1433:1433 `
  -e "ACCEPT_EULA=Y" `
  -e "MSSQL_SA_PASSWORD=HMSapp@12345" `
  mcr.microsoft.com/mssql/server:2022-latest
```

**Note:** PowerShell এ multi-line এর জন্য backtick (`` ` ``) use করো। Bash এ backslash (`\`)।

`-e` মানে **environment variable** — container এর ভিতরে variable পাঠানো।

SSMS দিয়ে connect করো: `localhost,1433` / `sa` / `HMSapp@12345`।

### 4.5 Image management

```powershell
docker images                          # সব image দেখো
docker pull ubuntu:22.04              # download (run না করে)
docker rmi nginx                       # image delete
docker image prune                     # unused image clean
docker system prune -a                 # সব clean (সাবধান!)
```

---

## 5. Image বনাম Container

| বিষয় | Image | Container |
|---|---|---|
| কী | Blueprint / template | চলমান instance |
| অবস্থা | Read-only | Read-write |
| কতটা | একটা image থেকে অনেক container | প্রতিটা container আলাদা |
| Storage | Disk এ saved | Memory + temp disk |
| Lifecycle | Long-lived | যেকোনো সময় delete হতে পারে |

**মনে রাখো:** Container disposable. Important data সব **volume** এ থাকতে হবে।

---

## 6. Dockerfile — নিজের image বানানো

Dockerfile হলো recipe — কীভাবে image বানাবে।

### 6.1 সহজ উদাহরণ (Node.js app)

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

### 6.2 প্রতিটা instruction এর মানে

| Instruction | কী করে |
|---|---|
| `FROM` | কোন base image থেকে শুরু করবা (must, প্রথম line) |
| `WORKDIR` | কোন folder এ কাজ হবে container এর ভিতরে |
| `COPY` | তোমার PC থেকে container এ file copy |
| `ADD` | COPY এর মতো + URL download + tar extract |
| `RUN` | Build সময় command চালাও (e.g., install) |
| `ENV` | Environment variable set করো |
| `EXPOSE` | কোন port use হবে (documentation, actual open হয় না) |
| `CMD` | Container চালু হলে কোন command default চলবে |
| `ENTRYPOINT` | CMD এর মতো, কিন্তু override করা কঠিন |
| `ARG` | Build time variable |
| `USER` | কোন user হিসেবে চলবে (security) |
| `VOLUME` | Volume mount point declare |
| `HEALTHCHECK` | Container healthy কিনা check করার command |
| `LABEL` | Metadata (author, version) |

### 6.3 CMD vs ENTRYPOINT

দুইটা confusing — পার্থক্য মনে রাখো:

- `CMD ["dotnet", "App.dll"]` — `docker run image arg` দিলে `arg` দিয়ে CMD replace হয়
- `ENTRYPOINT ["dotnet", "App.dll"]` — `docker run image arg` দিলে `arg` argument হিসেবে পাঠানো হয়

বেশিরভাগ সময় `ENTRYPOINT` use করা better।

### 6.4 Build + run

```powershell
docker build -t my-app:1.0 .       # build (current folder এর Dockerfile থেকে)
docker run -d -p 8080:80 my-app:1.0
```

`-t my-app:1.0` মানে tag — `<name>:<version>` format।

### 6.5 Multi-stage build (advanced + super important)

বড় application এ build tools আর runtime tools আলাদা। Multi-stage এ দুইটা stage:

1. **Build stage** — compile করো (heavy SDK image)
2. **Runtime stage** — শুধু run (light runtime image)

Final image এ শুধু stage 2 থাকে। ছোট, fast, secure।

```dockerfile
# Stage 1: Build
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY . .
RUN dotnet publish -c Release -o /app

# Stage 2: Runtime
FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=build /app .
ENTRYPOINT ["dotnet", "MyApp.dll"]
```

**Result:** SDK image (~১.৫ GB) থেকে শুধু compiled output runtime image (~২০০ MB) তে copy হয়। Final image ~২২০ MB।

### 6.6 .dockerignore

`.gitignore` এর মতো — Docker build এ কোন file copy হবে না বলে দেয়।

```
**/bin/
**/obj/
**/.git/
**/.vs/
**/node_modules/
**/*.log
Dockerfile
docker-compose*.yml
```

**গুরুত্বপূর্ণ:** `bin/`, `obj/` exclude না করলে তোমার PC এর old build container এ চলে যাবে — image bloat + slow build।

---

## 7. HMS Dockerfile লাইন বাই লাইন

তোমার HMS project এর Dockerfile এ multi-stage use হয়েছে। চলো বুঝি।

```dockerfile
# Stage 1: Build
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
```
**Bangla:** Microsoft এর .NET 8 SDK image নাও। নাম দাও `build`। `/src` folder এ কাজ করবো।

```dockerfile
COPY ["HMS.Web/HMS.Web.csproj", "HMS.Web/"]
COPY ["HMS.Common/HMS.Common.csproj", "HMS.Common/"]
COPY ["HMS.Entities/HMS.Entities.csproj", "HMS.Entities/"]
COPY ["HMS.Repository/HMS.Repository.csproj", "HMS.Repository/"]
COPY ["HMS.Services/HMS.Services.csproj", "HMS.Services/"]
COPY ["HMS.Rbac/HMS.Rbac.csproj", "HMS.Rbac/"]
RUN dotnet restore "HMS.Web/HMS.Web.csproj"
```
**Bangla:** শুধু `.csproj` file গুলো আগে copy করি। তারপর NuGet restore।

**কেন এই trick?** Docker layer caching। প্রতিটা instruction একটা layer। যদি `.csproj` change না হয়, পরের build এ এই layer cache থেকে আসবে — NuGet restore আবার চলবে না (অনেক সময় বাঁচে)।

```dockerfile
COPY . .
WORKDIR /src/HMS.Web
RUN dotnet publish "HMS.Web.csproj" -c Release -o /app/publish /p:UseAppHost=false
```
**Bangla:** এখন বাকি সব code copy। তারপর Release mode এ publish। Output `/app/publish` folder এ।

```dockerfile
# Stage 2: Runtime
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "HMS.Web.dll"]
```
**Bangla:** নতুন ছোট image (শুধু runtime, SDK নেই)। Port 8080 expose। Stage 1 থেকে published files copy। `dotnet HMS.Web.dll` চালাও।

---

## 8. Docker Compose — multiple container

বড় app এ একটা container দিয়ে হয় না। Example:
- Web app container
- Database container
- Redis cache container
- Background worker container

প্রত্যেকটা আলাদা `docker run` চালানো ঝামেলা। **Docker Compose** — একটা YAML file এ সব define।

### 8.1 ছোট example

`docker-compose.yml`:
```yaml
services:
  web:
    image: nginx
    ports:
      - "8080:80"

  cache:
    image: redis
    ports:
      - "6379:6379"
```

Run:
```powershell
docker compose up -d        # দুটাই background এ চালু
docker compose ps           # status দেখো
docker compose logs -f      # live logs
docker compose down         # দুটাই বন্ধ + delete
```

### 8.2 Compose এর সুবিধা

- এক command এ সব start/stop
- Container গুলো auto একই network এ
- নাম দিয়ে container চিনতে পারে (DNS)
- Volumes, networks, env — এক জায়গায়
- Source control এ commit করা যায়

---

## 9. HMS docker-compose.yml বুঝা

তোমার HMS তে দুইটা service:

### 9.1 SQL Server service

```yaml
hms-db:
  image: mcr.microsoft.com/mssql/server:2022-latest
  container_name: hms-db
  environment:
    ACCEPT_EULA: "Y"
    MSSQL_SA_PASSWORD: "HMSapp@12345"
    MSSQL_PID: "Developer"
  ports:
    - "1433:1433"
  volumes:
    - hms-db-data:/var/opt/mssql
  healthcheck:
    test: ["CMD-SHELL", "/opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P 'HMSapp@12345' -C -Q 'SELECT 1' || exit 1"]
    interval: 10s
    timeout: 5s
    retries: 10
    start_period: 30s
  networks:
    - hms-net
```

| লাইন | কী করে |
|---|---|
| `image` | Microsoft এর SQL Server 2022 use |
| `container_name` | Container এর নাম fix |
| `MSSQL_SA_PASSWORD` | SA user password (strong হতে হবে) |
| `MSSQL_PID: Developer` | Free Developer edition (production না) |
| `ports: 1433:1433` | তোমার PC এর 1433 → container এর 1433 (SSMS connect করতে পারবা) |
| `volumes: hms-db-data` | Database file persist (container delete হলেও থাকবে) |
| `healthcheck` | DB ready কিনা auto check |
| `networks: hms-net` | Internal network |

### 9.2 HMS Web service

```yaml
hms-web:
  build:
    context: .
    dockerfile: Dockerfile
  container_name: hms-web
  depends_on:
    hms-db:
      condition: service_healthy
  environment:
    ASPNETCORE_ENVIRONMENT: "Production"
    ASPNETCORE_URLS: "http://+:8080"
    ConnectionStrings__HMSConnStr: "Server=hms-db,1433;Database=HMSDb3;User Id=sa;Password=HMSapp@12345;TrustServerCertificate=True;MultipleActiveResultSets=true"
  ports:
    - "8080:8080"
  networks:
    - hms-net
```

**গুরুত্বপূর্ণ trick — Connection string:**
```
Server=hms-db,1433
```
এখানে `hms-db` হলো container এর নাম। Docker network এর ভিতরে container নাম DNS এর মতো কাজ করে। তাই IP address লাগে না — সরাসরি নাম use করা যায়।

**`depends_on` + `service_healthy`:** DB healthy না হওয়া পর্যন্ত web start হবে না। এটা চমৎকার feature।

**`ConnectionStrings__HMSConnStr`:** ASP.NET Core এ `__` (double underscore) মানে nested config। এটা `appsettings.json` এর `ConnectionStrings:HMSConnStr` কে override করে।

### 9.3 Volumes + networks

```yaml
volumes:
  hms-db-data:

networks:
  hms-net:
    driver: bridge
```

- `hms-db-data` — Docker managed volume। Container delete হলেও DB data থাকবে।
- `hms-net` — bridge network। দুই container একই network এ — নাম দিয়ে কথা বলে।

---

## 10. HMS পুরো project Docker এ চালানো

এখন full step-by-step।

### Step 1: Docker Desktop চালু আছে কিনা check

```powershell
docker ps
```
যদি error পায় ("daemon not running") — Docker Desktop start করো (Windows Start menu থেকে)।

### Step 2: HMS folder এ যাও

```powershell
cd d:\Encoders\HMS
```

### Step 3: Build + Run

```powershell
docker compose up --build
```

**যা হবে:**
1. SQL Server image download (~১.৫ GB, প্রথমবার)
2. .NET SDK + ASP.NET runtime image download
3. তোমার HMS image build (~৫-১০ মিনিট প্রথমবার)
4. দুইটা container start
5. Logs screen এ stream হবে

### Step 4: Browser এ test

http://localhost:8080 — login `admin` / `HMSapp@12345`।

### Step 5: Background এ চালাও

```powershell
docker compose down               # বন্ধ
docker compose up -d              # background এ চালু
docker compose logs -f hms-web    # web এর live log দেখো
```

### Step 6: Database migration

প্রথমবার DB খালি। Migration চালাও তোমার host machine থেকে:

```powershell
dotnet ef database update --project HMS.Repository --startup-project HMS.Web --connection "Server=localhost,1433;Database=HMSDb3;User Id=sa;Password=HMSapp@12345;TrustServerCertificate=True"
```

(Container এর port 1433 expose করা আছে, তাই host থেকে connect করা যায়।)

### Step 7: Daily commands

```powershell
docker compose up -d                    # চালু
docker compose down                     # বন্ধ + delete (volume থাকবে)
docker compose down -v                  # বন্ধ + volume মুছে ফেলো (DB data হারাবে)
docker compose ps                       # status
docker compose logs -f hms-web          # web log
docker compose logs -f hms-db           # DB log
docker compose restart hms-web          # শুধু web restart
docker compose exec hms-web bash        # web container এ shell
docker compose exec hms-db bash         # DB container এ shell
docker compose build --no-cache         # cache ছাড়া rebuild
docker compose pull                     # base image update
```

---

## 11. Volumes — data persistence

Container মুছে গেলে ভিতরের data হারায়। Volume দিয়ে save।

### তিন ধরনের volume

#### 11.1 Named volume (recommended)

```yaml
volumes:
  - hms-db-data:/var/opt/mssql
```
Docker manage করে। Path জানার দরকার নেই। Cross-platform কাজ করে।

```powershell
docker volume ls                  # সব volume দেখো
docker volume inspect hms-db-data # detail
docker volume rm hms-db-data      # delete (সাবধান!)
```

#### 11.2 Bind mount (host folder)

```yaml
volumes:
  - ./data:/var/opt/mssql       # PC এর ./data → container
```

Host folder সরাসরি mount। Development এ ভালো — code change container এ instantly দেখা যায়।

#### 11.3 tmpfs (memory only)

```yaml
volumes:
  - /tmp/cache:tmpfs
```

Memory তে — fast কিন্তু restart এ data যায়।

### Practical test

```powershell
# Volume create + DB চালু
docker run -d --name test-db -e ACCEPT_EULA=Y -e MSSQL_SA_PASSWORD=Test@12345 -v test-vol:/var/opt/mssql mcr.microsoft.com/mssql/server:2022-latest

# Container delete
docker rm -f test-db

# একই volume দিয়ে নতুন container - data থাকবে
docker run -d --name test-db2 -e ACCEPT_EULA=Y -e MSSQL_SA_PASSWORD=Test@12345 -v test-vol:/var/opt/mssql mcr.microsoft.com/mssql/server:2022-latest
```

---

## 12. Networks — container communication

### Network এর ধরন

| Driver | কাজ |
|---|---|
| `bridge` | Default। Containers একই host এ একে অপরের সাথে কথা বলে |
| `host` | Container directly host network use করে (port mapping লাগে না) |
| `none` | কোনো network নেই |
| `overlay` | Multi-host swarm cluster এ |

### Custom network বানানো

```powershell
docker network create my-net
docker run -d --name app --network my-net nginx
docker run -d --name db --network my-net mysql
```

এখন `app` container এর ভিতর থেকে `ping db` কাজ করবে।

### Compose এ auto network

```yaml
services:
  web:
    image: nginx
  db:
    image: mysql
```
Compose auto একটা default network বানায়। দুই service একই network এ। `web` container থেকে `db` নাম দিয়ে কথা বলা যায়।

---

## 13. Environment variables + secrets

### Env variables দেওয়ার ৩ উপায়

**1. Inline:**
```powershell
docker run -e ACCEPT_EULA=Y -e MSSQL_SA_PASSWORD=Test@12345 ...
```

**2. Compose file:**
```yaml
environment:
  ASPNETCORE_ENVIRONMENT: "Production"
  DB_PASSWORD: "secret123"
```

**3. .env file (recommended):**

`.env` file বানাও:
```
DB_PASSWORD=HMSapp@12345
DB_NAME=HMSDb3
```

`docker-compose.yml`:
```yaml
environment:
  MSSQL_SA_PASSWORD: ${DB_PASSWORD}
  ConnectionStrings__HMSConnStr: "Server=hms-db;Database=${DB_NAME};User Id=sa;Password=${DB_PASSWORD};..."
```

`.env` কখনো git এ commit করো না। `.gitignore` এ add করো।

### Secrets (production)

Production এ password env এ রাখা insecure। Use:
- Docker secrets (swarm mode এ)
- Azure Key Vault / AWS Secrets Manager
- HashiCorp Vault

---

## 14. Docker Hub — push/pull

Docker Hub হলো image এর Facebook — তুমি image upload (push) করো, অন্যরা download (pull) করে।

### 14.1 Account create

https://hub.docker.com — free account খুলো। Username মনে রাখো (e.g., `bappy123`)।

### 14.2 CLI দিয়ে login

```powershell
docker login
# Username: bappy123
# Password: ******
```

### 14.3 Image tag করো (push এর আগে must)

Docker Hub এ push করতে image নাম এই format এ হতে হবে:
```
<username>/<image-name>:<tag>
```

```powershell
# Build (current Dockerfile থেকে)
docker build -t bappy123/hms-web:1.0 .

# অথবা existing image কে retag
docker tag hms-web:latest bappy123/hms-web:1.0
```

### 14.4 Push

```powershell
docker push bappy123/hms-web:1.0
```

প্রথমবার সব layer upload হবে — slow। পরে শুধু changed layers।

Browser এ যাও https://hub.docker.com/u/bappy123 — তোমার image দেখবা।

### 14.5 Pull (অন্য PC থেকে)

```powershell
docker pull bappy123/hms-web:1.0
docker run -d -p 8080:8080 bappy123/hms-web:1.0
```

### 14.6 Multi-tag

```powershell
docker tag bappy123/hms-web:1.0 bappy123/hms-web:latest
docker push bappy123/hms-web:latest
```

`:latest` tag default — `docker pull bappy123/hms-web` মানে `bappy123/hms-web:latest`।

### 14.7 Private registry (Azure Container Registry example)

```powershell
# ACR তে login
docker login myregistry.azurecr.io
# username + password ACR থেকে নাও

docker tag hms-web:1.0 myregistry.azurecr.io/hms-web:1.0
docker push myregistry.azurecr.io/hms-web:1.0
```

---

## 15. Image optimization

ছোট image = fast deploy + কম storage + কম security risk।

### 15.1 Alpine base image

`node:20` (~1 GB) vs `node:20-alpine` (~150 MB) — Alpine Linux ছোট।

```dockerfile
FROM node:20-alpine    # ছোট
FROM nginx:alpine      # ছোট
```

⚠️ .NET এ alpine support আছে কিন্তু কিছু library issue হতে পারে। সাবধান।

### 15.2 Multi-stage (already শিখেছো)

Build tools final image এ রাখো না।

### 15.3 .dockerignore ঠিক করো

`bin/`, `obj/`, `node_modules/`, `.git/` exclude করলে build context ছোট, fast।

### 15.4 Layer কম করো

প্রতিটা `RUN` একটা layer। একসাথে combine করলে layer কমে:

```dockerfile
# খারাপ (3 layer)
RUN apt update
RUN apt install -y curl
RUN apt install -y git

# ভালো (1 layer)
RUN apt update && apt install -y curl git && rm -rf /var/lib/apt/lists/*
```

### 15.5 Image size check

```powershell
docker images
docker history hms-web:1.0      # প্রতিটা layer এর size
```

### 15.6 Distroless (advanced)

Google এর distroless image — শুধু runtime, কোনো shell নেই। সবচেয়ে ছোট, সবচেয়ে secure।

```dockerfile
FROM gcr.io/distroless/dotnet:8
```

---

## 16. Health checks + restart policy

### 16.1 Health check

App চলছে কিনা auto check।

Dockerfile এ:
```dockerfile
HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD curl -f http://localhost:8080/health || exit 1
```

Compose এ (HMS এ আছে):
```yaml
healthcheck:
  test: ["CMD-SHELL", "..."]
  interval: 10s
  timeout: 5s
  retries: 10
```

`docker ps` এ container এর pাশে `(healthy)` বা `(unhealthy)` দেখাবে।

### 16.2 Restart policy

Container crash করলে auto restart।

```yaml
restart: always              # সবসময় restart
restart: on-failure          # শুধু error এ
restart: unless-stopped      # manually stop না করলে restart (recommended)
restart: "no"                # কখনো না (default)
```

---

## 17. Debugging

Docker শেখার সবচেয়ে important skill: **error পড়া**।

### 17.1 সাধারণ error সমাধান

#### "Port is already allocated"
```
Bind for 0.0.0.0:8080 failed: port is already allocated
```
**কারণ:** তোমার PC এর port 8080 অন্য process use করছে।
**সমাধান:**
- অন্য container বন্ধ করো: `docker ps` → `docker stop <name>`
- বা compose এ port change করো: `"8090:8080"`

#### "Cannot connect to the Docker daemon"
**সমাধান:** Docker Desktop চালু করো।

#### Image build slow
**কারণ:** `.dockerignore` এ `bin/`, `obj/` নেই।
**সমাধান:** `.dockerignore` ঠিক করো।

#### Container immediately exit
```powershell
docker ps -a              # exit code দেখো
docker logs <name>        # কেন crash হলো
```

#### "Connection refused" between containers
**কারণ:** একই network এ নেই, বা service নাম ভুল।
**সমাধান:** Compose use করো — auto network। Container নাম সঠিক ভাবে use করো।

#### "Image not found"
**সমাধান:**
```powershell
docker pull <image>      # download
docker images            # local image list
```

### 17.2 Debug commands

```powershell
docker ps -a                          # সব container (exited সহ)
docker logs <container>               # log
docker logs -f <container>            # live log
docker logs --tail 100 <container>    # শেষ 100 লাইন
docker inspect <container>            # full detail (JSON)
docker stats                          # CPU/memory live
docker top <container>                # process list ভিতরে
docker exec -it <container> bash      # shell এ ঢোকো
docker exec -it <container> sh        # alpine এ bash নেই, sh use
docker diff <container>               # কী file change হয়েছে
docker port <container>               # port mapping
```

### 17.3 Container এর ভিতরে gone wrong?

```powershell
docker exec -it hms-web bash
ls /app                # files আছে কিনা
cat /app/appsettings.json
env                    # environment variables দেখো
ps aux                 # process list
exit
```

### 17.4 Network debug

```powershell
docker network ls
docker network inspect hms-net
docker exec hms-web ping hms-db    # connectivity test
```

### 17.5 Cleanup (storage ভর্তি হলে)

```powershell
docker container prune          # exited containers delete
docker image prune              # dangling images
docker image prune -a           # সব unused image
docker volume prune             # unused volume (সাবধান!)
docker system prune             # সব unused
docker system prune -a --volumes  # nuclear option (সব মুছে)
docker system df                # space usage দেখো
```

---

## 18. সব command এর reference list

### Container
```
docker run [options] image            # নতুন container চালাও
docker start <name>                   # stopped container চালু
docker stop <name>                    # graceful stop
docker kill <name>                    # force stop
docker restart <name>                 # restart
docker pause <name>                   # pause
docker unpause <name>                 # resume
docker rm <name>                      # delete
docker rm -f <name>                   # force delete
docker ps                             # চলমান
docker ps -a                          # সব
docker logs <name>                    # log দেখো
docker exec -it <name> bash           # ভিতরে যাও
docker cp <name>:/path /host/path     # file copy (container → host)
docker cp /host/path <name>:/path     # file copy (host → container)
docker rename old new                 # নাম change
docker stats                          # live resource usage
```

### Image
```
docker images                         # list
docker pull <image>                   # download
docker push <image>                   # upload
docker build -t name:tag .            # build
docker build --no-cache -t name:tag . # cache ছাড়া
docker tag old new                    # rename/retag
docker rmi <image>                    # delete
docker history <image>                # layer history
docker inspect <image>                # detail
docker save -o file.tar <image>       # export to file
docker load -i file.tar               # import from file
```

### Volume
```
docker volume create <name>
docker volume ls
docker volume inspect <name>
docker volume rm <name>
docker volume prune
```

### Network
```
docker network create <name>
docker network ls
docker network inspect <name>
docker network connect <net> <container>
docker network disconnect <net> <container>
docker network rm <name>
```

### Compose
```
docker compose up                     # foreground
docker compose up -d                  # background
docker compose up --build             # rebuild image
docker compose down                   # stop + remove
docker compose down -v                # + volume delete
docker compose ps                     # status
docker compose logs                   # সব service log
docker compose logs -f <service>      # live একটা service
docker compose restart <service>
docker compose stop                   # stop, delete না
docker compose start                  # restart stopped
docker compose exec <service> bash    # shell
docker compose build                  # build image
docker compose pull                   # base image update
docker compose config                 # config validate + show
docker compose top                    # process list
```

### System
```
docker version
docker info
docker system df              # disk usage
docker system prune           # cleanup
docker login
docker logout
```

---

## 19. ৭ দিনের practice plan

### Day 1: Basics
- Docker Desktop install
- `hello-world`, `nginx`, `redis` চালাও
- `docker run`, `ps`, `logs`, `stop`, `rm` মুখস্থ
- Container এর ভিতরে যাও, ঘুরে দেখো

### Day 2: Image বুঝো
- `docker pull`, `docker images`, `docker rmi`
- Multiple version pull করো (`nginx:1.20`, `nginx:1.21`)
- Image inspect, history দেখো

### Day 3: প্রথম Dockerfile
- একটা simple HTML file বানাও
- Nginx base image দিয়ে Dockerfile লিখো
- Build, run, browser এ test করো
- ICache trick: কিছু change করে rebuild করো — কোন layer cache হয়?

### Day 4: Multi-stage + .NET
- HMS এর Dockerfile পড়ো
- নিজে একটা small .NET console app এর Dockerfile লিখো
- Multi-stage এ লেখো — image size compare করো

### Day 5: Compose + HMS
- HMS এর `docker-compose.yml` পড়ো
- `docker compose up --build` — full HMS চালাও
- Browser এ test, SSMS দিয়ে DB connect
- Volume test: down → up → data থাকছে কিনা?
- `down -v` করো → up করো → data হারিয়েছে confirm

### Day 6: Networking + debugging
- Custom network বানাও, দুই container connect
- HMS তে break করো (ভুল connection string দাও) → log debug
- One container delete করে restart — recover হয়?

### Day 7: Push/pull
- Docker Hub account খোলো
- HMS image build → tag → push
- অন্য folder এ গিয়ে pull → run
- Image size optimize করো — `.dockerignore`, multi-stage refine

---

## 20. Common mistakes + best practices

### ❌ Common mistakes

1. **Production এ root user চালানো** — security risk। `USER appuser` use করো।
2. **Secret env এ hardcode** — git এ commit হলে compromise। `.env` + `.gitignore` use।
3. **`latest` tag use করা** — version control হারায়। Always specific tag (`1.0`, `1.2.3`)।
4. **Volume ছাড়া DB চালানো** — container delete = data gone।
5. **`.dockerignore` না রাখা** — image bloat, slow build।
6. **প্রতিটা change এ `--no-cache` build** — সময় নষ্ট। Cache thinking করে Dockerfile লিখো।
7. **এক container এ একাধিক process** — Docker philosophy: one container, one process।
8. **`docker system prune -a --volumes` carelessly চালানো** — Production volume মুছে যেতে পারে।

### ✅ Best practices

1. **Multi-stage build** সবসময়
2. **Minimal base image** (alpine, distroless)
3. **`.dockerignore` ঠিক রাখো**
4. **Layer cache optimize** — কম change হয় এমন instruction উপরে
5. **Specific version tag** (`nginx:1.21-alpine`, not `nginx:latest`)
6. **Healthcheck** define করো
7. **Restart policy** (`unless-stopped`)
8. **One process per container**
9. **Logs stdout/stderr এ পাঠাও** (file না)
10. **Secrets** env বাইরে রাখো (Vault, Key Vault)
11. **Read-only filesystem** যেখানে possible (`read_only: true`)
12. **Resource limits** define (CPU, memory)
13. **Non-root user** — `USER appuser`
14. **Image scan** — vulnerability check (`docker scout cves <image>`)

---

## শেষ কথা (Final words)

এই guide পড়ে শুধু পড়লে হবে না — **প্রতিটা example নিজে চালাও**। Break করো, debug করো, fix করো। ৭ দিন এই plan follow করলে তুমি Docker comfortable ভাবে use করতে পারবা।

পরবর্তী step:
1. **Kubernetes** (K8s) — container orchestration at scale
2. **CI/CD** — GitHub Actions দিয়ে auto build + push
3. **Cloud deploy** — Azure App Service, Azure Container Apps, AWS ECS

মনে রাখো: Docker tool, business problem না। **HMS এর কোনো real problem solve করতে Docker use করো** — সেটাই শেখার সবচেয়ে দ্রুত উপায়।

---

**File path:** `docs/learning/DOCKER-MASTERY-BD.md`
**Maintained by:** HMS team
**Last updated:** 2026-05-12
