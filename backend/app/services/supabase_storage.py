import os
from pathlib import Path
from urllib.parse import quote, urljoin

import httpx
from fastapi import HTTPException
from app.core.config import settings

class SupabaseStorageService:
    def __init__(self):
        self.url = f"{settings.supabase_project_url.rstrip('/')}/storage/v1/object/{settings.supabase_storage_bucket}"
        self.headers = {
            "Authorization": f"Bearer {settings.supabase_service_role_key}",
            "apikey": settings.supabase_service_role_key,
        }
        # Local fallback directory for offline / local-dev mode
        self.local_dir = Path(__file__).resolve().parent.parent.parent / "storage_data"
        self.local_dir.mkdir(parents=True, exist_ok=True)

    @property
    def is_cloud_enabled(self) -> bool:
        return bool(settings.supabase_service_role_key and settings.supabase_project_url)

    @staticmethod
    def _object_path(file_path: str) -> str:
        # httpx automatically encodes URLs, avoid double-encoding
        return file_path.lstrip("/")

    def _local_file_path(self, file_path: str) -> Path:
        normalized = file_path.lstrip("/").replace("\\", "/")
        full_path = (self.local_dir / normalized).resolve()
        # Security: prevent path traversal out of local_dir
        if not str(full_path).startswith(str(self.local_dir.resolve())):
            raise HTTPException(status_code=400, detail="Invalid storage path")
        return full_path

    async def upload_file(self, file_path: str, file_bytes: bytes, mime_type: str) -> str:
        if not self.is_cloud_enabled:
            target = self._local_file_path(file_path)
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(file_bytes)
            return file_path

        async with httpx.AsyncClient() as client:
            res = await client.post(
                f"{self.url}/{self._object_path(file_path)}",
                content=file_bytes,
                headers={**self.headers, "Content-Type": mime_type},
            )
            
            if res.status_code not in (200, 201):
                try:
                    error_data = res.json()
                    if error_data.get("error") == "Duplicate":
                        raise HTTPException(
                            status_code=409,
                            detail={
                                "code": "DUPLICATE_EVIDENCE",
                                "message": "This file already exists in the case evidence repository."
                            }
                        )
                except ValueError:
                    pass
                raise HTTPException(status_code=500, detail=f"Storage upload failed: {res.text}")
                
            return file_path

    async def delete_file(self, file_path: str) -> bool:
        if not self.is_cloud_enabled:
            target = self._local_file_path(file_path)
            if target.exists():
                try:
                    target.unlink()
                except Exception as e:
                    print(f"Local storage delete warning: {e}")
            return True

        async with httpx.AsyncClient() as client:
            res = await client.delete(
                f"{self.url}/{self._object_path(file_path)}",
                headers=self.headers,
            )
            
            if res.status_code not in (200, 204):
                print(f"Storage delete warning: {res.text}")
                
            return True

    async def download_file(self, file_path: str) -> bytes:
        if not self.is_cloud_enabled:
            target = self._local_file_path(file_path)
            if not target.exists():
                raise HTTPException(status_code=404, detail="Evidence file not found in local storage.")
            return target.read_bytes()
            
        async with httpx.AsyncClient() as client:
            res = await client.get(
                f"{self.url}/{self._object_path(file_path)}",
                headers=self.headers,
            )
            
            if res.status_code != 200:
                raise HTTPException(status_code=500, detail=f"Storage download failed: {res.text}")
                
            return res.content

    async def get_signed_url(self, file_path: str, expires_in: int = 3600) -> str:
        if not self.is_cloud_enabled:
            # Return relative endpoint path for local serving
            clean_path = file_path.lstrip("/").replace("\\", "/")
            return f"/api/v1/storage/file/{clean_path}"
            
        async with httpx.AsyncClient() as client:
            res = await client.post(
                f"{settings.supabase_project_url.rstrip('/')}/storage/v1/object/sign/{settings.supabase_storage_bucket}/{self._object_path(file_path)}",
                headers=self.headers,
                json={"expiresIn": expires_in}
            )
            
            if res.status_code != 200:
                raise HTTPException(status_code=500, detail=f"Failed to generate signed URL: {res.text}")
                
            signed_path = res.json().get("signedURL")
            if not signed_path:
                raise HTTPException(status_code=502, detail="Storage returned an invalid signed URL response.")

            if signed_path.startswith(("https://", "http://")):
                return signed_path

            project_url = settings.supabase_project_url.rstrip("/")
            normalized_path = signed_path.lstrip("/")
            if normalized_path.startswith("storage/v1/"):
                return urljoin(f"{project_url}/", normalized_path)
            if normalized_path.startswith("object/"):
                return urljoin(f"{project_url}/storage/v1/", normalized_path)
            return urljoin(f"{project_url}/", normalized_path)

storage_service = SupabaseStorageService()
