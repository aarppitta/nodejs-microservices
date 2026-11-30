# Node.js Microservices — Social Media Backend

A production-style social-media backend split into independent services behind an API gateway, communicating through **RabbitMQ** events and running with **Docker Compose**.

## Architecture
```
                    ┌──────────────────────────┐
 Client ──HTTP──▶   │       API Gateway        │  JWT check · rate limiting (Redis) · Helmet · proxy
                    └──┬─────┬──────┬──────┬───┘
                       ▼     ▼      ▼      ▼
                    User   Post   Media  Search      (each: Express + MongoDB + Redis)
                   service service service service
                             │      ▲      ▲
                             └──────┴──────┘
                               RabbitMQ events
                     (post.created / post.deleted → media cleanup, search index)
```

## Services
| Service | Responsibility |
|---|---|
| **api-gateway** | single entry point, JWT validation, Redis-backed rate limiting, request proxying, central error handling |
| **user-service** | registration / login, **argon2** password hashing, access + refresh tokens, Joi validation, brute-force protection |
| **post-service** | create / read / delete posts, Redis caching of post lists, publishes events to RabbitMQ |
| **media-service** | image uploads (Multer → **Cloudinary**), deletes media when a post is deleted (event consumer) |
| **search-service** | keeps a search index of posts updated from RabbitMQ events, search API |

## Engineering highlights
- Event-driven communication with **RabbitMQ** (loose coupling between services)
- **Redis** for caching and distributed rate limiting
- Security: Helmet, CORS, JWT, argon2, input validation with Joi
- Structured logging with Winston; per-service Dockerfiles and `docker-compose.yml`

## Run
```bash
# set .env in each service (MONGODB_URI, REDIS_URL, RABBITMQ_URL, JWT_SECRET, CLOUDINARY_*)
docker compose up --build
```
