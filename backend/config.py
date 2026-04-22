import os

# Database
DB_HOST = os.getenv("POSTGRES_HOST", "localhost")
DB_PORT = int(os.getenv("POSTGRES_PORT", "55432"))
DB_NAME = os.getenv("POSTGRES_DB", "gisdb")
DB_USER = os.getenv("POSTGRES_USER", "gisuser")
DB_PASSWORD = os.getenv("POSTGRES_PASSWORD", "gispass")

# Redis
REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
REDIS_PORT = int(os.getenv("REDIS_PORT", "6379"))

# App
ENV = os.getenv("ENV", "development")
ALLOWED_ORIGINS_RAW = os.getenv("ALLOWED_ORIGINS", "")
