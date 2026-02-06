# Backend - MySQL (Docker)

## Prerequisites
- Docker Desktop installed and running.
- Ensure Docker Engine is available to your user.

## Setup
1. Copy the example environment file:
   - Create a new file named `.env` in this folder and copy values from `.env.example`.
   - Update passwords as needed.

## Start Services
From this folder:
- `docker-compose up -d`

## Stop Services
- `docker-compose down`

## Verify MySQL
- MySQL is exposed on port **3306**.
- Database **citi_eval** is created automatically (via `MYSQL_DATABASE`).

## Team Connectivity
All team members should:
- Install Docker Desktop.
- Create their own `.env` with valid credentials.
- Use host `localhost`, port `3306`, database `citi_eval`.

## Troubleshooting
- If port 3306 is in use, stop the conflicting service or change the host port in `docker-compose.yml`.
