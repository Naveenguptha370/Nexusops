from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)


def test_bcrypt_hash_and_verify() -> None:
    hashed = hash_password("NexusOps!2026")
    assert hashed != "NexusOps!2026"
    assert verify_password("NexusOps!2026", hashed) is True
    assert verify_password("WrongPassword", hashed) is False
    assert verify_password("any", "invalid-hash-format") is False


def test_jwt_access_and_refresh_tokens() -> None:
    access = create_access_token("user-42", {"role": "org_admin"})
    payload = decode_token(access)
    assert payload is not None
    assert payload["sub"] == "user-42"
    assert payload["type"] == "access"
    assert payload["role"] == "org_admin"

    refresh, jti, _exp = create_refresh_token("user-42")
    r_payload = decode_token(refresh)
    assert r_payload is not None
    assert r_payload["type"] == "refresh"
    assert r_payload["jti"] == jti
    assert decode_token("not.a.valid.jwt") is None
