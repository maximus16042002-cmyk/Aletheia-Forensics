from app.core.config import get_settings
settings = get_settings()
print('Loaded database_url from settings:', settings.database_url)
