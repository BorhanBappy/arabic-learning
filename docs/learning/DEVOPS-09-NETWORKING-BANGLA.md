# Networking Basics (Bangla)

> "Why is it slow / why doesn't it connect" — answer অধিকাংশ networking এ।

## OSI আর TCP/IP layers (সহজ ভাষায়)

```
Application  (HTTP, DNS, SSH)
Transport    (TCP, UDP)
Network      (IP, routing)
Link         (Ethernet, WiFi)
```

DevOps মূলত transport আর application এ কাজ করো।

## IP basics

- IPv4: 192.168.1.10 (4 byte)
- IPv6: 2001:db8::1
- Private ranges: 10.x, 172.16-31.x, 192.168.x
- Public IP: internet routable

## Subnet / CIDR

`10.0.0.0/24` = 256 addresses (10.0.0.0 - 10.0.0.255)
`10.0.0.0/16` = 65k addresses

cloud VNet design এ এটা daily কাজ।

## Ports

| Port | service |
|---|---|
| 22 | SSH |
| 80 | HTTP |
| 443 | HTTPS |
| 1433 | SQL Server |
| 3306 | MySQL |
| 5432 | PostgreSQL |
| 6379 | Redis |
| 27017 | MongoDB |

## DNS

Domain → IP:
```
hms.example.com → 1.2.3.4
```

Record types:
- A — domain → IPv4
- AAAA — IPv6
- CNAME — alias
- MX — email server
- TXT — verification, SPF

Tools:
```bash
dig hms.example.com
nslookup hms.example.com
```

## HTTP basics

```
GET /patients HTTP/1.1
Host: hms.example.com
Authorization: Bearer eyJ...
```

Status codes:
- 2xx ok, 3xx redirect, 4xx client error, 5xx server error
- 200 OK, 201 Created, 204 No content
- 301 moved, 302 found, 304 not modified
- 400 bad request, 401 unauthorized, 403 forbidden, 404 not found
- 500 server error, 502 bad gateway, 503 unavailable, 504 timeout

## TLS / HTTPS

- Certificate — domain ownership prove
- Free: Let's Encrypt
- Cloud: managed cert
- Always redirect http → https

## Load balancer

```
Client → LB → [server1, server2, server3]
```

Layer 4 (TCP) vs Layer 7 (HTTP, smarter routing)।

## Firewall

| | direction |
|---|---|
| Inbound | বাইরে থেকে ভিতরে |
| Outbound | ভিতরে থেকে বাইরে |

Default deny + explicit allow।

## Troubleshooting checklist

```bash
ping host                     # reachable?
nslookup host                 # DNS works?
telnet host 443               # port open?
curl -v https://host          # full HTTP details
traceroute host               # network path
ss -tlnp                      # local listening ports
```

## Common mistake

- Port firewall এ block তবে app চলছে think করা
- DNS cache — change reflect হয় না কয়েক ঘণ্টা
- IPv4 কম পরে — large CIDR plan আগে
- HTTPS cert expire — auto-renew set করো
- "Allow All" SG rule — security hole

## পরবর্তী

- [DEVOPS-10-SECURITY-BANGLA.md](DEVOPS-10-SECURITY-BANGLA.md)
