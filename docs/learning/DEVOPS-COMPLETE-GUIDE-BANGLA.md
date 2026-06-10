# DevOps সম্পূর্ণ গাইড — ASP.NET Developer থেকে DevOps Pro (Bangla)

> এই ডকুমেন্ট এমনভাবে লেখা যে — **আপনি যদি শুধু ASP.NET জানেন**, আর DevOps এর
> কিছুই না জানেন, তাও পুরোটা পড়ে আপনি বুঝবেন *আসলে কী ঘটছে* এবং কীভাবে নিজের
> ASP.NET app টাকে production-এ professional ভাবে চালাবেন।
>
> প্রতিটা টপিকে থাকবে: **কেন দরকার → কী জিনিস → কীভাবে করব → ASP.NET উদাহরণ → হাতে-কলমে practice**।
> তাড়াহুড়ো নেই — ধীরে ধীরে পড়ুন, প্রতিটা command নিজে চালান।

---

## 📑 সূচিপত্র

1. [আসল সমস্যাটা কী? DevOps কেন এল?](#১-আসল-সমস্যাটা-কী-devops-কেন-এল)
2. [DevOps আসলে কী — সহজ ভাষায়](#২-devops-আসলে-কী--সহজ-ভাষায়)
3. [Linux — কারণ server এ Windows থাকে না](#৩-linux--কারণ-server-এ-windows-থাকে-না)
4. [Shell script — হাতের কাজ automate করা](#৪-shell-script--হাতের-কাজ-automate-করা)
5. [Networking — request আপনার app পর্যন্ত কীভাবে আসে](#৫-networking--request-আপনার-app-পর্যন্ত-কীভাবে-আসে)
6. [Git — code কে নিরাপদে manage করা](#৬-git--code-কে-নিরাপদে-manage-করা)
7. [Docker — "আমার মেশিনে তো চলছিল" সমস্যার সমাধান](#৭-docker--আমার-মেশিনে-তো-চলছিল-সমস্যার-সমাধান)
8. [Docker Compose — App + Database একসাথে](#৮-docker-compose--app--database-একসাথে)
9. [CI/CD — push করলেই automatic deploy](#৯-cicd--push-করলেই-automatic-deploy)
10. [Kubernetes — অনেক container একসাথে চালানো](#১০-kubernetes--অনেক-container-একসাথে-চালানো)
11. [Infrastructure as Code — server কে code দিয়ে বানানো](#১১-infrastructure-as-code--server-কে-code-দিয়ে-বানানো)
12. [Cloud — কারো server ভাড়া নেওয়া](#১২-cloud--কারো-server-ভাড়া-নেওয়া)
13. [Monitoring — app বেঁচে আছে কিনা কীভাবে জানব](#১৩-monitoring--app-বেঁচে-আছে-কিনা-কীভাবে-জানব)
14. [Security — হ্যাক হওয়ার আগে রক্ষা](#১৪-security--হ্যাক-হওয়ার-আগে-রক্ষা)
15. [SRE — কত uptime, কত reliability](#১৫-sre--কত-uptime-কত-reliability)
16. [Incident — যখন রাত ৩টায় সব বন্ধ হয়ে যায়](#১৬-incident--যখন-রাত-৩টায়-সব-বন্ধ-হয়ে-যায়)
17. [পুরো জিনিস একসাথে — একটা ASP.NET project end-to-end](#১৭-পুরো-জিনিস-একসাথে--একটা-aspnet-project-end-to-end)
18. [শেখার roadmap — কোন order এ শিখবেন](#১৮-শেখার-roadmap--কোন-order-এ-শিখবেন)

---

## ১. আসল সমস্যাটা কী? DevOps কেন এল?

ধরুন আপনি একজন ASP.NET developer। আপনি Visual Studio তে `F5` চাপলেন, app চলল,
সব কাজ করল। আপনি খুশি। তারপর কী হয়?

আপনার এই app টা **client এর কাছে পৌঁছাতে হবে** — একটা server এ চলতে হবে যেটা
24 ঘণ্টা on থাকে, হাজার হাজার মানুষ ব্যবহার করে। এখানেই আসল সমস্যাগুলো শুরু:

| সমস্যা | বাস্তবে কী হয় |
|--------|----------------|
| **"আমার মেশিনে তো চলছিল!"** | আপনার PC তে চলে, server এ গিয়ে crash করে — কারণ .NET version, config, dependency আলাদা। |
| **Deploy করতে ভয়** | প্রতিবার নতুন version দিতে গেলে হাত কাঁপে — যদি ভেঙে যায়? |
| **Manual কাজ** | প্রতিবার হাতে file copy, IIS restart, DB script run — ভুল হওয়ার সুযোগ অনেক। |
| **App ডাউন কিন্তু জানেন না** | রাত ২টায় app বন্ধ, সকালে client ফোন দিয়ে জানায়। |
| **এক server এ load বেশি** | হঠাৎ ১০,০০০ user — এক server সামলাতে পারে না। |

**DevOps** এই সব সমস্যার সমাধান। এটা কোনো একটা tool না — এটা একটা **কাজ করার
পদ্ধতি (culture)** যেখানে:

- code লেখা থেকে production পর্যন্ত পুরো রাস্তা **automate** করা হয়,
- ভুল হলে **সাথে সাথে ধরা পড়ে**,
- deploy করা **নিরাপদ এবং সহজ** হয়,
- আর developer ই production এর **খেয়াল রাখে** ("you build it, you run it")।

> 💡 **মূল কথা:** DevOps মানে — "Dev" (যারা code লেখে) আর "Ops" (যারা server চালায়)
> এর মাঝের দেয়াল ভেঙে ফেলা। আপনি ASP.NET developer হলেও এখন থেকে আপনি জানবেন
> আপনার app কীভাবে production-এ চলে।

---

## ২. DevOps আসলে কী — সহজ ভাষায়

DevOps এর একটা চক্র (lifecycle) আছে। ASP.NET এর ভাষায় বললে:

```
Plan      → কী feature বানাব ঠিক করা
  ↓
Code      → ASP.NET এ code লেখা (যা আপনি এখন করেন)
  ↓
Build     → code কে compile করা (dotnet build)
  ↓
Test      → unit test চালানো (dotnet test)
  ↓
Release   → package বানানো (Docker image)
  ↓
Deploy    → server এ পাঠানো (Kubernetes/Cloud)
  ↓
Operate   → app চালু রাখা
  ↓
Monitor   → নজর রাখা (CPU, error, user)
  ↓
(আবার Plan এ ফিরে যাওয়া — feedback নিয়ে)
```

আপনি এখন শুধু **Code** আর সামান্য **Build/Test** করেন। DevOps শিখলে আপনি পুরো
চক্রটা নিজে handle করতে পারবেন।

### ৫টা মূলনীতি যা সব সময় মনে রাখবেন

1. **Automation** — একটা কাজ ২ বার করলে, ৩য় বার যেন script করে ফেলেন।
2. **Small changes** — একসাথে ১০০টা পরিবর্তন না দিয়ে, ছোট ছোট করে দিন। ভাঙলে
   সহজে ধরা পড়ে।
3. **Everything in Git** — code, config, server setup — সব Git এ রাখুন।
4. **Measure** — যা মাপতে পারেন না, তা ভালো করতে পারেন না। সব কিছু monitor করুন।
5. **Blameless** — কিছু ভাঙলে মানুষকে দোষ না দিয়ে, system/process ঠিক করুন।

---

## ৩. Linux — কারণ server এ Windows থাকে না

আপনি Windows + Visual Studio তে কাজ করেন। কিন্তু পৃথিবীর **৯০%+ server Linux এ
চলে** (কারণ free, fast, stable)। তাই Linux জানা **আবশ্যক**।

ভয় পাবেন না — শুরুতে মাত্র ২০-৩০টা command জানলেই হবে। আর আপনার Windows-এই
**WSL** দিয়ে Linux চালাতে পারবেন।

### Windows-এ Linux চালু করা (WSL)

```powershell
# PowerShell admin হিসেবে চালান
wsl --install
# restart দিন, তারপর Ubuntu চালু হবে
```

### Linux এ folder কোথায় কী থাকে

```
/              সব কিছুর শুরু (root)
/etc           config file গুলো (যেমন nginx এর setting)
/var/log       সব log এখানে — error খুঁজতে এখানে আসবেন
/home          user দের folder
/opt           install করা software
```

### প্রতিদিনের command (এগুলো মুখস্থ হয়ে যাবে)

```bash
pwd                       # এখন কোন folder এ আছি
ls -la                    # সব file দেখাও (hidden সহ)
cd /var/log               # folder এ ঢোকো
cat appsettings.json      # file এর content দেখাও
less bigfile.log          # বড় file পড়ো (q চেপে বের হও)
tail -f app.log           # log live দেখো (নতুন line আসতে থাকবে)
grep "Exception" app.log  # file এর ভেতর "Exception" খোঁজো
find / -name "*.dll"      # পুরো system এ .dll file খোঁজো
df -h                     # disk কতটা ভরেছে
free -h                   # RAM কতটা ব্যবহার হচ্ছে
```

### File permission (এটা প্রায়ই লাগবে)

```
-rwxr-xr--   এর মানে:
 rwx (owner: read+write+execute)
 r-x (group: read+execute)
 r-- (other: শুধু read)

chmod 755 deploy.sh    # script কে চালানোর permission দাও
chown bappy:bappy file # file এর মালিকানা বদলাও
```

### Service চালানো (আপনার app ও এভাবেই চলবে)

```bash
systemctl status myapp     # myapp চলছে কিনা
systemctl restart myapp    # restart দাও
systemctl enable myapp     # server চালু হলেই auto start
journalctl -u myapp -f     # myapp এর log live দেখো
```

> 🎯 **Practice:** WSL install করুন। একটা user বানান, `nginx` install করুন
> (`sudo apt install nginx`), চালু করুন, আর browser এ `localhost` খুলে দেখুন
> nginx এর page আসছে কিনা।

---

## ৪. Shell script — হাতের কাজ automate করা

Shell script মানে — কয়েকটা command একটা file এ লিখে রাখা, যাতে বারবার হাতে
টাইপ করতে না হয়। ASP.NET এ আপনি `.bat` file দেখেছেন — এটা তারই Linux version।

### একটা deploy script এর উদাহরণ

```bash
#!/usr/bin/env bash
set -euo pipefail          # error হলেই থামো, লুকিয়ে রেখো না

echo "=> Code টানছি..."
git pull origin main

echo "=> Build করছি..."
dotnet publish -c Release -o ./publish

echo "=> পুরোনো app থামাচ্ছি..."
systemctl stop myapp

echo "=> নতুন file বসাচ্ছি..."
cp -r ./publish/* /var/www/myapp/

echo "=> app আবার চালু করছি..."
systemctl start myapp

echo "✅ Deploy শেষ!"
```

### গুরুত্বপূর্ণ অভ্যাস

- প্রতিটা script এর শুরুতে `set -euo pipefail` দিন — ভুল হলে চুপ করে না থেকে
  জোরে থামবে।
- variable সব সময় quote করুন: `"$path"`, `$path` না।
- script **idempotent** বানান — মানে ২ বার চালালেও সমস্যা হবে না।

### Cron — নির্দিষ্ট সময়ে auto চালানো

```bash
# crontab -e দিয়ে নিচের line যোগ করুন
# প্রতিদিন রাত ২টায় database backup নেবে
0 2 * * *  /home/bappy/backup-db.sh
```

> 🎯 **Practice:** একটা `backup.sh` লিখুন যা আপনার database এর backup নেবে,
> ফাইলের নামে তারিখ বসাবে, আর ৭ দিনের পুরোনো backup মুছে ফেলবে।

---

## ৫. Networking — request আপনার app পর্যন্ত কীভাবে আসে

যখন কেউ `https://myhospital.com` লেখে browser এ, পেছনে অনেক কিছু ঘটে। এটা না
জানলে production এ problem debug করতে পারবেন না।

| জিনিস | সহজ ব্যাখ্যা |
|-------|--------------|
| **IP address** | প্রতিটা মেশিনের ঠিকানা (যেমন `103.55.12.8`)। |
| **Port** | এক মেশিনে অনেক service — port দিয়ে আলাদা করা হয়। `:80` = HTTP, `:443` = HTTPS, `:5000` = আপনার ASP.NET app সাধারণত এখানে চলে। |
| **DNS** | নাম (`myhospital.com`) কে IP তে অনুবাদ করে — অনেকটা phonebook। |
| **HTTP/HTTPS** | web এর ভাষা। HTTPS = HTTP + encryption (নিরাপদ)। |
| **Load balancer** | অনেক server এর মধ্যে traffic ভাগ করে দেয়। |
| **Reverse proxy** | nginx — বাইরের request নিয়ে আপনার ASP.NET app (port 5000) এ পাঠায়। |

### একটা request এর যাত্রা

```
User browser
   ↓ (DNS: myhospital.com → 103.55.12.8 খুঁজে বের করে)
Server এর port 443 (HTTPS)
   ↓
Nginx (reverse proxy) — SSL খোলে
   ↓
আপনার ASP.NET app (Kestrel, port 5000)
   ↓
Database
```

### Debug করার tools

```bash
ping myhospital.com       # server পর্যন্ত পৌঁছানো যায় কিনা
curl -v https://myhospital.com   # পুরো request/response দেখো
dig myhospital.com        # DNS ঠিক আছে কিনা
ss -tulpn                 # কোন কোন port এ service চলছে
```

> 🎯 **Practice:** `curl -v https://github.com` চালান। দেখুন কোথায় DNS resolve
> হচ্ছে, কোথায় SSL handshake হচ্ছে, আর response এ কী status code আসছে (200?)।

---

## ৬. Git — code কে নিরাপদে manage করা

Git হল আপনার code এর **time machine** — প্রতিটা পরিবর্তন save থাকে, ভুল করলে
পেছনে ফিরে যাওয়া যায়, আর অনেকজন একসাথে কাজ করতে পারে। CI/CD এর ভিত্তি এটা।

### প্রতিদিনের কাজ

```bash
git status                    # কী কী বদলেছে
git add .                     # পরিবর্তন stage করো
git commit -m "patient module যোগ করলাম"  # snapshot save
git push origin main          # server এ পাঠাও
git pull                      # অন্যের পরিবর্তন নাও
```

### Branch — আলাদা জায়গায় কাজ করা

```bash
git checkout -b feature/billing   # নতুন branch বানিয়ে সেখানে যাও
# ... কাজ করো, commit করো ...
git checkout main                 # main এ ফেরো
git merge feature/billing         # কাজটা main এ আনো
git log --oneline --graph         # history দেখো
```

### ভালো অভ্যাস

- এক commit = এক যৌক্তিক পরিবর্তন। মেসেজ অর্থপূর্ণ লিখুন।
- সরাসরি `main` এ কাজ না করে **branch + Pull Request** ব্যবহার করুন।
- **কখনো password/secret commit করবেন না।** `.gitignore` এ `appsettings.json`
  এর secret গুলো রাখুন।

```gitignore
# .gitignore উদাহরণ
bin/
obj/
appsettings.Development.json
*.user
```

> 🎯 **Practice:** একটা repo তে branch বানান, একটা পরিবর্তন করুন, Pull Request
> খুলুন, নিজে review করে merge করুন।

---

## ৭. Docker — "আমার মেশিনে তো চলছিল" সমস্যার সমাধান

এটা DevOps এর **সবচেয়ে গুরুত্বপূর্ণ** অংশ একজন developer এর জন্য। মন দিয়ে পড়ুন।

### সমস্যাটা আবার মনে করুন

আপনার PC তে .NET 8, একটা নির্দিষ্ট SQL version, কিছু environment variable আছে।
Server এ এগুলোর কিছুই হয়তো নেই বা version আলাদা। তাই app crash করে।

### Docker এর সমাধান

Docker আপনার app টাকে **তার সব dependency সহ একটা box (container) এ বন্দি করে**।
এই box যেখানেই নিয়ে যান — আপনার PC, server, cloud — হুবহু একইভাবে চলে।

```
Image     = একটা জমাট template (যেমন: .NET 8 + আপনার app + config)
Container = সেই image চালু অবস্থায় (running)
Registry  = image রাখার জায়গা (Docker Hub, Azure Container Registry)
```

### ASP.NET app এর জন্য একটা Dockerfile (multi-stage)

`Dockerfile` নামে file বানান আপনার project এর root এ:

```dockerfile
# ---- ধাপ ১: Build (বড় SDK দিয়ে compile) ----
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY *.csproj ./
RUN dotnet restore
COPY . .
RUN dotnet publish -c Release -o /app

# ---- ধাপ ২: Runtime (ছোট runtime দিয়ে শুধু চালাই) ----
FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=build /app .
EXPOSE 8080
ENTRYPOINT ["dotnet", "MyHospital.dll"]
```

> 💡 **Multi-stage কেন?** Build করতে বড় SDK লাগে (~800MB), কিন্তু চালাতে শুধু
> ছোট runtime (~200MB)। তাই দুই ধাপে ভাগ করে শেষ image টা ছোট রাখি।

### প্রতিদিনের Docker command

```bash
docker build -t myhospital:1.0 .   # Dockerfile থেকে image বানাও
docker run -d -p 8080:8080 myhospital:1.0   # চালাও (host:container port)
docker ps                          # কোন container চলছে
docker logs -f <id>                # container এর log দেখো
docker exec -it <id> sh            # container এর ভেতর ঢোকো
docker stop <id>                   # থামাও
docker push myhospital:1.0         # registry তে পাঠাও
```

### .dockerignore (গুরুত্বপূর্ণ)

```
bin/
obj/
.git/
*.user
```

### সেরা অভ্যাস

- ছোট base image নিন (`alpine` variant যদি সম্ভব হয়)।
- **Multi-stage build** ব্যবহার করুন।
- **Secret কখনো image এ রাখবেন না** — runtime এ environment variable দিয়ে দিন।
- container **root user দিয়ে চালাবেন না** (security)।

> 🎯 **Practice:** আপনার যেকোনো ছোট ASP.NET app কে Docker এ চালান। `docker build`,
> `docker run` করুন, browser এ `localhost:8080` খুলে দেখুন। তারপর `docker logs`
> দিয়ে app এর log দেখুন।

---

## ৮. Docker Compose — App + Database একসাথে

বাস্তব app এ শুধু আপনার ASP.NET না — একটা **database** (SQL Server), হয়তো একটা
**cache** (Redis) ও লাগে। প্রতিটা আলাদা `docker run` করা ঝামেলা। Compose একটা
file এ সব define করে দেয়।

```yaml
# docker-compose.yml
services:
  web:
    build: .                  # উপরের Dockerfile দিয়ে build
    ports:
      - "8080:8080"
    environment:
      - ConnectionStrings__Default=Server=db;Database=hms;User Id=sa;Password=Your_Pass123;TrustServerCertificate=true
    depends_on:
      - db

  db:
    image: mcr.microsoft.com/mssql/server:2022-latest
    environment:
      - ACCEPT_EULA=Y
      - SA_PASSWORD=Your_Pass123
    ports:
      - "1433:1433"
    volumes:
      - sqldata:/var/opt/mssql   # data যাতে মুছে না যায়

  cache:
    image: redis:7

volumes:
  sqldata:
```

```bash
docker compose up -d          # সব চালু করো
docker compose ps             # status দেখো
docker compose logs -f web    # web এর log দেখো
docker compose down           # সব থামাও
docker compose down -v        # data সহ মুছে ফেলো
```

> 💡 খেয়াল করুন: connection string এ server এর নাম `db` — Compose এর ভেতর
> service এর নাম দিয়েই একটা আরেকটাকে চিনে নেয়। IP লাগে না!

> 🎯 **Practice:** আপনার ASP.NET app + SQL Server কে Compose দিয়ে চালান। app যেন
> `db` নাম দিয়ে database এ connect করতে পারে তা নিশ্চিত করুন।

---

## ৯. CI/CD — push করলেই automatic deploy

এটা DevOps এর জাদু। **CI** = প্রতিবার code push করলে automatic build + test হবে।
**CD** = test পাশ করলে automatic deploy হবে।

আর কখনো হাতে file copy করতে হবে না। আর কখনো "deploy করতে ভয়" থাকবে না।

### একটা pipeline এর গল্প

```
আপনি git push করলেন
   ↓
GitHub নিজে নিজে: code নামাল → dotnet restore → dotnet build
   ↓
dotnet test (test fail করলে এখানেই থেমে যাবে — bug production এ যাবে না)
   ↓
Docker image বানাল → registry তে push করল
   ↓
Server/Kubernetes এ নতুন version deploy করল
   ↓
✅ আপনার নতুন feature live!
```

### GitHub Actions উদাহরণ (ASP.NET এর জন্য)

`.github/workflows/ci.yml` নামে file বানান:

```yaml
name: CI/CD
on:
  push:
    branches: [ main ]

jobs:
  build-and-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: .NET setup
        uses: actions/setup-dotnet@v4
        with:
          dotnet-version: '8.0.x'

      - run: dotnet restore
      - run: dotnet build --no-restore -c Release
      - run: dotnet test --no-build --verbosity normal

  docker-deploy:
    needs: build-and-test      # test পাশ করলে তবেই
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Image build & push
        run: |
          docker build -t ghcr.io/${{ github.repository }}:${{ github.sha }} .
          echo "${{ secrets.GHCR_TOKEN }}" | docker login ghcr.io -u ${{ github.actor }} --password-stdin
          docker push ghcr.io/${{ github.repository }}:${{ github.sha }}
```

### Deploy করার ৩টা কৌশল

| কৌশল | কীভাবে কাজ করে |
|------|----------------|
| **Rolling** | একটা একটা করে পুরোনো server বদলায়। ডাউনটাইম নেই। |
| **Blue/Green** | দুই environment রাখা, switch দিয়ে সাথে সাথে নতুন version এ যাওয়া। |
| **Canary** | প্রথমে ৫% user কে নতুন version দেখানো, ঠিক থাকলে বাকিদের। |

### মূলনীতি

- pipeline **দ্রুত** রাখুন — সস্তা check (build) আগে, দামি check (test) পরে।
- secret সব **GitHub Secrets** এ রাখুন, code এ না।
- deploy **reversible** রাখুন — ভাঙলে যেন এক command এ ফিরে আসা যায়।

> 🎯 **Practice:** আপনার ASP.NET repo তে উপরের `ci.yml` যোগ করুন। একটা commit
> push করুন। GitHub এর "Actions" tab এ গিয়ে দেখুন pipeline চলছে।

---

## ১০. Kubernetes — অনেক container একসাথে চালানো

যখন আপনার ১টা না, **১০-১০০টা container** অনেক server এ চালাতে হয় — তখন হাতে
manage করা অসম্ভব। **Kubernetes (K8s)** এই কাজটা করে: container চালায়, crash করলে
নিজে restart দেয়, load বাড়লে নিজে scale করে।

### মূল objects (এগুলো বুঝলেই অর্ধেক কাজ শেষ)

| Object | কাজ |
|--------|-----|
| **Pod** | সবচেয়ে ছোট একক — ১টা (বা কয়েকটা) container একসাথে। |
| **Deployment** | কয়টা copy (replica) চলবে তা ঠিক করে, update handle করে। |
| **Service** | pod গুলোর জন্য একটা stable ঠিকানা (pod মরে-বাঁচে, ঠিকানা একই থাকে)। |
| **Ingress** | বাইরের HTTP traffic কোন service এ যাবে তা ঠিক করে। |
| **ConfigMap / Secret** | config আর password আলাদাভাবে inject করা। |

### আপনার ASP.NET app এর Deployment + Service

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: myhospital
spec:
  replicas: 3                  # ৩টা copy চলবে
  selector:
    matchLabels: { app: myhospital }
  template:
    metadata:
      labels: { app: myhospital }
    spec:
      containers:
        - name: myhospital
          image: ghcr.io/bappy/myhospital:1.0
          ports:
            - containerPort: 8080
          resources:
            requests: { cpu: "100m", memory: "128Mi" }
            limits:   { cpu: "500m", memory: "256Mi" }
          readinessProbe:           # app ready হলে তবেই traffic দাও
            httpGet: { path: /health, port: 8080 }
---
apiVersion: v1
kind: Service
metadata:
  name: myhospital
spec:
  selector: { app: myhospital }
  ports:
    - port: 80
      targetPort: 8080
```

> 💡 ASP.NET এ `/health` endpoint বানাতে: `app.MapHealthChecks("/health");`
> Kubernetes এটা দিয়ে চেক করে app ঠিকঠাক চলছে কিনা।

### প্রতিদিনের kubectl

```bash
kubectl get pods                      # কোন pod চলছে
kubectl describe pod <name>           # বিস্তারিত (error সহ)
kubectl logs -f <pod>                 # log দেখো
kubectl exec -it <pod> -- sh          # ভেতরে ঢোকো
kubectl apply -f deploy.yaml          # বানাও/আপডেট করো
kubectl rollout status deploy/myhospital   # update দেখো
kubectl rollout undo deploy/myhospital     # পেছনে ফিরে যাও
kubectl scale deploy/myhospital --replicas=5  # ৫টা copy করো
```

### আরো এগিয়ে

- **Helm** — Kubernetes এর package manager (NuGet এর মতো, কিন্তু infra এর জন্য)।
- **Auto-scaling** — CPU বাড়লে নিজে নিজে replica বাড়ায়।
- **Self-healing** — pod crash করলে K8s নিজে নতুন বানায়।

> 🎯 **Practice:** `minikube` বা `kind` install করে নিজের PC তেই একটা mini
> Kubernetes চালান। উপরের manifest deploy করুন, ৫ replica তে scale করুন, তারপর
> image tag বদলে একটা rolling update দিন।

---

## ১১. Infrastructure as Code — server কে code দিয়ে বানানো

আগে server বানাতে cloud এর website এ গিয়ে button চাপতে হত (ভুল হত, মনে থাকত না কী
করেছিলেন)। এখন আমরা **server কেও code দিয়ে define করি** — Git এ থাকে, review হয়,
এক command এ পুরো infrastructure বানানো/মুছে ফেলা যায়।

সবচেয়ে জনপ্রিয় tool: **Terraform**।

```hcl
# main.tf — একটা cloud VM বানানোর code
provider "azurerm" {
  features {}
}

resource "azurerm_linux_virtual_machine" "web" {
  name                = "hms-web-server"
  resource_group_name = "hms-rg"
  location            = "Southeast Asia"
  size                = "Standard_B1s"
  # ... আরো config
}
```

```bash
terraform init       # প্রস্তুতি
terraform plan       # কী কী বদলাবে আগে দেখাও (কিছু করার আগে)
terraform apply      # বাস্তবে বানাও
terraform destroy    # সব মুছে ফেলো
```

### মূলনীতি

- **Declarative** — আপনি বলেন "আমার ৩টা server চাই", কীভাবে হবে Terraform বুঝে নেয়।
- **Plan আগে দেখুন** — `apply` করার আগে সব সময় `plan` দেখে নিন।
- পুরো infra Git এ রাখুন, Pull Request দিয়ে পরিবর্তন করুন।

> 🎯 **Practice:** Terraform দিয়ে একটা ছোট cloud VM বানান, তারপর `destroy` করে
> মুছে ফেলুন। `terraform plan` এর output পড়ুন — কী বানাতে যাচ্ছে বোঝার চেষ্টা করুন।

---

## ১২. Cloud — কারো server ভাড়া নেওয়া

নিজে server কিনে, ঘরে রেখে, electricity-cooling সামলানোর বদলে — আমরা **cloud**
থেকে server ভাড়া নিই। দরকার মতো নিই, কাজ শেষে বন্ধ করে দিই, যতটুকু ব্যবহার ততটুকু বিল।

৩টা বড় cloud: **AWS**, **Azure** (Microsoft — .NET এর জন্য সবচেয়ে স্বাভাবিক
পছন্দ), **Google Cloud**।

### .NET developer হিসেবে Azure এর কোনটা লাগবে

| দরকার | Azure service | কী জিনিস |
|-------|---------------|----------|
| App চালানো | **App Service** | ASP.NET app সরাসরি deploy (সহজতম) |
| Container | **Azure Container Apps / AKS** | Docker/Kubernetes |
| Database | **Azure SQL** | managed SQL Server |
| File রাখা | **Blob Storage** | ছবি, document |
| Secret | **Key Vault** | password নিরাপদে রাখা |
| User/permission | **Entra ID (Azure AD)** | কে কী করতে পারবে |

### মূলনীতি

- **যতটুকু ব্যবহার ততটুকু বিল** — অপ্রয়োজনে কিছু চালু রাখবেন না।
- **Region** — user এর কাছাকাছি region নিন (latency কম)।
- **Least privilege** — যাকে যতটুকু দরকার ততটুকুই permission দিন।
- **সব কিছু tag করুন** — কোন resource কার, খরচ কত — track করার জন্য।

> 🎯 **Practice:** Azure free account খুলুন। **App Service** এ আপনার একটা ASP.NET
> app deploy করুন (Visual Studio থেকে right-click → Publish দিয়েও করা যায়)।

---

## ১৩. Monitoring — app বেঁচে আছে কিনা কীভাবে জানব

"App down কিন্তু আপনি জানেন না, client ফোন দিয়ে জানায়" — এই লজ্জা থেকে বাঁচতে
**monitoring** দরকার। ৩টা স্তম্ভ:

| স্তম্ভ | কী প্রশ্নের উত্তর দেয় | tool |
|--------|----------------------|------|
| **Logs** | কী ঘটেছিল? | Serilog, ELK, Loki |
| **Metrics** | কতটা / কত দ্রুত? | Prometheus + Grafana |
| **Traces** | request কোথায় সময় নষ্ট করল? | OpenTelemetry, Jaeger |

### ASP.NET এ ভালো logging (Serilog)

```csharp
// Program.cs
builder.Host.UseSerilog((ctx, lc) => lc
    .WriteTo.Console()
    .WriteTo.File("logs/app-.log", rollingInterval: RollingInterval.Day));
```

### যে ৪টা জিনিস সব সময় নজরে রাখবেন ("Four Golden Signals")

1. **Latency** — request কত সময় নিচ্ছে।
2. **Traffic** — কত request আসছে।
3. **Errors** — কত request fail হচ্ছে (500 error)।
4. **Saturation** — CPU/RAM/disk কতটা ভরে গেছে।

### Alert এর নিয়ম

- **symptom** এর উপর alert দিন (user আক্রান্ত), শুধু cause এর উপর না।
- প্রতিটা alert যেন **কাজের** হয় — অপ্রয়োজনীয় alert এলে মানুষ পরে আসল alert ও
  উপেক্ষা করে।

> 🎯 **Practice:** Docker Compose দিয়ে Prometheus + Grafana চালান। আপনার ASP.NET
> app এর metric scrape করুন, Grafana তে request rate আর error rate এর dashboard
> বানান, একটা alert rule যোগ করুন।

---

## ১৪. Security — হ্যাক হওয়ার আগে রক্ষা

Security শুধু একজনের কাজ না — **সবার কাজ**, এবং pipeline এর শুরুতেই ("shift left")।

### ব্যবহারিক checklist

- **Secret কখনো code এ না** — Azure Key Vault / environment variable এ রাখুন।
  নিয়মিত পরিবর্তন (rotate) করুন।
- **Least privilege** — minimal permission, container এ non-root user।
- **Image scan** — CI তে `trivy` দিয়ে CVE (পরিচিত vulnerability) খুঁজুন।
- **Dependency scan** — `dotnet list package --vulnerable` দিয়ে দুর্বল package খুঁজুন।
- **TLS everywhere** — সব traffic HTTPS এ encrypt করুন।
- **Audit log** — কে কখন কী করল record রাখুন।

```bash
trivy image myhospital:1.0          # image এ vulnerability খোঁজো
dotnet list package --vulnerable    # দুর্বল NuGet package খোঁজো
```

### Container এ non-root user

```dockerfile
FROM mcr.microsoft.com/dotnet/aspnet:8.0
RUN adduser --disabled-password appuser
USER appuser              # root দিয়ে চালাবে না
```

> 🎯 **Practice:** আপনার CI pipeline এ একটা `trivy` scan step যোগ করুন, আর
> HIGH/CRITICAL vulnerability পেলে build fail করান।

---

## ১৫. SRE — কত uptime, কত reliability

**SRE (Site Reliability Engineering)** হল Google এর তৈরি একটা পদ্ধতি — reliability
কে engineering দিয়ে মাপা ও নিশ্চিত করা।

### মূল শব্দ

| শব্দ | মানে |
|------|------|
| **SLI** | যা মাপছেন (যেমন: কত % request ৩০০ms এর কম সময়ে শেষ হল)। |
| **SLO** | আপনার লক্ষ্য (যেমন: ৯৯.৯% request দ্রুত হবে)। |
| **SLA** | client কে দেওয়া লিখিত প্রতিশ্রুতি (ভাঙলে penalty)। |
| **Error budget** | `১০০% − SLO`। কতটুকু সমস্যা আপনি "খরচ" করতে পারেন। |
| **Toil** | বিরক্তিকর হাতে করা কাজ — SRE এগুলো automate করে ফেলে। |

### Error budget এর ধারণা (খুব শক্তিশালী)

ধরুন SLO ৯৯.৯% uptime। তাহলে আপনার **০.১% error budget** = মাসে প্রায় ৪৩ মিনিট
ডাউন থাকার "অনুমতি"।

- budget বাকি আছে → নতুন feature দ্রুত ছাড়ুন।
- budget শেষ → নতুন feature বন্ধ, reliability ঠিক করায় মন দিন।

এভাবে "dev নতুন feature চায় বনাম ops stability চায়" — এই দ্বন্দ্বটা একটা
**সংখ্যা দিয়ে** সমাধান হয়।

> 🎯 **Practice:** আপনার একটা service এর জন্য ১টা SLI আর SLO ঠিক করুন (যেমন:
> "৯৯% API request ৫০০ms এর কম সময়ে শেষ হবে")। মাসের error budget হিসাব করুন।

---

## ১৬. Incident — যখন রাত ৩টায় সব বন্ধ হয়ে যায়

কিছু একদিন না একদিন ভাঙবেই। তখন আতঙ্কিত না হয়ে একটা **শান্ত process** অনুসরণ করাই
আসল দক্ষতা।

### ধাপগুলো

```
Detect (টের পাওয়া) → Triage (কতটা খারাপ?) → Mitigate (রক্তপাত থামাও)
   → Resolve (আসল সমস্যা ঠিক করো) → Postmortem (লিখে রাখো, শেখো)
```

### আগুন নেভানোর দ্রুত পদক্ষেপ

```bash
kubectl rollout undo deploy/myhospital   # খারাপ deploy ফিরিয়ে নাও
kubectl scale deploy/myhospital --replicas=10  # হঠাৎ load সামলাও
systemctl restart myapp                  # আটকে যাওয়া service restart
```

> 💡 প্রথমে **আসল সমস্যা খোঁজার চেষ্টা না করে, আগে app টা চালু করুন** (rollback/
> restart)। আসল cause পরে খুঁজবেন, যখন আগুন নিভে গেছে।

### Blameless postmortem (দোষারোপহীন রিপোর্ট)

প্রতিটা বড় incident এর পর লিখুন:

- **Summary** — কী হয়েছিল, এক প্যারাগ্রাফে।
- **Impact** — কে/কী কতক্ষণ আক্রান্ত ছিল।
- **Timeline** — সময়সহ কী কী ঘটল।
- **Root cause** — আসল কারণ কী ছিল।
- **Action items** — কী কী ঠিক করব, কে করবে, কবে।

> ⚠️ **নিয়ম:** মানুষকে দোষ দেবেন না — **system আর process** কে দোষ দিন। মানুষ যা
> জানত তা দিয়েই সৎভাবে কাজ করেছে। দোষারোপ করলে পরের বার কেউ ভুল স্বীকার করবে না।

> 🎯 **Practice:** আপনার দেখা/কল্পিত একটা outage নিয়ে উপরের template এ এক পাতার
> blameless postmortem লিখুন।

---

## ১৭. পুরো জিনিস একসাথে — একটা ASP.NET project end-to-end

এবার সব শেখা জিনিস একসাথে জুড়ে একটা ছোট ASP.NET service বানিয়ে production এর
মতো করে চালান। এটা করতে পারলে আপনি সত্যিই **DevOps pro এর পথে**।

### যে pipeline বানাবেন

```
┌─────────┐   ┌───────────┐   ┌────────────┐   ┌──────────────┐   ┌────────────┐
│  Git    │──▶│ CI: test  │──▶│ Docker     │──▶│ Kubernetes/  │──▶│ Monitor &  │
│ push    │   │ + lint    │   │ build+scan │   │ Azure deploy │   │ alert      │
└─────────┘   └───────────┘   └────────────┘   └──────────────┘   └────────────┘
```

### ধাপে ধাপে

1. **Code** — একটা ছোট ASP.NET Core Web API বানান, একটা `/health` endpoint দিন।
2. **Containerize** — multi-stage Dockerfile, non-root user, `.dockerignore`।
3. **CI** — GitHub Actions: `dotnet test` → Docker build → `trivy` scan → image push।
4. **Provision** — Terraform দিয়ে cloud server/cluster বানান।
5. **Deploy** — Kubernetes Deployment + Service + Ingress, readiness probe সহ।
6. **Observe** — Serilog log + Prometheus metric + Grafana dashboard + ১টা alert।
7. **Operate** — একটা rolling update দিন, তারপর rollback করুন; একটা কাল্পনিক
   failure এর postmortem লিখুন।

### সফলতার মাপকাঠি

- `git push` করলেই — test + scan হয়ে — automatic deploy হয়ে যায়।
- একটা pod মেরে ফেললে — Kubernetes নিজে নতুন বানায় (self-healing)।
- dashboard এ request rate, latency, error দেখা যায়।
- ১ মিনিটের মধ্যে আগের version এ rollback করা যায়।

---

## ১৮. শেখার roadmap — কোন order এ শিখবেন

একটার উপর আরেকটা দাঁড়ানো — তাই এই order এ শিখুন:

```
১. Linux + Shell          ← ভিত্তি
২. Networking + Git        ← debug + collaboration
৩. Docker + Compose        ← packaging (developer এর জন্য সবচেয়ে জরুরি)
৪. CI/CD                   ← automation
৫. Kubernetes              ← orchestration
৬. Terraform + Cloud (Azure) ← infrastructure
৭. Monitoring              ← চালু রাখা
৮. Security + SRE          ← পরিপক্বতা
```

### একজন ভালো DevOps engineer এর অভ্যাস

- **সব automate করুন** — প্রতিটা হাতে করা কাজ ভবিষ্যতের একটা incident।
- **লিখে রাখুন** — রাত ৩টায় runbook আপনাকে বাঁচাবে।
- **আগে log পড়ুন** — বেশিরভাগ উত্তর log এই থাকে।
- **সব Git এ রাখুন** — code, config, infra, pipeline।
- **ইচ্ছে করে ভাঙুন** (chaos engineering) — যাতে আসল বিপদে system টিকে থাকে।
- **কৌতূহলী থাকুন** — tool বদলায়, কিন্তু মূলনীতি একই থাকে।

### আরো গভীরে যেতে

- **Certification:** Azure (AZ-104, AZ-204), CKA (Kubernetes), Terraform Associate।
- **বই:** *The Phoenix Project*, *The DevOps Handbook*, Google এর *Site Reliability Engineering*।
- **Practice:** নিজে project বানান, open source এ contribute করুন, homelab বানান।

---

> 🌟 **শেষ কথা:** DevOps কোনো tool না যেটা install করে ফেললেন — এটা **কাজ করার
> একটা ধরন**। Tool কয়েক বছর পর পর বদলায়; কিন্তু মূলনীতি (automation, দ্রুত
> feedback, যৌথ দায়িত্ব, measurement) একই থাকে। **মূলনীতি আয়ত্ত করুন।**
>
> আপনি ASP.NET দিয়ে শুরু করেছিলেন — এই গাইড শেষ করার পর আপনি জানেন আপনার app
> কীভাবে তৈরি হয়, package হয়, deploy হয়, চলে, আর monitor হয়। এটাই একজন
> **পূর্ণাঙ্গ DevOps developer** এর জ্ঞান।

*শুভকামনা — এবার গিয়ে কিছু একটা deploy করে ফেলুন! 🚀*
