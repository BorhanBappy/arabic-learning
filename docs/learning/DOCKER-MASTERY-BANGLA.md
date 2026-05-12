# Docker Mastery Guide (Bangla + English)

> এই একটা file পড়ে যেকেউ এক দিনে Docker শিখে কাজ শুরু করতে পারবে।
> কোনো video লাগবে না। সব example HMS project এর সাথে।
>
> **কীভাবে use করবা:** উপর থেকে নিচে পড়ো। প্রতিটা command নিজে type করে চালাও — copy paste করো না, type করো। এতে মাথায় বসবে।

---

## সূচিপত্র (Table of Contents)

1. [Docker কী এবং কেন (Why Docker)](#1-docker-কী-এবং-কেন)
2. [মূল তিনটি শব্দ — Image, Container, Dockerfile](#2-মূল-তিনটি-শব্দ)
3. [Docker install + প্রথম container](#3-docker-install--প্রথম-container)
4. [প্রতিদিনের Docker commands (cheat sheet)](#4-প্রতিদিনের-docker-commands)
5. [Image বনাম Container — গভীরে](#5-image-বনাম-container)
6. [Dockerfile লেখা — শূন্য থেকে](#6-dockerfile-লেখা)
7. [Multi-stage build (HMS এর Dockerfile)](#7-multi-stage-build)
8. [.dockerignore — কেন দরকার](#8-dockerignore)
9. [Volumes — data persist করা](#9-volumes)
10. [Networks — container দের কথোপকথন](#10-networks)
11. [Environment variables এবং secrets](#11-environment-variables-এবং-secrets)
12. [Port mapping বুঝা](#12-port-mapping)
13. [Docker Compose — multi-container app](#13-docker-compose)
14. [HMS পুরোটা Docker এ চালানো (step by step)](#14-hms-পুরোটা-docker-এ-চালানো)
15. [Docker Hub — push এবং pull](#15-docker-hub--push-এবং-pull)
16. [Image optimization — ছোট, দ্রুত image](#16-image-optimization)
17. [Health checks](#17-health-checks)
18. [Logs দেখা এবং debug করা](#18-logs-এবং-debug)
19. [Container এর ভিতরে ঢোকা](#19-container-এর-ভিতরে-ঢোকা)
20. [Production এ deploy](#20-production-deploy)
21. [Docker security — basic rules](#21-docker-security)
22. [সাধারণ ভুল এবং সমাধান](#22-সাধারণ-ভুল-এবং-সমাধান)
23. [শেখার ৭ দিনের plan](#23-৭-দিনের-plan)
24. [Quick reference — সব command একসাথে](#24-quick-reference)

---

## 1. Docker কী এবং কেন

### সমস্যা (The problem)

ধরো তুমি HMS তোমার laptop এ চালাও — সব ঠিকঠাক। তারপর তুমি code তোমার বন্ধুকে দিলে। সে চালাতে গিয়ে error পেল:

- ".NET 8 install নেই"
- "SQL Server install নেই"
- "Port 5000 already in use"
- "Connection string ভুল"

এটা software industry এর বিখ্যাত সমস্যা — **"It works on my machine!"**

### Docker সমাধান কীভাবে দেয়

Docker একটা **box (container)** বানায়, যার ভিতরে:

- তোমার code
- .NET runtime
- সব dependencies
- Configuration

সব **একসাথে** package করা থাকে। এই box যেকোনো computer (Windows, Mac, Linux, Cloud) এ একইভাবে চলবে।

### বাস্তব উদাহরণ — শিপিং কন্টেইনার

আগে জাহাজে মাল পাঠাতে হলে — চাল আলাদা বস্তায়, কাপড় আলাদা বাক্সে, মেশিন আলাদা ভাবে। বিশাল ঝামেলা।

তারপর কেউ বলল: "সব একই size এর steel box এ ভরে দাও।" এই box যেকোনো জাহাজ, truck, port এ একইভাবে কাজ করে।

**Docker container = software এর জন্য সেই steel box।**

### Docker কেন এত popular

| আগের সমস্যা | Docker সমাধান |
|---|---|
| App ভিন্ন ভিন্ন PC তে ভিন্ন আচরণ করে | সব container এ একই আচরণ |
| Setup এ ঘণ্টার পর ঘণ্টা | এক command এ চালু |
| New developer এর onboarding কঠিন | `docker compose up` — ব্যাস |
| Production আর dev আলাদা | একই image সব জায়গায় |
| Server দামী, কম use হয় | একটা server এ বহু container |

### কখন Docker use করবা না

সবকিছু Docker এ ঢালার দরকার নেই। ছোট script, একটা সাধারণ console tool — এসবে Docker overkill। কিন্তু তোমার মতো full app (web + DB + queue + cache) — Docker perfect।

---

## 2. মূল তিনটি শব্দ

এই তিনটা না বুঝলে Docker বোঝা অসম্ভব।

### Image (ছবি / blueprint)

Image হলো একটা **recipe** বা **template**। File এর মতো — তোমার hard disk এ থাকে। **চলে না।**

উদাহরণ:
- `mcr.microsoft.com/dotnet/aspnet:8.0` — Microsoft এর তৈরি ASP.NET 8 runtime image
- `mcr.microsoft.com/mssql/server:2022-latest` — SQL Server 2022 image
- `nginx:latest` — Nginx web server
- `redis:7` — Redis cache

### Container (চলমান instance)

Container হলো image থেকে তৈরি একটা **চলমান copy**।

| Image | Container |
|---|---|
| Recipe | আসল কেক |
| Class (programming এ) | Object/instance |
| File | Process |
| Static | Running |

একটা image থেকে তুমি ১০টা container চালাতে পারো। প্রতিটা সম্পূর্ণ আলাদা — কিন্তু সবার ভিতরে একই software।

### Dockerfile (instruction list)

Dockerfile হলো একটা **text file** যেখানে লেখা: "আমার image কীভাবে বানাবে।"

Step by step instruction। যেমন:
1. .NET 8 SDK নাও
2. আমার source code copy করো
3. `dotnet build` চালাও
4. Port 8080 খুলো

Dockerfile + `docker build` = Image।
Image + `docker run` = Container।

```
[Dockerfile]  →  docker build  →  [Image]  →  docker run  →  [Container — চলছে]
   (recipe)         (বানাও)         (template)     (চালাও)         (live app)
```

---

## 3. Docker install + প্রথম container

### Install

**Windows:**
1. https://www.docker.com/products/docker-desktop/ থেকে Docker Desktop download
2. Install করো
3. Restart দাও
4. Docker Desktop চালু করো (Start menu → Docker Desktop)
5. Taskbar এ whale icon stable হবে — ৩০ সেকেন্ড অপেক্ষা করো

**Verify:**

```powershell
docker --version
docker run hello-world
```

`hello-world` চালালে যা হয়:
1. `hello-world` image তোমার PC তে আছে কিনা দেখে
2. না থাকলে Docker Hub থেকে download করে (~১ MB)
3. সেটা থেকে container চালায়
4. Container একটা message print করে বন্ধ হয়

এটাই Docker এর পুরো cycle — ছোট আকারে।

### দ্বিতীয় test — Nginx web server

```powershell
docker run -d -p 8080:80 --name my-nginx nginx
```

ব্যাখ্যা:
- `-d` — background এ চালাও (detached)
- `-p 8080:80` — তোমার PC এর 8080 port → container এর 80 port
- `--name my-nginx` — container এর নাম দাও
- `nginx` — image নাম

এখন browser এ যাও: **http://localhost:8080** → Nginx welcome page।

বন্ধ করতে:

```powershell
docker stop my-nginx
docker rm my-nginx
```

**৩০ সেকেন্ডে web server start, ৩০ সেকেন্ডে delete।** এটাই Docker এর শক্তি।

---

## 4. প্রতিদিনের Docker commands

এই সব command মুখস্থ করার দরকার নেই — print করে monitor এর পাশে রাখো।

### Container related

| Command | কাজ |
|---|---|
| `docker ps` | চলমান container দেখো |
| `docker ps -a` | সব container (বন্ধ গুলো সহ) |
| `docker run <image>` | নতুন container চালাও |
| `docker run -d <image>` | Background এ চালাও |
| `docker run -it <image> bash` | Interactive shell নাও |
| `docker stop <name/id>` | Container থামাও |
| `docker start <name/id>` | বন্ধ container চালু করো |
| `docker restart <name/id>` | Restart |
| `docker rm <name/id>` | Container delete |
| `docker rm -f <name/id>` | চলমান container ও delete |
| `docker logs <name/id>` | Log দেখো |
| `docker logs -f <name/id>` | Live log (follow) |
| `docker exec -it <name> bash` | চলমান container এ ঢুকে shell নাও |
| `docker stats` | CPU/RAM usage live |
| `docker top <name>` | Container এর processes |
| `docker inspect <name>` | বিস্তারিত info |

### Image related

| Command | কাজ |
|---|---|
| `docker images` | সব image list |
| `docker pull <image>` | Image download |
| `docker push <image>` | Image upload (registry তে) |
| `docker build -t <name> .` | Dockerfile থেকে image build |
| `docker rmi <image>` | Image delete |
| `docker tag <src> <new>` | Image এ নতুন নাম দাও |
| `docker history <image>` | Image এর সব layer |

### Cleanup (storage বাঁচানো)

| Command | কাজ |
|---|---|
| `docker system df` | কতটুকু disk use করছে |
| `docker container prune` | বন্ধ container delete |
| `docker image prune` | Unused image delete |
| `docker volume prune` | Unused volume delete |
| `docker system prune` | সব unused জিনিস delete |
| `docker system prune -a --volumes` | পুরো clean (সাবধান) |

---

## 5. Image বনাম Container — গভীরে

### Image কীভাবে তৈরি হয়

Image **layer** দিয়ে তৈরি। প্রতিটা Dockerfile instruction একটা layer বানায়।

উদাহরণ:

```dockerfile
FROM ubuntu:22.04           # Layer 1: Ubuntu base
RUN apt-get update          # Layer 2: package list update
RUN apt-get install -y curl # Layer 3: curl install
COPY app.sh /app.sh         # Layer 4: file copy
CMD ["/app.sh"]             # Metadata (layer না)
```

প্রতিটা layer **read-only**। Docker এই layers cache করে — তাই দ্বিতীয় বার build অনেক fast।

### Container কীভাবে কাজ করে

Container = Image + একটা **read-write layer** উপরে।

```
+-------------------+
| Read-write layer  |  ← container এ লেখা সব এখানে
+-------------------+
| Image layer 4     |
| Image layer 3     |  ← read-only, share হয়
| Image layer 2     |
| Image layer 1     |
+-------------------+
```

Container delete করলে সেই top layer মুছে যায় — তাই data হারায়। সেজন্যই **volume** লাগে (পরে দেখো)।

### একই image থেকে অনেক container

```powershell
docker run -d -p 8081:80 --name web1 nginx
docker run -d -p 8082:80 --name web2 nginx
docker run -d -p 8083:80 --name web3 nginx
```

তিনটা সম্পূর্ণ আলাদা container — কিন্তু একই image share করছে। Disk এ image এক copy। RAM এ তিনটা process।

---

## 6. Dockerfile লেখা

### সবচেয়ে simple Dockerfile

ধরো একটা ছোট Python script:

**app.py:**
```python
print("Hello from Docker!")
```

**Dockerfile:**
```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY app.py .
CMD ["python", "app.py"]
```

Build + run:

```powershell
docker build -t my-python-app .
docker run my-python-app
```

Output: `Hello from Docker!`

### সবগুলো Dockerfile instruction

| Instruction | কাজ | উদাহরণ |
|---|---|---|
| `FROM` | Base image | `FROM node:20` |
| `WORKDIR` | Container এর কাজের folder | `WORKDIR /app` |
| `COPY` | File host → container | `COPY . .` |
| `ADD` | COPY + URL/tar support | `ADD https://x.com/f.tar /` |
| `RUN` | Build সময় command চালাও | `RUN npm install` |
| `CMD` | Container start হলে চালাও | `CMD ["node", "app.js"]` |
| `ENTRYPOINT` | CMD এর মতো, কিন্তু override কঠিন | `ENTRYPOINT ["dotnet"]` |
| `ENV` | Environment variable | `ENV NODE_ENV=production` |
| `EXPOSE` | কোন port use হবে (documentation) | `EXPOSE 8080` |
| `ARG` | Build সময়ের variable | `ARG VERSION=1.0` |
| `USER` | কোন user হিসেবে চালাবে | `USER node` |
| `VOLUME` | Persistent path declare | `VOLUME /data` |
| `LABEL` | Metadata | `LABEL author="Bappy"` |
| `HEALTHCHECK` | Health check command | নিচে দেখো |

### CMD vs ENTRYPOINT

| | CMD | ENTRYPOINT |
|---|---|---|
| উদ্দেশ্য | Default command | আসল executable |
| Override করা | সহজ (`docker run img cmd`) | কঠিন (`--entrypoint` লাগে) |
| Combine | দুটা একসাথে use করা যায় | |

**Best practice:** `ENTRYPOINT ["node"]` + `CMD ["app.js"]` — তাহলে user অন্য file চালাতে পারবে: `docker run img server.js`।

### RUN best practice

**খারাপ:**
```dockerfile
RUN apt-get update
RUN apt-get install -y curl
RUN apt-get install -y wget
```
এটা ৩টা layer বানায় — image বড় হয়।

**ভালো:**
```dockerfile
RUN apt-get update && \
    apt-get install -y curl wget && \
    rm -rf /var/lib/apt/lists/*
```
এক layer, cache clean — image ছোট।

---

## 7. Multi-stage build

তোমার HMS Dockerfile multi-stage। কেন?

**সমস্যা:** .NET app build করতে SDK লাগে (~১.৫ GB)। কিন্তু চালাতে শুধু runtime লাগে (~২০০ MB)। SDK production এ বহন করা waste।

**সমাধান:** দুই stage।
1. **Build stage** — SDK image, code compile
2. **Runtime stage** — runtime image, শুধু compiled output copy

### সরল উদাহরণ

```dockerfile
# Stage 1: Build
FROM node:20 AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Runtime
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
```

Final image এ Node.js নেই — শুধু compiled HTML/CSS/JS এবং Nginx।

### তোমার HMS Dockerfile — line by line

**Stage 1: Build**

```dockerfile
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
```
.NET 8 SDK image নাও, এই stage এর নাম `build`।

```dockerfile
WORKDIR /src
```
Container এর `/src` folder এ কাজ করবো।

```dockerfile
COPY ["HMS.Web/HMS.Web.csproj", "HMS.Web/"]
COPY ["HMS.Common/HMS.Common.csproj", "HMS.Common/"]
... (আরো 4টা)
RUN dotnet restore "HMS.Web/HMS.Web.csproj"
```
শুধু `.csproj` আগে copy করি, তারপর `dotnet restore`।

**কেন আগে শুধু csproj?** Caching। তুমি যদি শুধু একটা `.cs` file change করো, NuGet restore আবার চালাতে হবে না।

```dockerfile
COPY . .
WORKDIR /src/HMS.Web
RUN dotnet publish "HMS.Web.csproj" -c Release -o /app/publish /p:UseAppHost=false
```
বাকি code copy, তারপর publish। Output `/app/publish` এ।

**Stage 2: Runtime**

```dockerfile
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "HMS.Web.dll"]
```

ছোট runtime image, শুধু publish folder copy। Container start হলে `dotnet HMS.Web.dll`।

**Final image size:** ~২২০ MB (SDK ছাড়া)। Multi-stage না হলে ~১.৭ GB হতো।

---

## 8. .dockerignore

`.gitignore` এর মতো — কোন file Docker build এ যাবে না।

**কেন দরকার:**
- Build দ্রুত (কম file copy)
- Image ছোট
- Secrets accidental ভাবে image এ যাবে না

**HMS এর .dockerignore:**

```
# Build outputs
**/bin/
**/obj/
**/out/
**/publish/

# IDE / VCS
**/.vs/
**/.vscode/
**/.idea/
**/.git/

# Secrets — খুব important
**/*.user
**/secrets.json
**/appsettings.Development.json
**/appsettings.Local.json

# Logs
**/*.log
**/logs/

# Misc
**/node_modules/
*.md
```

**Rule of thumb:** যা `.gitignore` এ আছে — সাধারণত `.dockerignore` এও থাকা উচিত। প্লাস: secrets, dev config।

---

## 9. Volumes

### সমস্যা

Container delete করলে ভিতরের সব data হারায়। SQL Server container delete = পুরো database গায়েব।

### সমাধান: Volume

Volume = host machine এ একটা storage যা container এর folder এর সাথে link করা।

### তিন ধরনের volume

**1. Named volume** (সবচেয়ে common, recommended)

```powershell
docker run -d -v hms-db-data:/var/opt/mssql sqlserver
```

`hms-db-data` Docker manage করে। Container delete হলেও থাকে।

**তোমার HMS এ এটাই use হয়েছে:**
```yaml
volumes:
  - hms-db-data:/var/opt/mssql
```

**2. Bind mount** (host এর specific folder)

```powershell
docker run -d -v D:\my-data:/app/data myapp
```

তোমার `D:\my-data` folder সরাসরি mount। Development এ ভালো (live code update)।

**3. tmpfs** (RAM এ, temporary)

```powershell
docker run --tmpfs /tmp myapp
```

Container বন্ধ হলেই উড়ে যায়। Sensitive data বা cache এর জন্য।

### Volume commands

```powershell
docker volume ls                  # সব volume list
docker volume create my-vol       # নতুন volume
docker volume inspect hms-db-data # বিস্তারিত
docker volume rm my-vol           # delete
docker volume prune               # unused গুলো clean
```

### Volume কোথায় থাকে (Windows)

```
\\wsl$\docker-desktop-data\data\docker\volumes\
```

সাধারণত তুমি এখানে handle করার দরকার নেই — Docker সব manage করে।

---

## 10. Networks

### Default behavior

দুটা container default এ আলাদা network এ। একে অপরকে চিনে না।

### কেন network লাগে

তোমার HMS web container কে SQL Server container এর সাথে কথা বলতে হবে। তাই **একই network** এ থাকা চাই।

### Network types

| Type | কী |
|---|---|
| `bridge` | Default, single host এ container রা কথা বলে |
| `host` | Container = host এর network (no isolation) |
| `none` | কোনো network নেই |
| `overlay` | Multi-host (Docker Swarm) |

### সরল উদাহরণ

```powershell
# Network বানাও
docker network create my-net

# দুই container সেই network এ
docker run -d --name db --network my-net postgres
docker run -d --name web --network my-net myapp
```

এখন `web` container ভিতর থেকে `db` নাম দিয়ে DB কে চিনতে পারবে — কোনো IP লাগবে না!

### তোমার HMS এ

```yaml
networks:
  hms-net:
    driver: bridge
```

দুই container `hms-net` এ আছে। তাই connection string এ:
```
Server=hms-db,1433;...
```

`hms-db` = container name = DNS name।

### Network commands

```powershell
docker network ls                   # সব network
docker network inspect my-net       # বিস্তারিত
docker network create my-net        # বানাও
docker network rm my-net            # delete
docker network connect my-net web   # চলমান container কে network এ যোগ করো
docker network disconnect my-net web
```

---

## 11. Environment variables এবং secrets

### Environment variable কেন

Code change না করেই behavior change করার উপায়। যেমন:
- Connection string
- API key
- Port number
- Environment name (Development/Production)

### তিন উপায়ে set করা

**1. Dockerfile এ:**
```dockerfile
ENV ASPNETCORE_ENVIRONMENT=Production
```

**2. `docker run` এ:**
```powershell
docker run -e DB_PASSWORD=secret123 myapp
```

**3. Compose file এ:**
```yaml
environment:
  ASPNETCORE_ENVIRONMENT: "Production"
  ConnectionStrings__HMSConnStr: "Server=hms-db;..."
```

### .env file (সবচেয়ে সুন্দর)

প্রজেক্ট root এ `.env` file:

```
DB_PASSWORD=HMSapp@12345
DB_NAME=HMSDb3
ASPNETCORE_ENVIRONMENT=Production
```

Compose এ:
```yaml
environment:
  MSSQL_SA_PASSWORD: ${DB_PASSWORD}
```

**গুরুত্বপূর্ণ:** `.env` git এ commit করো না। `.gitignore` এ যোগ করো।

### .NET এর special syntax

.NET এ nested config use করতে হলে `__` (দুই underscore):

`appsettings.json`:
```json
{
  "ConnectionStrings": {
    "HMSConnStr": "..."
  }
}
```

Environment variable হিসেবে:
```
ConnectionStrings__HMSConnStr=Server=...
```

`:` কে `__` দিয়ে replace করো।

### Production এ secrets

Compose file এ password লেখা **কখনই production safe না**। সমাধান:

- **Docker secrets** (Swarm mode)
- **Azure Key Vault** / AWS Secrets Manager
- **HashiCorp Vault**
- **Kubernetes secrets**

Local dev এ `.env` ঠিক আছে। Production এ external secret manager use করো।

---

## 12. Port mapping

### বুনিয়াদী ধারণা

Container এর ভিতরে app একটা port এ চলে (যেমন 80, 8080, 5000)। কিন্তু তোমার host PC থেকে browser দিয়ে সেটা access করতে হলে — **port mapping** চাই।

### Syntax: `-p HOST:CONTAINER`

```powershell
docker run -p 8080:80 nginx
```

মানে: তোমার PC এর **8080** → container এর **80**।

Browser এ: http://localhost:8080 → container এর Nginx দেখাবে।

### Multiple port

```powershell
docker run -p 8080:80 -p 8443:443 nginx
```

### Random port

```powershell
docker run -p 80 nginx
```

Docker একটা random host port নিবে। `docker ps` দিয়ে দেখো কোনটা।

### Specific IP তে bind

```powershell
docker run -p 127.0.0.1:8080:80 nginx
```

শুধু localhost থেকে access — অন্য কেউ network এ পাবে না।

### EXPOSE বনাম -p

```dockerfile
EXPOSE 8080
```

এটা **শুধু documentation** — কোনো port আসলে খোলে না। `-p` দিতেই হবে actual mapping এর জন্য।

---

## 13. Docker Compose

### সমস্যা

তোমার app এ ৩টা container লাগে — web + DB + redis। প্রতিটা আলাদা `docker run` চালানো ঝামেলার:

```powershell
docker network create app-net
docker run -d --name db --network app-net -v db-data:/var/lib/postgresql -e POSTGRES_PASSWORD=pass postgres
docker run -d --name redis --network app-net redis
docker run -d --name web --network app-net -p 8080:80 -e DB_HOST=db -e REDIS_HOST=redis myapp
```

৪ লাইন — মনে রাখা কঠিন। নতুন developer কে বুঝানো আরো কঠিন।

### সমাধান: docker-compose.yml

একটা YAML file এ সব define। তারপর এক command এ চালু।

### সরল compose example

```yaml
services:
  web:
    image: nginx
    ports:
      - "8080:80"

  db:
    image: postgres
    environment:
      POSTGRES_PASSWORD: mysecret
    volumes:
      - db-data:/var/lib/postgresql/data

volumes:
  db-data:
```

চালাও:
```powershell
docker compose up -d
```

ব্যাস। দুই container চালু, network auto তৈরি, volume তৈরি।

### Compose command গুলো

| Command | কাজ |
|---|---|
| `docker compose up` | চালাও (foreground) |
| `docker compose up -d` | Background |
| `docker compose up --build` | Rebuild করে চালাও |
| `docker compose down` | বন্ধ + container delete |
| `docker compose down -v` | Volume ও delete (DATA হারাবে) |
| `docker compose ps` | Status |
| `docker compose logs -f` | সব container এর live log |
| `docker compose logs -f web` | শুধু web এর log |
| `docker compose restart` | Restart all |
| `docker compose restart web` | শুধু web restart |
| `docker compose exec web bash` | Web container এ shell |
| `docker compose stop` | শুধু থামাও (delete না) |
| `docker compose start` | বন্ধ ছিল, আবার চালাও |
| `docker compose pull` | Image update download |

### তোমার HMS এর docker-compose.yml

দুটা service:

**1. hms-db (SQL Server):**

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

**2. hms-web (.NET app):**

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

**গুরুত্বপূর্ণ ব্যাখ্যা:**

- `build:` — image ready নেই, Dockerfile দিয়ে build করবো
- `container_name:` — fixed name (default এ folder_service_1 হয়)
- `depends_on:` — DB ready হওয়ার আগে web start হবে না
- `condition: service_healthy` — DB এর healthcheck pass হওয়া পর্যন্ত wait
- `Server=hms-db,1433` — `hms-db` = container name (DNS এর মতো কাজ করে)
- `volumes: hms-db-data` — named volume, container delete হলেও DB থাকবে
- `networks: hms-net` — দুই service একই network এ

---

## 14. HMS পুরোটা Docker এ চালানো

এই section টা hands-on। প্রতিটা step নিজে করো।

### Step 1: Docker Desktop চালু আছে কিনা check করো

```powershell
docker ps
```

Error আসলে → Start menu → "Docker Desktop" → চালু করো → ৩০ সেকেন্ড wait।

### Step 2: HMS folder এ যাও

```powershell
cd d:\Encoders\HMS
```

### Step 3: Build + Run এক command এ

```powershell
docker compose up --build
```

প্রথমবার যা ঘটবে:

1. SQL Server image download (~১.৫ GB) — ৫-১০ মিনিট
2. .NET SDK image download (~৭০০ MB) — ৩-৫ মিনিট
3. .NET runtime image download (~২০০ MB)
4. তোমার HMS image build — ৫-১০ মিনিট
5. দুই container start
6. Screen এ live log

যা দেখতে চাও:
- `hms-db` থেকে: "SQL Server is now ready"
- `hms-web` থেকে: "Now listening on: http://[::]:8080"

### Step 4: Browser এ test

http://localhost:8080

HMS login page আসবে। Login: `admin` / `HMSapp@12345`।

প্রথমবার DB খালি — login fail হতে পারে।

### Step 5: Database migration চালাও

আরেকটা PowerShell window খুলো (compose log টা চলতে দাও):

```powershell
cd d:\Encoders\HMS
dotnet ef database update --project HMS.Repository --startup-project HMS.Web --connection "Server=localhost,1433;Database=HMSDb3;User Id=sa;Password=HMSapp@12345;TrustServerCertificate=True"
```

এটা container এর SQL Server এ connect করবে (port 1433 expose আছে), tables বানাবে।

### Step 6: আবার browser refresh

এখন login করতে পারবে।

### Step 7: Background এ চালাও

প্রথম terminal এ `Ctrl+C` দাও। তারপর:

```powershell
docker compose up -d
```

`-d` = detached = background। Terminal close করতে পারো, container চলবে।

### Step 8: Status check

```powershell
docker compose ps
docker compose logs -f hms-web
```

### Step 9: বন্ধ করো

```powershell
docker compose down       # Container delete, volume থাকে (DB safe)
docker compose down -v    # Volume ও delete (DB হারাবে — সাবধান)
```

### Step 10: SSMS দিয়ে DB দেখো

SQL Server Management Studio:
- Server: `localhost,1433`
- Auth: SQL Server Authentication
- User: `sa`
- Password: `HMSapp@12345`
- "Trust server certificate" check করো

সব tables দেখতে পারবা।

---

## 15. Docker Hub — push এবং pull

Docker Hub = GitHub এর মতো, কিন্তু image এর জন্য। Free account, public image free।

### Account খোলা

1. https://hub.docker.com → Sign Up
2. Username মনে রাখো (যেমন `bappy123`)
3. Email verify করো

### Login

```powershell
docker login
```

Username + password দাও। Success message দেখাবে।

### Pull (download)

```powershell
docker pull nginx
docker pull mysql:8.0
docker pull mcr.microsoft.com/dotnet/aspnet:8.0
```

`:tag` না দিলে `:latest` ধরা হয়।

### Tag — image কে নাম দাও

Push করার আগে image তে তোমার username প্রয়োগ করতে হবে।

```powershell
# তোমার HMS image build
docker build -t hms-web:1.0 .

# Tag করো — username/imagename:version
docker tag hms-web:1.0 bappy123/hms-web:1.0
docker tag hms-web:1.0 bappy123/hms-web:latest
```

### Push (upload)

```powershell
docker push bappy123/hms-web:1.0
docker push bappy123/hms-web:latest
```

প্রথমবার ৫-১০ মিনিট। পরে শুধু changed layer upload হয় — দ্রুত।

### Verify

https://hub.docker.com/r/bappy123/hms-web — তোমার image দেখাবে।

### অন্য কেউ চালাবে কীভাবে

```powershell
docker pull bappy123/hms-web:1.0
docker run -d -p 8080:8080 bappy123/hms-web:1.0
```

এক command এ HMS চালু — অন্য PC তে, অন্য দেশে — কোনো setup ছাড়া।

### Private repository

Free account এ ১টা private repo পাবা। Push করার আগে web থেকে repo create করো → "Private" select করো।

### Tagging strategy (production এ)

| Tag | কখন use |
|---|---|
| `latest` | সর্বশেষ stable (default) |
| `1.0`, `1.1` | Specific version |
| `1.0.5` | Patch version |
| `dev`, `staging`, `prod` | Environment specific |
| `git-sha-abc123` | Git commit এর সাথে link |

**Production এ `latest` use করা ঝুঁকিপূর্ণ** — exact version দাও।

### অন্য Registry

Docker Hub একমাত্র না:

| Registry | Provider |
|---|---|
| Docker Hub | Docker Inc |
| GitHub Container Registry | GitHub (`ghcr.io`) |
| Azure Container Registry | Microsoft |
| Amazon ECR | AWS |
| Google Container Registry | Google |

ACR এ push:
```powershell
docker tag hms-web:1.0 myacr.azurecr.io/hms-web:1.0
docker push myacr.azurecr.io/hms-web:1.0
```

---

## 16. Image optimization

ছোট image মানে: দ্রুত pull, কম storage, কম attack surface।

### Trick 1: ছোট base image

| Base | Size |
|---|---|
| `ubuntu:22.04` | ~৭৭ MB |
| `debian:slim` | ~৭৪ MB |
| `alpine:3.18` | ~৭ MB |

**Alpine** হলো সবচেয়ে ছোট Linux distribution। কিন্তু glibc নেই — কিছু software কাজ করে না (যেমন .NET এ alpine variant আলাদা)।

```dockerfile
FROM mcr.microsoft.com/dotnet/aspnet:8.0-alpine
```

### Trick 2: Multi-stage build

আগে দেখানো হয়েছে। Build tools final image এ আসে না।

### Trick 3: Layer একসাথে combine

খারাপ:
```dockerfile
RUN apt-get update
RUN apt-get install -y curl
RUN apt-get install -y wget
```

ভালো:
```dockerfile
RUN apt-get update && \
    apt-get install -y curl wget && \
    rm -rf /var/lib/apt/lists/*
```

### Trick 4: .dockerignore use করো

`bin/`, `obj/`, `node_modules/`, `.git/` exclude।

### Trick 5: Cache invalidation কম করো

```dockerfile
COPY package.json .
RUN npm install     # শুধু package.json change হলে আবার চলবে
COPY . .            # code change হলে শুধু এই layer change
```

`COPY . .` আগে দিলে — যেকোনো file change এ npm install আবার চলবে।

### Trick 6: Image size মাপো

```powershell
docker images
docker history my-image
docker history my-image --no-trunc
```

History দেখলে বুঝবা কোন layer বড়।

### বাস্তব উদাহরণ

| App | অপ্টিমাইজ ছাড়া | অপ্টিমাইজ পরে |
|---|---|---|
| Node.js | ১.২ GB | ১৮০ MB |
| .NET 8 | ১.৭ GB | ২২০ MB |
| Python | ৯০০ MB | ১২০ MB |

---

## 17. Health checks

### সমস্যা

Container "Up" দেখাচ্ছে — কিন্তু আসলে app crash করেছে, শুধু process চলছে। এটা detect করতে healthcheck।

### Dockerfile এ:

```dockerfile
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:8080/health || exit 1
```

### Compose এ:

```yaml
healthcheck:
  test: ["CMD-SHELL", "curl -f http://localhost:8080/health || exit 1"]
  interval: 30s
  timeout: 5s
  retries: 3
  start_period: 10s
```

### তোমার HMS এর SQL Server healthcheck

```yaml
healthcheck:
  test: ["CMD-SHELL", "/opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P 'HMSapp@12345' -C -Q 'SELECT 1' || exit 1"]
  interval: 10s
  timeout: 5s
  retries: 10
  start_period: 30s
```

`SELECT 1` চালিয়ে দেখে DB ready কিনা। `start_period: 30s` মানে: প্রথম ৩০ সেকেন্ড healthcheck fail হলেও container "starting" দেখাবে — unhealthy না।

### Status check

```powershell
docker ps
```

`STATUS` column এ দেখাবে: `Up 2 minutes (healthy)` বা `(unhealthy)`।

---

## 18. Logs এবং debug

### Log দেখা

```powershell
docker logs <container>           # সব log
docker logs -f <container>        # Live (follow)
docker logs --tail 100 <container># শেষ ১০০ লাইন
docker logs --since 10m <container># শেষ ১০ মিনিট
docker logs -f --tail 50 hms-web  # Combine
```

### Compose এ:

```powershell
docker compose logs -f
docker compose logs -f hms-web
docker compose logs --tail 50 hms-db
```

### Log কোথায় store হয়

Default এ Docker JSON file এ লেখে:
```
C:\ProgramData\Docker\containers\<id>\<id>-json.log
```

Big log file disk ভরে ফেলতে পারে। তাই:

```yaml
services:
  hms-web:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

প্রতি file ১০ MB, ৩টা file rotate।

### Debug technique

**1. Container এ ঢুকে দেখো:**
```powershell
docker exec -it hms-web bash
```

**2. App কী file দেখছে:**
```powershell
docker exec hms-web ls /app
```

**3. Environment variables:**
```powershell
docker exec hms-web env
```

**4. Network connectivity:**
```powershell
docker exec hms-web ping hms-db
```

**5. Port listen করছে কিনা:**
```powershell
docker exec hms-web netstat -tlnp
```

(Container এ net-tools install না থাকতে পারে — `apt install -y net-tools` লাগতে পারে।)

---

## 19. Container এর ভিতরে ঢোকা

`docker exec` দিয়ে চলমান container এ shell নাও।

```powershell
docker exec -it hms-web bash       # bash shell
docker exec -it hms-web sh         # sh (alpine এ)
docker exec -it hms-db /bin/bash
```

`-it` মানে: interactive + TTY (keyboard input কাজ করবে)।

ভিতরে যা করতে পারো:

```bash
ls /app                # files দেখো
cat appsettings.json   # config পড়ো
ps aux                 # processes
top                    # live CPU/RAM
env                    # env vars
exit                   # বের হও
```

### One-off command

Shell ছাড়াই:

```powershell
docker exec hms-web ls /app
docker exec hms-web dotnet --version
docker exec hms-db /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P 'HMSapp@12345' -Q "SELECT name FROM sys.databases"
```

---

## 20. Production deploy

### Production এ ভিন্ন কী

| Local Dev | Production |
|---|---|
| `latest` tag | Specific version (`1.2.3`) |
| Password compose এ | Secret manager |
| Log console এ | Centralized (ELK, Datadog) |
| SQLite/SQL Server local | Managed DB (Azure SQL, RDS) |
| একটা container | Multiple replicas |
| `docker compose` | Kubernetes / ECS / App Service |

### Deployment options (সহজ থেকে কঠিন)

**1. Docker Compose on VM**
- Cheapest, simplest
- VM তে SSH → `docker compose up -d`
- ছোট app এ ভালো

**2. Azure App Service for Containers** ⭐ (তোমার জন্য recommended)
- Push to ACR → App Service auto pull
- HTTPS auto
- Auto scale

**3. Azure Container Instances (ACI)**
- Single container, serverless
- Pay per second

**4. Azure Container Apps**
- Container + auto scale + Dapr
- App Service এর modern version

**5. AWS ECS / Fargate**
- AWS এর equivalent

**6. Kubernetes (AKS, EKS, GKE)**
- Most powerful, most complex
- বড় team, বড় app এ

### Deployment workflow (CI/CD)

```
Code push → GitHub
    ↓
GitHub Actions trigger
    ↓
Build Docker image
    ↓
Run tests
    ↓
Push to ACR (image:1.2.3)
    ↓
Deploy to Azure App Service
    ↓
Run DB migrations
    ↓
Health check
    ↓
Success ✓
```

এটাই **DevOps**। এক push, production live।

---

## 21. Docker security

বড় বড় bug এড়াতে এই rules:

### Rule 1: Root user হিসেবে চালিও না

খারাপ (default):
```dockerfile
FROM node:20
COPY . /app
CMD ["node", "/app/server.js"]
# Default এ root হিসেবে চলবে — খারাপ
```

ভালো:
```dockerfile
FROM node:20
RUN useradd -m -u 1000 appuser
COPY --chown=appuser:appuser . /app
USER appuser
CMD ["node", "/app/server.js"]
```

### Rule 2: Specific tag use করো

খারাপ: `FROM node` বা `FROM node:latest`
ভালো: `FROM node:20.10.0-slim`

`latest` change হতে পারে — তোমার build break হতে পারে।

### Rule 3: Secrets image এ embed করো না

```dockerfile
ENV API_KEY=secret123    # খারাপ — image এর সাথে যাবে
```

Runtime এ pass করো:
```powershell
docker run -e API_KEY=secret123 myapp
```

### Rule 4: Image scan করো

Docker Desktop built-in scanner আছে:
```powershell
docker scout cves my-image
```

Vulnerability list দেখাবে।

### Rule 5: Read-only file system

```powershell
docker run --read-only myapp
```

Container ভিতরে কিছু লিখতে পারবে না — ransomware প্রতিরোধ।

### Rule 6: Resource limit

```powershell
docker run -m 512m --cpus="1.5" myapp
```

একটা container পুরো server এর RAM/CPU খেয়ে ফেলতে পারবে না।

### Rule 7: Trusted base image

Microsoft, Node.js Foundation, Postgres official — এসব trust করো। Random user এর image এ malware থাকতে পারে।

---

## 22. সাধারণ ভুল এবং সমাধান

### "Cannot connect to the Docker daemon"

Docker Desktop চালু নেই। Start menu → Docker Desktop → চালু করো।

### "Port is already allocated"

```
Error: Bind for 0.0.0.0:8080 failed: port is already allocated
```

অন্য কিছু port 8080 use করছে। হয় সেটা বন্ধ করো, অথবা compose এ:
```yaml
ports:
  - "8090:8080"
```

খুঁজে বের করতে:
```powershell
netstat -ano | findstr :8080
```

### "No space left on device"

Docker disk ভরে গেছে।

```powershell
docker system df       # কতটুকু use
docker system prune    # unused clean
docker system prune -a --volumes  # সব clean (সাবধান, data হারাতে পারে)
```

### "Image not found"

Tag ভুল হয়েছে বা image নেই।

```powershell
docker images          # local images
docker pull <image>    # pull করো
```

### "Container exits immediately"

```powershell
docker ps -a           # exited container
docker logs <name>     # কারণ
```

সাধারণ কারণ:
- App crash (config ভুল)
- ENTRYPOINT/CMD ভুল
- Port conflict
- Permission denied

### "Permission denied" (Linux)

Volume mount এ permission issue।
```powershell
docker run -u $(id -u):$(id -g) ...
```

বা Dockerfile এ user ঠিক করো।

### Compose: "service depends on undefined service"

YAML indentation ভুল। Tab না, space use করো।

### "Network already exists"

```powershell
docker network rm <name>
```

### Build slow

`.dockerignore` check করো। `bin/`, `obj/`, `node_modules/` exclude আছে কিনা।

Cache use হচ্ছে কিনা:
```powershell
docker build --no-cache .   # cache off (debug এর জন্য)
```

### "Cannot remove image, still in use"

```powershell
docker ps -a | findstr <image-name>   # কোন container use করছে
docker rm <container>                  # আগে container delete
docker rmi <image>                     # তারপর image
```

---

## 23. ৭ দিনের plan

প্রতিদিন ১-২ ঘণ্টা। নিজে type করো। ভাঙো, ঠিক করো।

### Day 1: Basics
- Docker Desktop install
- `docker run hello-world`
- `docker run -d -p 8080:80 nginx` চালাও, browser এ দেখো
- Section 1-4 আবার পড়ো

### Day 2: Image বুঝা
- `docker pull` দিয়ে ৫টা image নাও (mysql, redis, nginx, postgres, ubuntu)
- প্রতিটা থেকে container চালাও
- `docker ps`, `docker logs`, `docker stop`, `docker rm` practice
- Section 5

### Day 3: নিজের Dockerfile
- নিজে একটা ছোট Python/Node app বানাও
- Dockerfile লেখো
- Build + run
- Section 6, 8

### Day 4: HMS এর Dockerfile
- HMS এর Dockerfile line by line পড়ো
- `docker build` চালাও HMS এ
- Multi-stage বুঝো
- Section 7

### Day 5: Compose + HMS
- HMS এর `docker compose up --build`
- Browser এ test
- Logs দেখো
- Container এ exec করো
- Section 13, 14

### Day 6: Volumes, Networks, Env
- HMS down + up — DB data থাকছে কিনা test
- `docker volume`, `docker network` commands
- Section 9, 10, 11

### Day 7: Push to Docker Hub
- Account খোলো
- HMS image build + tag + push
- অন্য folder এ pull করে চালাও
- Section 15

**৭ দিন পর তুমি Docker দিয়ে কাজ করতে পারবা।** Master হতে আরো practice লাগবে — কিন্তু job এ কাজে লাগানোর মতো skill হবে।

---

## 24. Quick reference

### সবচেয়ে use হওয়া commands

```powershell
# Container
docker ps                          # চলমান
docker ps -a                       # সব
docker run -d -p 8080:80 nginx     # background এ চালাও
docker stop <name>
docker start <name>
docker restart <name>
docker rm <name>
docker rm -f <name>                # force (চলমান হলেও)
docker logs -f <name>              # live log
docker exec -it <name> bash        # ভিতরে ঢুকো
docker stats                       # CPU/RAM live

# Image
docker images
docker pull <image>
docker push <image>
docker build -t myapp .
docker rmi <image>
docker tag old new

# Compose
docker compose up -d
docker compose up --build
docker compose down
docker compose down -v             # volume সহ delete (সাবধান)
docker compose ps
docker compose logs -f
docker compose logs -f <service>
docker compose restart <service>
docker compose exec <service> bash

# Volume
docker volume ls
docker volume create my-vol
docker volume rm my-vol
docker volume prune

# Network
docker network ls
docker network create my-net
docker network inspect my-net
docker network rm my-net

# Cleanup
docker system df                   # disk usage
docker system prune                # unused clean
docker system prune -a --volumes   # সব clean

# Hub
docker login
docker pull username/image:tag
docker push username/image:tag
docker tag local-image username/image:tag

# Debug
docker inspect <name>              # সব info
docker history <image>             # layer breakdown
docker top <name>                  # processes
docker port <name>                 # port mapping
```

### Dockerfile cheat sheet

```dockerfile
FROM <base>                # Base image
WORKDIR /app               # কাজের folder
COPY src dest              # File copy
ADD src dest               # COPY + URL/tar
RUN <command>              # Build সময় চলবে
ENV KEY=value              # Environment variable
ARG KEY=default            # Build argument
EXPOSE 8080                # Port (documentation)
USER appuser               # Non-root user
VOLUME /data               # Persistent path
CMD ["exe", "arg"]         # Default command
ENTRYPOINT ["exe"]         # Main executable
HEALTHCHECK CMD <cmd>      # Health check
LABEL key=value            # Metadata
```

### Compose YAML structure

```yaml
services:
  service-name:
    image: imagename:tag           # বা build:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: my-container
    ports:
      - "host:container"
    environment:
      KEY: value
    env_file:
      - .env
    volumes:
      - named-vol:/path
      - ./local:/path              # bind mount
    networks:
      - my-net
    depends_on:
      other-service:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost"]
      interval: 30s
      timeout: 5s
      retries: 3
    restart: unless-stopped
    deploy:
      resources:
        limits:
          memory: 512M
          cpus: '1.5'

volumes:
  named-vol:

networks:
  my-net:
    driver: bridge
```

---

## শেষ কথা

Docker শেখা = Docker চালানো। শুধু পড়লে শেখা যায় না।

প্রতিদিন একটু একটু করো। একটা container ভাঙো, ঠিক করো। তোমার HMS দিয়ে practice করো — fake project বানিও না।

৭ দিন পর তুমি বলতে পারবা: "আমি Docker পারি।" ৩০ দিন পর তুমি সবাইকে শেখাতে পারবা।

**মনে রাখো:** AI তোমার কাজ নিতে পারবে না — যদি তুমি tools গুলো AI এর চেয়ে ভালো use করতে পারো। Docker সেই tools এর একটা।

---

*এই guide এ ভুল পেলে বা আরো topic add করতে চাইলে — issue খোলো, PR পাঠাও।*

*Last updated: 2026-05-12*
