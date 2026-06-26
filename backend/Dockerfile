FROM php:8.2-apache

RUN apt-get update && apt-get install -y \
    libpq-dev \
    libpng-dev \
    libjpeg-dev \
    libwebp-dev \
    && rm -rf /var/lib/apt/lists/*

RUN docker-php-ext-configure gd --with-jpeg --with-webp \
    && docker-php-ext-install -j$(nproc) pdo pdo_pgsql gd

RUN printf "upload_max_filesize = 10M\npost_max_size = 10M\nmax_execution_time = 60\n" \
    > /usr/local/etc/php/conf.d/camagru.ini

RUN a2enmod rewrite

COPY apache.conf /etc/apache2/sites-available/000-default.conf

# THIS WAS MISSING
COPY . /var/www/html/

RUN chown -R www-data:www-data /var/www/html

EXPOSE 80

CMD ["sh", "-c", "mkdir -p /var/www/html/uploads && chown -R www-data:www-data /var/www/html/uploads && apache2-foreground"]