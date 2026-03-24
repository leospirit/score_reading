import argparse
import csv
import os
from pathlib import Path
from typing import Any
from urllib.parse import quote

import requests

try:
    from qcloud_cos import CosConfig, CosS3Client
except Exception:  # pragma: no cover
    CosConfig = None  # type: ignore[assignment]
    CosS3Client = None  # type: ignore[assignment]


DEFAULT_MANIFEST = Path("data/sos_assets_english_full/manifest.csv")


def _safe_rel_path(value: str) -> str:
    token = str(value or "").replace("\\", "/").strip().lstrip("/")
    while "../" in token:
        token = token.replace("../", "")
    return token


def load_manifest_candidates(manifest_path: Path) -> list[dict[str, str]]:
    rows: list[dict[str, str]] = []
    with manifest_path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            status = str(row.get("status") or "").strip().lower()
            saved_path = _safe_rel_path(str(row.get("saved_path") or ""))
            if not status.startswith("ok") or not saved_path:
                continue
            rows.append(
                {
                    "folder": str(row.get("folder") or "").strip(),
                    "kind": str(row.get("kind") or "").strip(),
                    "saved_path": saved_path,
                }
            )
    return rows


def build_cos_object_key(saved_path: str, prefix: str) -> str:
    rel = _safe_rel_path(saved_path)
    if rel.startswith("phonemes/"):
        rel = rel[len("phonemes/") :]
    base = str(prefix or "").strip().strip("/")
    return f"{base}/{rel}" if base else rel


def _get_cos_client(region: str, secret_id: str, secret_key: str) -> Any:
    if CosConfig is None or CosS3Client is None:
        raise RuntimeError("qcloud_cos is not installed")
    cfg = CosConfig(Region=region, SecretId=secret_id, SecretKey=secret_key, Scheme="https")
    return CosS3Client(cfg)


def _sign_cos_url(*, client: Any, bucket: str, key: str, ttl_seconds: int) -> str:
    return str(
        client.get_presigned_download_url(
            Bucket=bucket,
            Key=key,
            Expired=max(60, int(ttl_seconds)),
            SignHost=True,
        )
        or ""
    ).strip()


def _probe_url(url: str, *, connect_timeout: float = 10.0, read_timeout: float = 30.0) -> tuple[bool, int | str]:
    try:
        response = requests.head(
            url,
            timeout=(connect_timeout, read_timeout),
            allow_redirects=True,
        )
        try:
            status = int(response.status_code or 0)
            if 200 <= status < 400:
                return True, status
            if status not in {403, 405, 501}:
                return False, status
        finally:
            response.close()
    except Exception:
        pass

    try:
        response = requests.get(
            url,
            stream=True,
            timeout=(connect_timeout, read_timeout),
            allow_redirects=True,
            headers={"Range": "bytes=0-0"},
        )
        try:
            status = int(response.status_code or 0)
            return 200 <= status < 400, status
        finally:
            response.close()
    except Exception as exc:  # pragma: no cover - network/runtime dependent
        return False, type(exc).__name__


def audit_manifest(
    *,
    manifest_path: Path,
    bucket: str,
    region: str,
    prefix: str,
    secret_id: str,
    secret_key: str,
    ttl_seconds: int = 3600,
    connect_timeout: float = 10.0,
    read_timeout: float = 30.0,
) -> list[dict[str, str]]:
    client = _get_cos_client(region=region, secret_id=secret_id, secret_key=secret_key)
    missing: list[dict[str, str]] = []
    for row in load_manifest_candidates(manifest_path):
        key = build_cos_object_key(row["saved_path"], prefix)
        url = _sign_cos_url(client=client, bucket=bucket, key=key, ttl_seconds=ttl_seconds)
        ok, status = _probe_url(url, connect_timeout=connect_timeout, read_timeout=read_timeout)
        if ok:
            continue
        missing.append(
            {
                "folder": row["folder"],
                "kind": row["kind"],
                "saved_path": row["saved_path"],
                "object_key": key,
                "status": str(status),
                "signed_url": url,
                "local_url": f"/api/sos/assets/{quote(row['saved_path'], safe='/')}",
            }
        )
    return missing


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Audit SoS manifest assets against signed COS URLs.")
    parser.add_argument("--manifest", default=str(DEFAULT_MANIFEST))
    parser.add_argument("--bucket", default=os.getenv("COS_SIGN_BUCKET", ""))
    parser.add_argument("--region", default=os.getenv("COS_SIGN_REGION", os.getenv("COS_REGION", "ap-beijing")))
    parser.add_argument("--prefix", default=os.getenv("COS_SIGN_KEY_PREFIX", "sos/phonemes"))
    parser.add_argument("--secret-id", default=os.getenv("COS_SIGN_SECRET_ID", os.getenv("COS_SECRET_ID", os.getenv("TENCENT_SECRET_ID", ""))))
    parser.add_argument("--secret-key", default=os.getenv("COS_SIGN_SECRET_KEY", os.getenv("COS_SECRET_KEY", os.getenv("TENCENT_SECRET_KEY", ""))))
    parser.add_argument("--ttl-seconds", type=int, default=3600)
    parser.add_argument("--connect-timeout", type=float, default=10.0)
    parser.add_argument("--read-timeout", type=float, default=30.0)
    args = parser.parse_args(argv)

    missing = audit_manifest(
        manifest_path=Path(args.manifest),
        bucket=str(args.bucket or "").strip(),
        region=str(args.region or "").strip(),
        prefix=str(args.prefix or "").strip(),
        secret_id=str(args.secret_id or "").strip(),
        secret_key=str(args.secret_key or "").strip(),
        ttl_seconds=args.ttl_seconds,
        connect_timeout=args.connect_timeout,
        read_timeout=args.read_timeout,
    )

    if not missing:
        print("missing_count=0")
        return 0

    print(f"missing_count={len(missing)}")
    for row in missing:
        print(
            f"{row['folder']},{row['kind']},{row['status']},{row['object_key']},{row['saved_path']},{row['local_url']}"
        )
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
