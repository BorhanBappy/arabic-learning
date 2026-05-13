# Bash Scripting (Bangla)

> Automate repetitive task. CI/CD step বা cron job এ।

## Hello world

`hello.sh`:
```bash
#!/usr/bin/env bash
set -euo pipefail            # safety: error হলে exit, undefined var error, pipe error catch

name="${1:-World}"           # arg 1, default "World"
echo "Hello, $name"
```

```bash
chmod +x hello.sh
./hello.sh Bappy
```

## Variables

```bash
greeting="Hello"
echo "$greeting World"           # quote rakho — spaces
echo "${greeting}World"          # boundary
count=5
echo $((count + 1))              # arithmetic
```

## If

```bash
if [[ -f file.txt ]]; then
    echo "exists"
elif [[ -d dir ]]; then
    echo "dir"
else
    echo "neither"
fi
```

Common tests:
- `-f` file
- `-d` directory
- `-z` empty string
- `-n` non-empty
- `==`, `!=`, `-eq`, `-lt`

## Loops

```bash
for f in *.log; do
    gzip "$f"
done

while read -r line; do
    echo "$line"
done < input.txt

for i in {1..10}; do echo $i; done
```

## Functions

```bash
backup_db() {
    local name="$1"
    local out="backup-$(date +%F).sql"
    pg_dump "$name" > "$out"
    echo "$out"
}

file=$(backup_db "hms")
```

## Error handling

```bash
set -euo pipefail
# -e : command fail → exit
# -u : undefined var → error
# -o pipefail : pipe এর কোনোটা fail হলে fail

trap 'echo "Error at line $LINENO"' ERR
```

## Exit codes

```bash
command
if [[ $? -eq 0 ]]; then echo "ok"; fi
```

Or directly:
```bash
if command; then echo "ok"; fi
```

## Common one-liners

```bash
# Delete files older than 7 days
find /var/log -mtime +7 -delete

# Disk usage by folder, sorted
du -sh /* | sort -h

# Top 10 IP in nginx log
awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -10

# Replace text in all .conf files
sed -i 's/old/new/g' *.conf

# Watch a command
watch -n 2 'docker ps'
```

## Argument parsing

```bash
while [[ $# -gt 0 ]]; do
    case "$1" in
        --env) env="$2"; shift 2;;
        --dry-run) dry=1; shift;;
        *) echo "Unknown: $1"; exit 1;;
    esac
done
```

## When to use Python instead

Bash 100 line হলে → Python এ port করো। JSON parse, complex logic — Python ভালো।

## Common mistake

- Quote না করা — `rm $file` (space থাকলে disaster)
- `set -e` skip — silent failure
- `cd $x && rm` — cd fail হলে wrong directory এ rm
- Hard-coded path — `$HOME` use করো
- Pipe + cd doesn't change parent shell — function wrap
- Bash for everything — Python অনেক সময় ভালো

## পরবর্তী

- [DEVOPS-12-INCIDENT-BANGLA.md](DEVOPS-12-INCIDENT-BANGLA.md)
