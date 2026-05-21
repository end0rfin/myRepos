# 🚀 Полная инструкция: Привязка домена ovbaza.ru к VPS Beget.com

**Дата обновления**: 2026  
**Домен**: ovbaza.ru (регистратор: reg.ru)  
**Хостинг**: VPS на beget.com  
**Веб-сервер**: nginx с PHP-FPM и Let's Encrypt SSL

---

## 📋 Оглавление

1. [Настройка DNS в reg.ru](#1-настройка-dns-в-regru)
2. [Подготовка VPS на beget.com](#2-подготовка-vps-на-begetcom)
3. [Установка и настройка nginx](#3-установка-и-настройка-nginx)
4. [Установка SSL через Let's Encrypt](#4-установка-ssl-через-lets-encrypt)
5. [Базовая защита сервера](#5-базовая-защита-сервера)
6. [Тестирование и валидация](#6-тестирование-и-валидация)
7. [Troubleshooting Guide](#7-troubleshooting-guide)
8. [Rollback-сценарий](#8-rollback-сценарий)

---

## 1. Настройка DNS в reg.ru

### 🔹 Параметры для добавления в панели reg.ru

Зайдите в личный кабинет reg.ru → Домены → ovbaza.ru → Управление DNS-серверами

#### Необходимые A-записи:

| Тип | Subdomain | IP Address | TTL | Приоритет |
|-----|-----------|------------|-----|-----------|
| A | @ | `[ВАШ_IP_VPS_BEGET]` | 3600 | - |
| A | www | `[ВАШ_IP_VPS_BEGET]` | 3600 | - |

> ⚠️ **Важно**: Замените `[ВАШ_IP_VPS_BEGET]` на реальный IP-адрес вашего VPS в beget.com

#### Опционально (если есть IPv6):

| Тип | Subdomain | IPv6 Address | TTL |
|-----|-----------|--------------|-----|
| AAAA | @ | `[ВАШ_IPV6]` | 3600 |
| AAAA | www | `[ВАШ_IPV6]` | 3600 |

### 🔹 Скрипт проверки DNS-пропагации

```bash
#!/bin/bash
# save as: check_dns.sh
# usage: chmod +x check_dns.sh && ./check_dns.sh

set -e

DOMAIN="ovbaza.ru"
EXPECTED_IP="[ВАШ_IP_VPS_BEGET]"

echo "🔍 Проверка DNS-записей для $DOMAIN"
echo "======================================"

# Проверка корневой доменной зоны
echo -e "\n📌 A-запись для @$DOMAIN:"
DIG_ROOT=$(dig +short $DOMAIN A)
echo "   Получено: $DIG_ROOT"
if [ "$DIG_ROOT" == "$EXPECTED_IP" ]; then
    echo "   ✅ Верно"
else
    echo "   ⚠️  Ожидается: $EXPECTED_IP"
fi

# Проверка www поддомена
echo -e "\n📌 A-запись для www.$DOMAIN:"
DIG_WWW=$(dig +short www.$DOMAIN A)
echo "   Получено: $DIG_WWW"
if [ "$DIG_WWW" == "$EXPECTED_IP" ]; then
    echo "   ✅ Верно"
else
    echo "   ⚠️  Ожидается: $EXPECTED_IP"
fi

# Проверка через разные DNS-серверы
echo -e "\n📌 Проверка через публичные DNS:"
echo "   Google DNS (8.8.8.8):"
dig @8.8.8.8 +short $DOMAIN A

echo "   Cloudflare DNS (1.1.1.1):"
dig @1.1.1.1 +short $DOMAIN A

echo -e "\n⏳ DNS-пропагация может занять от 15 минут до 24 часов"
echo "   Текущий TTL: 3600 секунд (1 час)"
```

---

## 2. Подготовка VPS на beget.com

### 🔹 Особенности Beget.com VPS

> ℹ️ **Примечания для beget.com**:
> - Панель управления: https://[ваш_логин].beget.com/
> - Root-доступ предоставляется по умолчанию
> - Порты 80, 443, 22 открыты
> - Рекомендуется сделать snapshot перед изменениями
> - Бекапы настраиваются в панели Beget

### 🔹 Базовая настройка сервера (Ubuntu 22.04 / Debian 12)

```bash
#!/bin/bash
# save as: 01_server_setup.sh
# usage: sudo bash 01_server_setup.sh

set -e

echo "🚀 Начало настройки сервера..."

# Обновление пакетов
echo "[1/6] Обновление системы..."
apt update && apt upgrade -y

# Установка базовых утилит
echo "[2/6] Установка базовых утилит..."
apt install -y curl wget git unzip htop net-tools dnsutils ufw fail2ban

# Настройка часового пояса
echo "[3/6] Настройка времени..."
timedatectl set-timezone Europe/Moscow

# Отключение root-логина по паролю (опционально, рекомендуется)
echo "[4/6] Hardening SSH..."
sed -i 's/#PermitRootLogin prohibit-password/PermitRootLogin prohibit-password/' /etc/ssh/sshd_config
sed -i 's/PasswordAuthentication yes/PasswordAuthentication no/' /etc/ssh/sshd_config
systemctl restart sshd

# Создание пользователя для сайта
echo "[5/6] Создание пользователя www-data..."
useradd -m -s /bin/bash webuser 2>/dev/null || echo "Пользователь уже существует"

# Создание директории для сайта
echo "[6/6] Создание директории сайта..."
mkdir -p /var/www/ovbaza.ru/html
chown -R www-data:www-data /var/www/ovbaza.ru
chmod -R 755 /var/www/ovbaza.ru

# Создание тестовой страницы
cat > /var/www/ovbaza.ru/html/index.html << 'EOF'
<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ovbaza.ru - Сайт работает!</title>
    <style>
        body { font-family: Arial, sans-serif; text-align: center; padding: 50px; background: #f5f5f5; }
        .container { background: white; padding: 40px; border-radius: 10px; display: inline-block; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        h1 { color: #2ecc71; }
        .info { color: #7f8c8d; margin-top: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <h1>✅ ovbaza.ru работает!</h1>
        <p>Сервер успешно настроен и готов к работе.</p>
        <div class="info">
            <p>Server Time: <?php echo date('Y-m-d H:i:s'); ?></p>
            <p>IP: <span id="ip"></span></p>
        </div>
    </div>
    <script>
        fetch('https://api.ipify.org?format=json')
            .then(r => r.json())
            .then(d => document.getElementById('ip').textContent = d.ip);
    </script>
</body>
</html>
EOF

echo "✅ Базовая настройка завершена!"
echo "📁 Директория сайта: /var/www/ovbaza.ru/html"
echo "📄 Тестовая страница создана"
```

---

## 3. Установка и настройка nginx

### 🔹 Установка nginx и PHP-FPM

```bash
#!/bin/bash
# save as: 02_install_nginx.sh
# usage: sudo bash 02_install_nginx.sh

set -e

echo "🦁 Установка nginx и PHP-FPM..."

# Добавление репозитория nginx (для последней версии)
curl -fsSL https://nginx.org/keys/nginx_signing.key | gpg --dearmor -o /usr/share/keyrings/nginx-archive-keyring.gpg
echo "deb [signed-by=/usr/share/keyrings/nginx-archive-keyring.gpg] http://nginx.org/packages/ubuntu $(lsb_release -cs) nginx" | tee /etc/apt/sources.list.d/nginx.list

# Обновление и установка
apt update
apt install -y nginx php-fpm php-mysql php-curl php-gd php-mbstring php-xml php-zip php-intl

# Включение nginx при загрузке
systemctl enable nginx
systemctl start nginx

echo "✅ nginx и PHP-FPM установлены"
nginx -v
php -v
```

### 🔹 Конфигурация nginx для ovbaza.ru

```nginx
# File: /etc/nginx/sites-available/ovbaza.ru.conf
# Создать симлинк: ln -s /etc/nginx/sites-available/ovbaza.ru.conf /etc/nginx/sites-enabled/

# Rate limiting zone
limit_req_zone $binary_remote_addr zone=ovbaza_limit:10m rate=10r/s;

# HTTP сервер (редирект на HTTPS после установки SSL)
server {
    listen 80;
    listen [::]:80;
    server_name ovbaza.ru www.ovbaza.ru;
    
    # Для ACME challenge Let's Encrypt
    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }
    
    # Редирект всех запросов на HTTPS (раскомментировать после установки SSL)
    # return 301 https://$host$request_uri;
    
    # Временная раздача контента по HTTP (до установки SSL)
    root /var/www/ovbaza.ru/html;
    index index.html index.htm index.php;
    
    access_log /var/log/nginx/ovbaza.ru.access.log;
    error_log /var/log/nginx/ovbaza.ru.error.log warn;
    
    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }
    
    # PHP-FPM обработка
    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
        include fastcgi_params;
        
        # Timeouts
        fastcgi_connect_timeout 60s;
        fastcgi_send_timeout 60s;
        fastcgi_read_timeout 60s;
        fastcgi_buffer_size 128k;
        fastcgi_buffers 4 256k;
        fastcgi_busy_buffers_size 256k;
    }
    
    # Защита от сканирования
    location ~ /\. {
        deny all;
        access_log off;
        log_not_found off;
    }
    
    location ~* \.(env|git|sql|log|bak|swp|tmp)$ {
        deny all;
        access_log off;
        log_not_found off;
    }
    
    # Статика с кэшированием
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff2?|ttf|eot|otf|mp4|webm|ogg|mp3|wav|zip|pdf|docx?)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
        access_log off;
    }
}

# HTTPS сервер (активируется после установки SSL)
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name ovbaza.ru www.ovbaza.ru;
    
    # SSL сертификаты
    ssl_certificate /etc/letsencrypt/live/ovbaza.ru/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/ovbaza.ru/privkey.pem;
    
    # Modern SSL конфигурация (Mozilla Intermediate)
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305:DHE-RSA-AES128-GCM-SHA256:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 1d;
    ssl_session_tickets off;
    
    # OCSP Stapling
    ssl_stapling on;
    ssl_stapling_verify on;
    resolver 8.8.8.8 8.8.4.4 1.1.1.1 valid=300s;
    resolver_timeout 5s;
    
    # Security headers
    add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.google-analytics.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https://www.google-analytics.com;" always;
    add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;
    
    root /var/www/ovbaza.ru/html;
    index index.html index.htm index.php;
    
    access_log /var/log/nginx/ovbaza.ru.ssl.access.log;
    error_log /var/log/nginx/ovbaza.ru.ssl.error.log warn;
    
    # Rate limiting
    limit_req zone=ovbaza_limit burst=20 nodelay;
    
    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }
    
    # PHP-FPM обработка
    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
        include fastcgi_params;
        
        # Timeouts
        fastcgi_connect_timeout 60s;
        fastcgi_send_timeout 60s;
        fastcgi_read_timeout 60s;
        fastcgi_buffer_size 128k;
        fastcgi_buffers 4 256k;
        fastcgi_busy_buffers_size 256k;
        
        # Security
        fastcgi_hide_header X-Powered-By;
    }
    
    # Защита от сканирования
    location ~ /\. {
        deny all;
        access_log off;
        log_not_found off;
    }
    
    location ~* \.(env|git|sql|log|bak|swp|tmp)$ {
        deny all;
        access_log off;
        log_not_found off;
    }
    
    # Статика с кэшированием
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff2?|ttf|eot|otf|mp4|webm|ogg|mp3|wav|zip|pdf|docx?)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
        add_header X-Content-Type-Options "nosniff" always;
        access_log off;
    }
    
    # Deny access to sensitive files
    location ~ /(wp-config\.php|license\.txt|readme\.html)$ {
        deny all;
    }
}
```

### 🔹 Применение конфигурации

```bash
#!/bin/bash
# save as: 03_apply_nginx_config.sh
# usage: sudo bash 03_apply_nginx_config.sh

set -e

CONFIG_FILE="/etc/nginx/sites-available/ovbaza.ru.conf"
ENABLED_DIR="/etc/nginx/sites-enabled"

echo "📝 Применение конфигурации nginx..."

# Удаление дефолтного сайта
rm -f $ENABLED_DIR/default

# Создание симлинка
ln -sf $CONFIG_FILE $ENABLED_DIR/ovbaza.ru.conf

# Проверка конфигурации
echo "🔍 Проверка конфигурации..."
nginx -t

# Перезагрузка nginx
echo "🔄 Перезагрузка nginx..."
systemctl reload nginx

echo "✅ Конфигурация применена успешно!"
```

---

## 4. Установка SSL через Let's Encrypt

### 🔹 Установка Certbot

```bash
#!/bin/bash
# save as: 04_install_ssl.sh
# usage: sudo bash 04_install_ssl.sh [YOUR_EMAIL]

set -e

EMAIL="${1:-admin@ovbaza.ru}"
DOMAIN="ovbaza.ru"

echo "🔐 Установка SSL сертификата Let's Encrypt..."

# Установка snapd (если не установлен)
if ! command -v snap &> /dev/null; then
    echo "📦 Установка snapd..."
    apt update
    apt install -y snapd
    systemctl enable snapd
    systemctl start snapd
fi

# Установка Certbot через snap
echo "📦 Установка Certbot..."
snap install core
snap refresh core
snap install --classic certbot

# Создание симлинка
ln -sf /snap/bin/certbot /usr/bin/certbot 2>/dev/null || true

# Создание директории для ACME challenge
mkdir -p /var/www/certbot
chown -R www-data:www-data /var/www/certbot

# Конфигурация nginx для ACME challenge (если ещё не сделана)
if ! grep -q "location /.well-known/acme-challenge" /etc/nginx/sites-available/ovbaza.ru.conf; then
    echo "⚠️  Добавьте блок location /.well-known/acme-challenge в конфиг nginx"
fi

# Получение сертификата
echo "📜 Запрос сертификата для $DOMAIN..."
certbot certonly --webroot \
    --webroot-path=/var/www/certbot \
    --email $EMAIL \
    --agree-tos \
    --no-eff-email \
    --force-renewal \
    -d $DOMAIN \
    -d www.$DOMAIN

# Проверка успешности
if [ $? -eq 0 ]; then
    echo "✅ Сертификат успешно получен!"
    
    # Проверка автообновления
    echo "🧪 Проверка автообновления..."
    certbot renew --dry-run
    
    # Настройка автоматической перезагрузки nginx после обновления
    cat > /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh << 'EOF'
#!/bin/bash
systemctl reload nginx
EOF
    chmod +x /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh
    
    echo "📅 Следующая проверка обновления: $(systemctl list-timers | grep certbot | awk '{print $5}')"
else
    echo "❌ Ошибка получения сертификата!"
    exit 1
fi
```

### 🔹 Мониторинг истечения сертификата

```bash
#!/bin/bash
# save as: /etc/cron.daily/check_ssl_expiry.sh
# usage: chmod +x /etc/cron.daily/check_ssl_expiry.sh

set -e

DOMAIN="ovbaza.ru"
EMAIL="admin@ovbaza.ru"
EXPIRY_THRESHOLD=30  # дней до истечения

# Получение даты истечения
EXPIRY_DATE=$(echo | openssl s_client -connect $DOMAIN:443 -servername $DOMAIN 2>/dev/null | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2)

if [ -z "$EXPIRY_DATE" ]; then
    echo "⚠️  Не удалось получить дату истечения сертификата"
    exit 1
fi

EXPIRY_EPOCH=$(date -d "$EXPIRY_DATE" +%s)
CURRENT_EPOCH=$(date +%s)
DAYS_LEFT=$(( ($EXPIRY_EPOCH - $CURRENT_EPOCH) / 86400 ))

echo "📅 Сертификат для $DOMAIN истекает: $EXPIRY_DATE"
echo "⏳ Дней осталось: $DAYS_LEFT"

if [ $DAYS_LEFT -lt $EXPIRY_THRESHOLD ]; then
    echo "⚠️  ВНИМАНИЕ: Сертификат истекает менее чем через $EXPIRY_THRESHOLD дней!"
    # Отправка уведомления (email, telegram, etc.)
    # mail -s "SSL Certificate Expiry Warning" $EMAIL <<< "Сертификат для $DOMAIN истекает через $DAYS_LEFT дней"
    
    # Автоматическое обновление
    echo "🔄 Запуск принудительного обновления..."
    certbot renew --force-renewal
fi
```

---

## 5. Базовая защита сервера

### 🔹 Настройка UFW Firewall

```bash
#!/bin/bash
# save as: 05_setup_firewall.sh
# usage: sudo bash 05_setup_firewall.sh

set -e

echo "🛡️  Настройка брандмауэра UFW..."

# Сброс правил (осторожно!)
ufw --force reset

# Правила по умолчанию
ufw default deny incoming
ufw default allow outgoing

# Разрешённые порты
ufw allow 22/tcp comment 'SSH'
ufw allow 80/tcp comment 'HTTP'
ufw allow 443/tcp comment 'HTTPS'

# Ограничение SSH (защита от brute-force)
ufw limit 22/tcp comment 'SSH limited'

# Включение UFW
echo "⚠️  Включение UFW... Убедитесь, что SSH подключён!"
ufw --force enable

# Проверка статуса
ufw status verbose

echo "✅ Брандмауэр настроен"
```

### 🔹 Настройка Fail2Ban для nginx

```ini
# File: /etc/fail2ban/jail.d/nginx.conf

[DEFAULT]
bantime = 3600
findtime = 600
maxretry = 5
backend = auto

[nginx-http-auth]
enabled = true
port = http,https
filter = nginx-http-auth
logpath = /var/log/nginx/*error*.log
maxretry = 3
bantime = 7200

[nginx-limit-req]
enabled = true
port = http,https
filter = nginx-limit-req
logpath = /var/log/nginx/*error*.log
maxretry = 10
bantime = 3600

[nginx-botsearch]
enabled = true
port = http,https
filter = nginx-botsearch
logpath = /var/log/nginx/*access*.log
maxretry = 2
bantime = 86400

[nginx-badbots]
enabled = true
port = http,https
filter = nginx-badbots
logpath = /var/log/nginx/*access*.log
maxretry = 2
bantime = 86400

[nginx-noscript]
enabled = true
port = http,https
filter = nginx-noscript
logpath = /var/log/nginx/*access*.log
maxretry = 6
bantime = 3600

[nginx-overflow]
enabled = true
port = http,https
filter = nginx-overflow
logpath = /var/log/nginx/*error*.log
maxretry = 5
bantime = 3600
```

### 🔹 Применение Fail2Ban

```bash
#!/bin/bash
# save as: 06_setup_fail2ban.sh
# usage: sudo bash 06_setup_fail2ban.sh

set -e

echo "🚫 Настройка Fail2Ban..."

# Установка
apt install -y fail2ban

# Копирование конфига
cp /etc/fail2ban/jail.conf /etc/fail2ban/jail.local

# Перезапуск службы
systemctl enable fail2ban
systemctl restart fail2ban

# Проверка статуса
systemctl status fail2ban --no-pager

echo "✅ Fail2Ban настроен"
echo "📊 Просмотр заблокированных IP: fail2ban-client status"
```

---

## 6. Тестирование и валидация

### 🔹 Полный скрипт тестирования

```bash
#!/bin/bash
# save as: test_deployment.sh
# usage: chmod +x test_deployment.sh && ./test_deployment.sh

set -e

DOMAIN="ovbaza.ru"
IP="[ВАШ_IP_VPS_BEGET]"

echo "🧪 Тестирование развёртывания $DOMAIN"
echo "======================================="

# 1. Проверка DNS
echo -e "\n1️⃣  Проверка DNS-записей:"
DIG_RESULT=$(dig +short $DOMAIN A)
echo "   A-запись: $DIG_RESULT"
if [ "$DIG_RESULT" == "$IP" ]; then
    echo "   ✅ DNS настроен верно"
else
    echo "   ⚠️  Ожидается: $IP"
fi

# 2. Проверка nginx
echo -e "\n2️⃣  Проверка конфигурации nginx:"
if nginx -t 2>&1 | grep -q "successful"; then
    echo "   ✅ Конфигурация валидна"
else
    echo "   ❌ Ошибка конфигурации"
    nginx -t
    exit 1
fi

# 3. Проверка доступности HTTP
echo -e "\n3️⃣  Проверка HTTP-доступности:"
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://$DOMAIN)
echo "   HTTP статус: $HTTP_CODE"
if [ "$HTTP_CODE" == "200" ] || [ "$HTTP_CODE" == "301" ]; then
    echo "   ✅ HTTP работает"
else
    echo "   ⚠️  Нестандартный ответ"
fi

# 4. Проверка HTTPS и SSL
echo -e "\n4️⃣  Проверка HTTPS и SSL:"
if curl -kIs https://$DOMAIN | head -1 | grep -q "200\|301"; then
    echo "   ✅ HTTPS доступен"
    
    # Проверка сертификата
    echo "   📜 Информация о сертификате:"
    echo | openssl s_client -connect $DOMAIN:443 -servername $DOMAIN 2>/dev/null | openssl x509 -noout -dates
    
    # Проверка цепочки
    CERT_ISSUER=$(echo | openssl s_client -connect $DOMAIN:443 -servername $DOMAIN 2>/dev/null | openssl x509 -noout -issuer)
    echo "   Issuer: $CERT_ISSUER"
else
    echo "   ⚠️  HTTPS недоступен (возможно, ещё не настроен)"
fi

# 5. Проверка security headers
echo -e "\n5️⃣  Проверка security headers:"
HEADERS=$(curl -kIs https://$DOMAIN)
for header in "Strict-Transport-Security" "X-Content-Type-Options" "X-Frame-Options" "X-XSS-Protection"; do
    if echo "$HEADERS" | grep -qi "$header"; then
        echo "   ✅ $header присутствует"
    else
        echo "   ⚠️  $header отсутствует"
    fi
done

# 6. Проверка редиректа www
echo -e "\n6️⃣  Проверка редиректа www:"
WWW_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://www.$DOMAIN)
echo "   www статус: $WWW_CODE"

# 7. Проверка логов
echo -e "\n7️⃣  Последние ошибки nginx:"
tail -5 /var/log/nginx/ovbaza.ru.error.log 2>/dev/null || echo "   Логов нет"

echo -e "\n✅ Тестирование завершено!"
echo -e "\n🔗 Полезные ссылки для проверки:"
echo "   • SSL Labs: https://www.ssllabs.com/ssltest/analyze.html?d=$DOMAIN"
echo "   • DNS Checker: https://dnschecker.org/#A/$DOMAIN"
echo "   • Security Headers: https://securityheaders.com/?q=$DOMAIN&followRedirects=on"
```

---

## 7. Troubleshooting Guide

### 🔹 Таблица частых проблем и решений

| Симптом | Возможная причина | Решение |
|---------|------------------|---------|
| **Сайт не открывается после смены DNS** | DNS не обновился (TTL ещё не истёк) | Подождать 15-60 мин, проверить через `dig ovbaza.ru @8.8.8.8` |
| **Certbot ошибка 400 / Failed authorization** | Неверная A-запись или файл challenge недоступен | Убедиться, что A-запись указывает на текущий IP VPS, проверить доступность `http://ovbaza.ru/.well-known/acme-challenge/` |
| **502 Bad Gateway** | PHP-FPM не запущен или ошибка в конфиге | Проверить `systemctl status php*-fpm`, `nginx -t`, логи `/var/log/nginx/error.log` |
| **Mixed Content warnings** | HTTP-ресурсы на HTTPS-странице | Использовать относительные пути или заменить `http://` на `https://` в коде |
| **403 Forbidden** | Неправильные права на файлы | `chown -R www-data:www-data /var/www/ovbaza.ru && chmod -R 755 /var/www/ovbaza.ru` |
| **nginx не запускается** | Синтаксическая ошибка в конфиге | `nginx -t` для проверки, исправить указанные ошибки |
| **SSL сертификат не обновляется автоматически** | Cron задача не работает | Проверить `systemctl list-timers \| grep certbot`, запустить вручную `certbot renew` |
| **Too many redirects** | Двойной редирект в nginx и приложении | Проверить конфиг nginx и настройки приложения (CMS) |
| **UFW блокирует подключения** | Неправильные правила фаервола | `ufw status`, добавить недостающие правила `ufw allow 80,443/tcp` |
| **Fail2ban забанил ваш IP** | Много неудачных попыток входа | `fail2ban-client unban [ВАШ_IP]`, настроить whitelist в `/etc/fail2ban/jail.local` |

### 🔹 Быстрые команды диагностики

```bash
# Проверка статуса служб
systemctl status nginx php*-fpm fail2ban ufw

# Просмотр логов в реальном времени
journalctl -u nginx -f
tail -f /var/log/nginx/ovbaza.ru.error.log

# Проверка открытых портов
ss -tlnp | grep -E ':(80|443|22)'

# Проверка потребления ресурсов
htop
df -h
free -m

# Тест скорости ответа
curl -w "@curl-format.txt" -o /dev/null -s https://ovbaza.ru/
```

---

## 8. Rollback-сценарий

### 🔹 Скрипт отката изменений

```bash
#!/bin/bash
# save as: rollback.sh
# usage: sudo bash rollback.sh

set -e

echo "⚠️  ROLLBACK - Откат конфигурации"
echo "=================================="

read -p "Вы уверены? Это удалит текущие настройки! (yes/no): " CONFIRM
if [ "$CONFIRM" != "yes" ]; then
    echo "Отменено."
    exit 0
fi

# 1. Откат nginx
echo "[1/5] Откат nginx..."
rm -f /etc/nginx/sites-enabled/ovbaza.ru.conf
cp /etc/nginx/sites-available/default.bak /etc/nginx/sites-available/default 2>/dev/null || true
ln -sf /etc/nginx/sites-available/default /etc/nginx/sites-enabled/default
systemctl reload nginx

# 2. Откат SSL
echo "[2/5] Удаление SSL сертификатов..."
certbot delete --cert-name ovbaza.ru --non-interactive 2>/dev/null || true
rm -rf /etc/letsencrypt/live/ovbaza.ru
rm -rf /etc/letsencrypt/archive/ovbaza.ru
rm -rf /etc/letsencrypt/renewal/ovbaza.ru.conf

# 3. Откат firewall
echo "[3/5] Сброс UFW..."
ufw --force reset
ufw allow 22/tcp
ufw --force enable

# 4. Откат Fail2Ban
echo "[4/5] Остановка Fail2Ban..."
systemctl stop fail2ban
systemctl disable fail2ban

# 5. Очистка логов
echo "[5/5] Очистка логов..."
> /var/log/nginx/ovbaza.ru.access.log
> /var/log/nginx/ovbaza.ru.error.log

echo "✅ Откат завершён!"
echo "📁 Данные сайта сохранены в /var/www/ovbaza.ru"
```

### 🔹 Создание точки восстановления

```bash
#!/bin/bash
# save as: create_snapshot.sh
# usage: sudo bash create_snapshot.sh

set -e

SNAPSHOT_DIR="/root/snapshots/$(date +%Y%m%d_%H%M%S)"

echo "📸 Создание точки восстановления..."
mkdir -p $SNAPSHOT_DIR

# Бэкап конфигов
cp -r /etc/nginx $SNAPSHOT_DIR/nginx_backup
cp -r /etc/letsencrypt $SNAPSHOT_DIR/letsencrypt_backup 2>/dev/null || true
cp -r /etc/fail2ban/jail.d $SNAPSHOT_DIR/fail2ban_backup 2>/dev/null || true
ufw status > $SNAPSHOT_DIR/ufw_rules.txt

# Бэкап базы данных (если есть)
# mysqldump -u root -p[PASSWORD] --all-databases > $SNAPSHOT_DIR/databases.sql

echo "✅ Snapshot создан: $SNAPSHOT_DIR"
echo "📦 Для восстановления: cp -r $SNAPSHOT_DIR/nginx_backup/* /etc/nginx/"
```

---

## 📦 Дополнительно: Docker-контейнеризация

### 🔹 Dockerfile для PHP-приложения

```dockerfile
# File: Dockerfile
FROM php:8.2-fpm-alpine

# Установка расширений PHP
RUN docker-php-ext-install pdo pdo_mysql mysqli mbstring exif pcntl bcmath gd curl zip intl opcache

# Установка Composer
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

# Создание пользователя
RUN addgroup -g 1000 webapp && adduser -D -u 1000 -G webapp webapp

# Рабочая директория
WORKDIR /var/www/html

# Копирование приложения
COPY . /var/www/html

# Права доступа
RUN chown -R webapp:webapp /var/www/html

USER webapp

EXPOSE 9000

CMD ["php-fpm"]
```

### 🔹 docker-compose.yml

```yaml
# File: docker-compose.yml
version: '3.8'

services:
  nginx:
    image: nginx:alpine
    container_name: ovbaza_nginx
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./html:/var/www/html
      - ./nginx/conf.d:/etc/nginx/conf.d
      - ./certs:/etc/nginx/certs
    depends_on:
      - php
    networks:
      - ovbaza_network
    restart: unless-stopped

  php:
    build: .
    container_name: ovbaza_php
    volumes:
      - ./html:/var/www/html
    networks:
      - ovbaza_network
    restart: unless-stopped

  certbot:
    image: certbot/certbot
    container_name: ovbaza_certbot
    volumes:
      - ./certs:/etc/letsencrypt
      - ./html:/var/www/html
    entrypoint: "/bin/sh -c 'trap exit TERM; while :; do certbot renew; sleep 12h & wait $${!}; done;'"
    networks:
      - ovbaza_network

networks:
  ovbaza_network:
    driver: bridge
```

---

## 🎯 Чеклист развёртывания

- [ ] Получен IP-адрес VPS от Beget.com
- [ ] Настроены A-записи в reg.ru (@ и www)
- [ ] Подождали 15-60 минут для пропагации DNS
- [ ] Выполнен скрипт `01_server_setup.sh`
- [ ] Установлен nginx и PHP-FPM (`02_install_nginx.sh`)
- [ ] Создан конфиг `/etc/nginx/sites-available/ovbaza.ru.conf`
- [ ] Применена конфигурация (`03_apply_nginx_config.sh`)
- [ ] Установлен SSL сертификат (`04_install_ssl.sh`)
- [ ] Настроен фаервол UFW (`05_setup_firewall.sh`)
- [ ] Настроен Fail2Ban (`06_setup_fail2ban.sh`)
- [ ] Протестировано через `test_deployment.sh`
- [ ] Проверено на SSL Labs (оценка A или A+)
- [ ] Создан snapshot для отката

---

## 📞 Контакты и поддержка

- **Beget.com техподдержка**: https://beget.com/ru/support
- **Reg.ru DNS помощь**: https://www.reg.ru/support/help/dns
- **Certbot документация**: https://certbot.eff.org/docs
- **Nginx best practices**: https://nginx.org/en/docs/

---

**Время развёртывания**: ~20-30 минут на чистом VPS  
**Сложность**: Средняя  
**Требования**: Root-доступ к VPS, домен с возможностью редактирования DNS

> ⚠️ **Важно**: Все команды выполняются от имени root или через sudo. Замените `[ВАШ_IP_VPS_BEGET]` и `[YOUR_EMAIL]` на актуальные значения перед выполнением.
