# CarStatus en un servidor

Todo CarStatus corre en un solo servidor con Docker (una VPS de Hostinger, por ejemplo) con
`docker-compose.prod.yml`. Son seis servicios:

| Servicio       | Qué hace                                                                       |
| -------------- | ------------------------------------------------------------------------------ |
| `caddy`        | Recibe todo en los puertos 80 y 443 y saca y renueva el certificado HTTPS solo |
| `web`          | La web del taller y el portal del cliente (Next.js)                            |
| `api`          | La API; aplica las migraciones pendientes cada vez que arranca                 |
| `postgres`     | La base `carstatus_app`                                                        |
| `storage`      | Las fotos de las órdenes (RustFS, compatible con S3)                           |
| `storage-init` | Crea el bucket de fotos y termina                                              |

Todo sale por un mismo dominio: `/api` va a la API, `/carstatus-photos` a las fotos y el resto a
la web. Solo Caddy publica puertos; la base y las fotos no quedan expuestas a internet.

## Antes de empezar

- Un servidor con Docker y el plugin `docker compose`. En Hostinger, la plantilla "Ubuntu con
  Docker" ya lo trae. Alcanzan 2 GB de RAM.
- Un dominio o subdominio con un registro **A** apuntando a la IP del servidor.
- Los puertos 80 y 443 abiertos en el firewall del panel de Hostinger.
- Opcional: una casilla de correo para mandar los mails (la de Hostinger sirve).

## Primera instalación

```bash
git clone https://github.com/accarbonell1987/carstatusfollow.git carstatus
cd carstatus
cp docker/production.env.example .env.production
nano .env.production          # dominio, contraseñas, SMTP y datos del primer taller
```

Levantar todo (la primera vez compila las imágenes y tarda unos minutos):

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

Crear el taller y su dueño con los datos `SEED_*` del archivo:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production run --rm api node dist/scripts/seed.js
```

Listo: `https://tu-dominio` muestra el login.

## Actualizar a una versión nueva

```bash
git pull
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

La API aplica las migraciones nuevas al arrancar. Los datos viven en volúmenes de Docker y no
se pierden al reconstruir.

## Día a día

```bash
# Estado y logs
docker compose -f docker-compose.prod.yml --env-file .env.production ps
docker compose -f docker-compose.prod.yml --env-file .env.production logs -f api

# Copia de la base (guardala fuera del servidor)
docker compose -f docker-compose.prod.yml --env-file .env.production exec -T postgres \
  pg_dump -U carstatus carstatus_app | gzip > carstatus-$(date +%F).sql.gz

# Restaurar una copia sobre una base vacía
gunzip -c carstatus-AAAA-MM-DD.sql.gz | docker compose -f docker-compose.prod.yml \
  --env-file .env.production exec -T postgres psql -U carstatus carstatus_app
```

Las fotos están en el volumen `carstatus_storage_data`; para copiarlas, guardá ese volumen
entero (por ejemplo, con `docker run --rm -v carstatus_storage_data:/data -v $PWD:/backup alpine
tar czf /backup/fotos.tgz -C /data .`).

## Probar sin dominio

Con `SITE_ADDRESS=:80` y `PUBLIC_URL=http://IP-del-servidor`, Caddy sirve HTTP plano sin
certificado. Sirve para una prueba, no para usar con clientes: los tokens viajan sin cifrar.

## Si el servidor ya usa los puertos 80 y 443

Cambiá `HTTP_PORT` y `HTTPS_PORT` y apuntá el proxy que ya tengas a esos puertos, o sacá el
servicio `caddy` y reproducí sus tres reglas (`docker/Caddyfile`) en ese proxy.
