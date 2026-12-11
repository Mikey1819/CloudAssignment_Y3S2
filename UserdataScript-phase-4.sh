#!/bin/bash -xe
# Phase 4 user data (Module B): same steps as UserdataScript-phase-3.sh, but it
# downloads the REDESIGNED app from our GitHub repo instead of the original code.zip,
# and runs it as a systemd service so it restarts automatically if it ever stops.
#
# >>> Replace YOUR-GITHUB-USER and YOUR-REPO below before using it. <<<
REPO_ZIP="https://github.com/Mikey1819/CloudAssignment_Y3S2/archive/refs/heads/main.zip"

apt update -y
apt install nodejs unzip wget npm mysql-client -y

cd /home/ubuntu
wget -O app.zip "$REPO_ZIP"
unzip -o -q app.zip
rm -rf /home/ubuntu/resources
mv ./*-main/resources /home/ubuntu/resources
cd /home/ubuntu/resources/codebase_partner
npm install
npm install aws-sdk

cat > /etc/systemd/system/studentapp.service <<'UNIT'
[Unit]
Description=Student Records web app
After=network-online.target
Wants=network-online.target

[Service]
WorkingDirectory=/home/ubuntu/resources/codebase_partner
Environment=APP_PORT=80
ExecStart=/usr/bin/node index.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable --now studentapp
