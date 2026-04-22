from functools import lru_cache

from redis import Redis
from redis.exceptions import RedisError

from config import REDIS_HOST, REDIS_PORT


@lru_cache(maxsize=1)
def get_redis_client() -> Redis:
    host = REDIS_HOST
    port = REDIS_PORT

    return Redis(
        host=host,
        port=port,
        decode_responses=True,
        socket_connect_timeout=2,
        socket_timeout=2,
    )


def safe_cache_get(key: str):
    try:
        return get_redis_client().get(key)
    except RedisError:
        return None


def safe_cache_set(key: str, value: str, ttl_seconds: int):
    try:
        get_redis_client().setex(key, ttl_seconds, value)
    except RedisError:
        return None
