#!/usr/bin/env bash
# ============================================================
# ssl/generate-self-signed.sh
# ============================================================
# Generates a self-signed TLS certificate for DRDO intranet
# use (no CA validation required on internal networks).
#
# Usage:
#   chmod +x ssl/generate-self-signed.sh
#   ./ssl/generate-self-signed.sh
#
# Optional — supply your server IP or hostname as argument:
#   ./ssl/generate-self-signed.sh 192.168.1.50
#   ./ssl/generate-self-signed.sh ins.drdo.local
#
# Output files (referenced by nginx/nginx.conf):
#   ssl/certs/fullchain.pem   ← certificate  (give this to browsers)
#   ssl/certs/privkey.pem     ← private key   (keep secret)
#
# To trust on client browsers:
#   Windows : Import fullchain.pem into "Trusted Root CAs" (certmgr.msc)
#   Linux   : cp fullchain.pem /usr/local/share/ca-certificates/ins.crt && update-ca-certificates
#   Chrome  : chrome://settings/certificates → Authorities → Import
# ============================================================

set -euo pipefail

CERTS_DIR="$(dirname "$0")/certs"
CERT="$CERTS_DIR/fullchain.pem"
KEY="$CERTS_DIR/privkey.pem"
DAYS=3650          # 10 years — rotate before expiry
SERVER_IP="${1:-127.0.0.1}"

mkdir -p "$CERTS_DIR"

echo "==> Generating self-signed certificate for: $SERVER_IP"
echo "    Valid for: $DAYS days"
echo "    Output:    $CERT"
echo "               $KEY"
echo ""

openssl req \
  -x509 \
  -nodes \
  -newkey rsa:4096 \
  -keyout "$KEY" \
  -out    "$CERT" \
  -days   "$DAYS" \
  -subj   "/C=IN/ST=Telangana/L=Hyderabad/O=DRDO-RCI/OU=INS-Calibration/CN=$SERVER_IP" \
  -addext "subjectAltName=IP:$SERVER_IP,IP:127.0.0.1,DNS:localhost"

chmod 600 "$KEY"
chmod 644 "$CERT"

echo ""
echo "✅  Certificate generated successfully."
echo ""
echo "    Fingerprint (share with users to verify):"
openssl x509 -noout -fingerprint -sha256 -in "$CERT"
echo ""
echo "    Expiry:"
openssl x509 -noout -enddate -in "$CERT"
echo ""
echo "Next steps:"
echo "  1. Run:  docker-compose -f docker-compose.yml -f docker-compose.ssl.yml up --build -d"
echo "  2. Open: https://$SERVER_IP"
echo "  3. Import fullchain.pem into client browsers to avoid the security warning."
