import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    app_name = "My API"
    debug = True

    supabase_url = os.getenv("SUPABASE_URL")

    # Groq AI Configuration
    groq_api_key = os.getenv("GROQ_API_KEY")
    groq_model = os.getenv("GROQ_MODEL")
settings = Settings()