# AGENTS.md — carstatusfollow

Instrucciones para asistentes de IA. El contrato completo del proyecto está en
`CLAUDE.md` y `.atl/code-standard.md`.

## Levantar el entorno local

Para probar un cambio como agente: `scripts/evaluar.sh` (sin IAM, con datos de ejemplo y
sesiones de prueba; `--detener` lo borra). Lo que sigue es el entorno completo con el IAM.

CarStatus no tiene login propio: usa el `api-iam` de
[core-platform](https://github.com/accarbonell1987/core-platform), que tiene que estar
corriendo antes. La guía completa del entorno (los dos repos, puertos, usuarios,
problemas conocidos) es `docs/LOCAL-SETUP.md` **de core-platform**.

1. En core-platform: `./dev.sh up` y esperar a que
   `curl -fsS http://localhost:8080/healthz` responda.
2. Acá: `cp apps/api/.env.example apps/api/.env` (alcanza: el compose pisa base,
   storage, mail e IAM).
3. `bash dev.sh up` — Postgres (5433), MailDev (1081), Adminer (8082), RustFS (9000) y la
   API (3011) y la web (3021) en modo desarrollo, proyecto `carstatusfollow`.
4. Verificar: `curl -fsS http://localhost:3011/health`. La web se usa desde el hub
   (http://localhost:3001): el tenant necesita un plan de CarStatus, que asigna el
   SuperAdmin en el backoffice.

La API llega al IAM en `host.docker.internal:8080` (`CARSTATUS_IAM_URL` para cambiarlo).
Puertos, mail real y acceso desde el celular se configuran en un `.env` en la raíz;
los ejemplos están en el encabezado de `docker-compose.yml`.

## Reglas

- Usar `bash dev.sh up|down|logs|ps`, no `docker compose` directo.
- `bash dev.sh reset` borra la base y las fotos: confirmar antes.
- Nunca commitear un `.env`.
