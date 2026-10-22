# CarStatus en un servidor

Todo CarStatus corre en un solo servidor con Docker (una VPS de Hostinger, por ejemplo) con
`docker-compose.prod.yml`. Son seis servicios:

| Servicio       | Qué hace                                                                       |
| -------------- | ------------------------------------------------------------------------------ |
| `caddy`        | Recibe todo en los puertos 80 y 443 y saca y renueva el certificado HTTPS solo |
| `web`          | La web del taller y el portal del cliente (Next.js)                            |
| `api`          | La API; aplica las migraciones pendientes cada vez que arranca                 |
| `postgres`     | La base `carstatus_app`                                                        |
| `storage`      | Las fotos de las órdenes y de los vehículos (RustFS, compatible con S3)        |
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

La API aplica las migraciones nuevas al arrancar. Así compilada, la versión que muestran el pie
y `/health` es `dev`; para otra, pasala al compilar (`APP_VERSION=2026.10.15.1+9bb7a9f docker
compose ... up -d --build`). Los datos viven en volúmenes de Docker y no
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

## Servidor compartido: deploy desde `develop`

Cuando la VPS ya corre otros sistemas, CarStatus no toca nada de lo que hay:

- **No usa los puertos 80 ni 443.** Escucha solo en `127.0.0.1:8088` (cambialo con
  `CARSTATUS_PORT`), que no se ve desde internet. El proxy que ya tiene el servidor (nginx,
  Traefik, etc.) manda el dominio de CarStatus a ese puerto y se encarga del HTTPS.
- **Todo queda aparte.** Proyecto `carstatus`, con su propia red y sus volúmenes `carstatus_*`.
  El deploy reinicia solo esos contenedores.
- **Habla con Corehub por adentro.** La API también se suma a la red de la plataforma
  (`COREHUB_NETWORK`, `corehub-dev` por defecto): llega al IAM en `http://api-iam:8080` y el IAM
  la llama en `http://carstatus-api:3011/api`, sin salir a internet. Esa red la crea el deploy de
  core-platform, así que la plataforma tiene que estar arriba antes.
- **El servidor no compila.** GitHub arma las imágenes y la VPS solo las descarga.
- **Tiene límite de memoria.** Cada contenedor tiene un tope (unos 2,4 GB en total), así que
  CarStatus no les puede quitar memoria a los demás sistemas.

`docker-compose.vps.yml` aplica todo esto encima de `docker-compose.prod.yml`.

### 1. Revisar el servidor (no cambia nada)

```bash
curl -fsSL https://raw.githubusercontent.com/accarbonell1987/carstatusfollow/main/docker/vps-check.sh | sh
```

Muestra la memoria y el disco libres, la versión de Docker Compose (hace falta 2.24.4 o más
nueva), qué escucha en 80, 443 y 8088, y qué proxy usa el servidor. Si el repositorio es
privado, copiá `docker/vps-check.sh` al servidor y corrélo con `sh vps-check.sh`.

### 2. Preparar la carpeta y la configuración (una sola vez)

```bash
sudo mkdir -p /opt/carstatus && sudo chown "$USER" /opt/carstatus
cd /opt/carstatus
# Copiá acá docker/production.env.example como .env.production y completalo:
# SITE_ADDRESS=:80, PUBLIC_URL=https://tu-dominio y CARSTATUS_PORT con un puerto libre.
nano .env.production
```

### 3. Darle el dominio al proxy del servidor

Con nginx, `docker/nginx-carstatus.conf` es el bloque listo: agrega solo este dominio y deja los
demás sitios como están. Corré `nginx -t` antes de recargar y después `certbot` para el HTTPS.
Con otro proxy, hay que mandar el dominio a `127.0.0.1:8088` **conservando el header `Host`**,
porque los links de las fotos están firmados para ese dominio.

**El certificado es el del hub.** CarStatus se abre dentro del hub de Corehub en un iframe. Si su
dominio está en el mismo certificado y en la misma IP que el hub, el navegador reusa la conexión
HTTP/2 del hub y la primera carga del iframe se ahorra la conexión y el TLS (en carstatus.guay.pro
bajó de ~610 ms a ~200 ms). Por eso el dominio se suma al certificado del hub con `--expand` y
`--cert-name`, nunca con un certificado propio:

```bash
certbot --nginx --non-interactive --no-redirect --expand --cert-name dev.corehub.guay.pro \
  -d dev.corehub.guay.pro -d dev.api.corehub.guay.pro -d dev.ig.corehub.guay.pro \
  -d dev.iga.corehub.guay.pro -d carstatus.guay.pro
```

La lista `-d` reemplaza la del certificado: tiene que llevar **todos** los dominios que ya cubre
(`certbot certificates` los muestra), o el que falte se queda sin HTTPS. Un `certbot --nginx -d`
solo para CarStatus le vuelve a dar un certificado propio y pierde la mejora.

### 4. Conectar GitHub con el servidor

GitHub entra con una llave propia que **solo puede correr el deploy de CarStatus**. No abre una
shell, no copia archivos ni toca otra cosa del servidor. Si el secreto se filtra, lo único
expuesto es CarStatus.

1. Instalá el script de deploy (`docker/deploy.sh` del repo) en el servidor:
   ```bash
   install -m 700 deploy.sh /opt/carstatus/deploy.sh
   ```
2. En tu computadora, creá la llave y autorizala en el servidor **atada a ese script**:
   ```bash
   ssh-keygen -t ed25519 -N '' -f carstatus-deploy -C carstatus-deploy-github
   echo "restrict,command=\"/opt/carstatus/deploy.sh\" $(cat carstatus-deploy.pub)" \
     | ssh hostinger 'cat >> ~/.ssh/authorized_keys'
   ```
3. En GitHub, en _Settings → Secrets and variables → Actions_, cargá los secretos `VPS_HOST`
   (la IP), `VPS_USER` y `VPS_SSH_KEY` (el contenido de `carstatus-deploy`). Después borrá los
   dos archivos de la llave. Si SSH no está en el puerto 22, agregá la variable `VPS_PORT`.

Si cambia `docker/deploy.sh` en el repo, el servidor no se entera: hay que volver a instalarlo
a mano. Es a propósito, porque ese script es lo único que la llave puede hacer.

### 5. Publicar

carstatus.guay.pro es el ambiente de pruebas y publica `develop`; `main` queda para un ambiente
de producción aparte, más adelante. Cada push a `develop` corre el workflow _Deploy develop_,
que hace lo siguiente:

1. Le da al deploy una versión `AAAA.MM.DD.N+sha7`, por ejemplo `2026.10.15.2+9bb7a9f`: la fecha
   en Asunción, `N` cuenta los deploys de ese día y al final va el commit.
2. Arma las imágenes con esa versión adentro (la muestran el pie de cada pantalla y `/health`) y
   las sube a GitHub con tres tags: el commit, `v2026.10.15.2` y `develop`.
3. Crea el tag git anotado `v2026.10.15.2` en el commit: los tags `v*` son el historial de
   deploys.
4. Llama a `deploy.sh` en el servidor. El script baja los archivos de compose de ese commit,
   descarga sus imágenes, reinicia CarStatus y espera a que `/health` responda.

También se puede correr a mano desde la pestaña _Actions_.

**Sin GitHub Actions.** Si los workflows están apagados (por ejemplo, sin crédito de Actions),
publicá desde tu computadora con el commit ya subido a GitHub:

```bash
git checkout develop && git pull
sh docker/deploy-local.sh            # usa el alias SSH `hostinger`; pasale otro como argumento
```

Se niega si no estás en la punta de `origin/develop`. Para otra rama (el día que haya un
servidor de producción con `main`), `DEPLOY_BRANCH=main sh docker/deploy-local.sh mi-servidor`.
Para una urgencia desde un commit que no es la punta de la rama,
`ALLOW_ANY_COMMIT=1 sh docker/deploy-local.sh` (no mueve el tag de rama de las imágenes).

**Analítica de producto (PostHog).** La web la trae apagada. Para prenderla, creá un proyecto en
PostHog (región EU) y publicá con su clave de proyecto, que es pública por diseño:
`POSTHOG_KEY=phc_... sh docker/deploy-local.sh`. Con el workflow, cargala como variable
`POSTHOG_KEY` del repo (_Settings → Secrets and variables → Actions → Variables_). Va dentro de
la imagen de la web, así que cambiarla pide un deploy nuevo.

Hace lo mismo que el workflow: numera el deploy y empuja su tag git (si la compilación falla,
lo borra), arma las dos imágenes para x86-64 (en una Mac con Apple Silicon
tarda más, porque compila para otra arquitectura), las sube a GitHub y corre `deploy.sh` en el
servidor con tu propia llave SSH. Necesita Docker y el CLI de GitHub con permiso para subir
imágenes (`gh auth refresh -s write:packages`), y permiso para empujar tags al repo.

Para ver qué versión está corriendo: `curl https://tu-dominio/health` devuelve `version`.

Después del primer deploy, creá el taller:

```bash
cd /opt/carstatus
docker compose -f docker-compose.prod.yml -f docker-compose.vps.yml --env-file .env.production \
  run --rm api node dist/scripts/seed.js
```

Para volver a una versión anterior, en el servidor `IMAGE_TAG=<sha> docker compose ... up -d`
(o `IMAGE_TAG=v2026.10.15.2`): cada imagen queda guardada también con el commit y con su
versión, y el tag git `v2026.10.15.2` dice de qué commit es. Sin `IMAGE_TAG`, el compose usa
`develop`, lo último que se publicó.
