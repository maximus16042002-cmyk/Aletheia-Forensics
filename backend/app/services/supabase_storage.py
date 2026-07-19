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

    @staticmethod
    def _object_path(file_path: str) -> str:
        # httpx automatically encodes URLs, avoid double-encoding
        return file_path.lstrip("/")

    async def upload_file(self, file_path: str, file_bytes: bytes, mime_type: str) -> str:
        print(f"[DEBUG STORAGE UPLOAD] Starting upload for: {file_path}")
        print(f"[DEBUG STORAGE UPLOAD] Bucket URL: {self.url}")
        print(f"[DEBUG STORAGE UPLOAD] Target Full URL: {self.url}/{file_path}")
        
        if not settings.supabase_service_role_key:
            return file_path

        async with httpx.AsyncClient() as client:
            res = await client.post(
                f"{self.url}/{self._object_path(file_path)}",
                content=file_bytes,
                headers={**self.headers, "Content-Type": mime_type},
            )
            
            print(f"[DEBUG STORAGE UPLOAD] Response status: {res.status_code}")
            print(f"[DEBUG STORAGE UPLOAD] Response body: {res.text}")
            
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
        if not settings.supabase_service_role_key:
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
        print(f"[DEBUG STORAGE DOWNLOAD] Starting download for: {file_path}")
        print(f"[DEBUG STORAGE DOWNLOAD] Bucket URL: {self.url}")
        print(f"[DEBUG STORAGE DOWNLOAD] Target Full URL: {self.url}/{file_path}")
        
        if not settings.supabase_service_role_key:
            raise HTTPException(status_code=500, detail="Storage not configured for download")
            
        async with httpx.AsyncClient() as client:
            res = await client.get(
                f"{self.url}/{self._object_path(file_path)}",
                headers=self.headers,
            )
            
            print(f"[DEBUG STORAGE DOWNLOAD] Response status: {res.status_code}")
            print(f"[DEBUG STORAGE DOWNLOAD] Response body: {res.text[:200]}")
            
            if res.status_code != 200:
                raise HTTPException(status_code=500, detail=f"Storage download failed: {res.text}")
                
            return res.content

    async def get_signed_url(self, file_path: str, expires_in: int = 3600) -> str:
        if not settings.supabase_service_role_key:
            raise HTTPException(status_code=503, detail="Evidence storage is not configured.")
            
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
