#!/bin/bash

# TracerPro - Simple Deployment Script
set -e

echo "=========================================="
echo "  TracerPro Deployment"
echo "=========================================="
echo ""

# Get all info upfront
read -p "SSH Host (IP/domain): " SSH_HOST
read -p "SSH Username: " SSH_USER
read -p "SSH Port [22]: " SSH_PORT
SSH_PORT=${SSH_PORT:-22}
read -p "Git Repository URL: " GIT_REPO
read -p "Your Domain (or IP): " DOMAIN
read -p "Email for SSL (or Enter to skip): " SSL_EMAIL

echo ""
echo "Starting deployment..."
echo ""

# Run on remote server
ssh -p $SSH_PORT $SSH_USER@$SSH_HOST bash << EOF
set -e

# Update & Install
apt-get update -qq
apt-get upgrade -y -qq
apt-get install -y git curl nginx ufw

# Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt-get install -y nodejs
npm install -g pm2

# Firewall
ufw allow 22/tcp && ufw allow 80/tcp && ufw allow 443/tcp && ufw allow 5000/tcp && ufw allow 5023/tcp
ufw --force enable

# Clone project
mkdir -p /var/www
cd /var/www
if [ -d tracerpro ]; then
    cd tracerpro && git pull
else
    git clone $GIT_REPO tracerpro
    cd tracerpro
fi

# Backend
cd backend
npm install --production
JWT_SECRET=\$(openssl rand -hex 32)
cat > .env << EOL
PORT=5000
JWT_SECRET=\$JWT_SECRET
NODE_ENV=production
FRONTEND_URL=http://$DOMAIN
EOL

# Frontend
cd ../frontend
npm install
if [ -z "$SSL_EMAIL" ]; then
    API_URL="http://$DOMAIN/api"
    SOCKET_URL="http://$DOMAIN"
else
    API_URL="https://$DOMAIN/api"
    SOCKET_URL="https://$DOMAIN"
fi
cat > .env << EOL
VITE_API_URL=\$API_URL
VITE_SOCKET_URL=\$SOCKET_URL
EOL
npm run build

# PM2
cd ../backend
pm2 delete tracerpro-backend 2>/dev/null || true
pm2 start server.js --name tracerpro-backend
pm2 save
pm2 startup

# Nginx
cat > /etc/nginx/sites-available/tracerpro << EOL
server {
    listen 80;
    server_name $DOMAIN;
    root /var/www/tracerpro/frontend/dist;
    index index.html;
    
    location / {
        try_files \$uri \$uri/ /index.html;
    }
    
    location /api {
        proxy_pass http://localhost:5000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
    }
    
    location /socket.io/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
EOL

ln -sf /etc/nginx/sites-available/tracerpro /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

# SSL
if [ ! -z "$SSL_EMAIL" ] && [[ ! $DOMAIN =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    apt-get install -y certbot python3-certbot-nginx
    certbot --nginx -d $DOMAIN --non-interactive --agree-tos --email $SSL_EMAIL --redirect
fi

echo ""
echo "=========================================="
echo "Deployment Complete!"
echo "=========================================="
echo "Access: http://$DOMAIN"
echo ""

EOF

echo "Done!"
