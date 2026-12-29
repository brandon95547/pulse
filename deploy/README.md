# The online Pulse

Runs at https://www.skylanex.com/pulse/ as one Node process on 127.0.0.1:4710 (Node 22.9 or newer).

- **Release:** push, then on the server
  `cd /var/www/pulse && git pull --ff-only && npm ci && npm run build:hosted && systemctl restart pulse`.
- **First install:** clone to `/var/www/pulse`, `npm ci && npm run build:hosted`, copy `pulse.service` to
  `/etc/systemd/system/`, `systemctl enable --now pulse`, then add `skylanex-nginx.conf` inside the
  www.skylanex.com server block, `nginx -t && systemctl reload nginx`.
- **Accounts and the plan** live in Phansora (`SQUARE_PLAN_PULSE` in its `.env`); nothing is stored here.
