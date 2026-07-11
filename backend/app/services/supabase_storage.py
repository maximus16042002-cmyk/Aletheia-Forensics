import httpx
from fastapi import HTTPException
from app.core.config import settings

class SupabaseStorageService:
    def __init__(self):
        self.url = f"{settings.supabase_project_url}/storage/v1/object/{settings.supabase_storage_bucket}"
        self.headers = {
            "Authorization": f"Bearer {settings.supabase_service_role_key}",
        }

    async def upload_file(self, file_path: str, file_bytes: bytes, mime_type: str) -> str:
        if not settings.supabase_service_role_key:
            # Mock success for testing if no key is provided
            return file_path

        async with httpx.AsyncClient() as client:
            res = await client.post(
                f"{self.url}/{file_path}",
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
        if not settings.supabase_service_role_key:
            return True

        async with httpx.AsyncClient() as client:
            res = await client.delete(
                f"{self.url}/{file_path}",
                headers=self.headers,
            )
            
            if res.status_code not in (200, 204):
                # Don't strictly fail if it's already deleted
                print(f"Storage delete warning: {res.text}")
                
            return True

storage_service = SupabaseStorageService()
