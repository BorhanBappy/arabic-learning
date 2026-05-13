# Linux for DevOps (Bangla)

> Server অধিকাংশ Linux এ চলে। DevOps engineer এর জন্য Linux fluency mandatory।

## File system

```
/         root
/etc      config files
/var/log  logs
/home     user homes
/opt      installed apps
/tmp      temporary
```

## Daily commands

```bash
pwd                     # কোথায় আছি
ls -la                  # সব file (hidden সহ)
cd /var/log             # যাও
cat file.txt            # দেখাও
less file.txt           # পড়ো (q দিয়ে exit)
head -20 file           # first 20 lines
tail -f app.log         # log live follow
grep "error" app.log    # search
find / -name "*.conf"   # খোঁজো
```

## File permissions

```
-rwxr-xr-- bappy users  file.sh
 |||||||||
 owner group other
```

- r=4, w=2, x=1
- chmod 755 file → owner=rwx, group=rx, other=rx
- chown bappy:users file → owner change

## Process

```bash
ps aux                  # সব process
ps aux | grep dotnet    # filter
top                     # live monitor (htop better)
kill 1234               # PID দিয়ে kill
kill -9 1234            # force
```

## Service (systemd)

```bash
systemctl status nginx
systemctl start nginx
systemctl restart nginx
systemctl enable nginx       # boot এ auto-start
journalctl -u nginx -f       # nginx log live
```

## Disk

```bash
df -h                   # disk usage per partition
du -sh /var/log         # folder size
free -h                 # RAM usage
```

## Network

```bash
ip a                    # IP addresses
netstat -tlnp           # listening ports (or ss -tlnp)
curl https://api.x.com  # HTTP request
ping google.com
dig google.com          # DNS lookup
```

## Pipes & redirect

```bash
ps aux | grep nginx | wc -l         # count nginx processes
cat app.log | grep ERROR > errors.txt
command 2>&1 | tee output.txt       # stdout+stderr → file + screen
```

## Common DevOps tasks

```bash
# Tar archive
tar -czf backup.tar.gz /var/data
tar -xzf backup.tar.gz

# Copy to remote
scp file.txt user@server:/path/

# SSH
ssh user@server
ssh -i key.pem ubuntu@1.2.3.4

# Cron
crontab -e
# Run every 5 min:  */5 * * * * /script.sh
```

## Common mistake

- `rm -rf /` — disaster, never
- `sudo` সব command এ — যা লাগে তাতে only
- Log file না rotate — disk full
- Default `root` SSH — disable, key auth use

## পরবর্তী

- [DEVOPS-02-GIT-BANGLA.md](DEVOPS-02-GIT-BANGLA.md)
