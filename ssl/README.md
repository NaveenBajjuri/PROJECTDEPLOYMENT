# SSL / TLS Setup Guide

This folder holds SSL certificates and generation tooling for the INS Calibration System.

---

## Directory layout

```
ssl/
├── generate-self-signed.sh   ← run this to create a cert for intranet use
├── README.md                 ← you are here
└── certs/                    ← created by the script; NOT committed to git
    ├── fullchain.pem          ← certificate (share with client browsers)
    └── privkey.pem            ← private key  (keep secret — never commit)
```

> **Important:** `ssl/certs/` is listed in `.gitignore`. Never commit private keys.

---

## Option A — Self-signed certificate (DRDO intranet, recommended)

Best for closed intranet deployments where you control all client machines.

```bash
# Replace with your server's actual IP or hostname
chmod +x ssl/generate-self-signed.sh
./ssl/generate-self-signed.sh 192.168.1.50
```

Then start with SSL:

```bash
docker-compose -f docker-compose.yml -f docker-compose.ssl.yml up --build -d
```

**Trusting the cert on client browsers:**

| Platform | Steps |
|----------|-------|
| Windows  | Run `certmgr.msc` → Trusted Root Certification Authorities → Import `fullchain.pem` |
| Chrome (Linux) | `chrome://settings/certificates` → Authorities → Import `fullchain.pem` |
| Firefox  | Settings → Privacy & Security → View Certificates → Authorities → Import |
| Android  | Settings → Security → Install from storage → select `fullchain.pem` |

---

## Option B — Let's Encrypt (internet-facing server)

Only applicable if the server has a public domain name and port 80/443 exposed.

```bash
# Install certbot
sudo apt install certbot

# Obtain certificate (stop nginx first if already running on 80)
sudo certbot certonly --standalone -d your.domain.com

# Copy to ssl/certs/
sudo cp /etc/letsencrypt/live/your.domain.com/fullchain.pem ssl/certs/fullchain.pem
sudo cp /etc/letsencrypt/live/your.domain.com/privkey.pem   ssl/certs/privkey.pem
sudo chmod 644 ssl/certs/fullchain.pem
sudo chmod 600 ssl/certs/privkey.pem
```

For auto-renewal, add a cron job or use the certbot systemd timer.  
Update `docker-compose.ssl.yml` to also mount `/var/www/certbot` for ACME challenges.

---

## Option C — Bring your own CA certificate

If your organisation has an internal CA:

1. Request a certificate for the server IP / hostname from your CA admin.
2. Place the issued cert at `ssl/certs/fullchain.pem` (include the full chain if provided).
3. Place the private key at `ssl/certs/privkey.pem`.
4. Run with the SSL compose override as shown in Option A.

---

## Starting the stack

| Mode | Command |
|------|---------|
| HTTP only (dev) | `docker-compose up --build -d` |
| HTTPS (production) | `docker-compose -f docker-compose.yml -f docker-compose.ssl.yml up --build -d` |

---

## Renewing / replacing a certificate

```bash
# 1. Generate or copy new cert files into ssl/certs/
# 2. Reload nginx (no downtime):
docker exec ins-frontend nginx -s reload
```
