
import os
import httpx

from dotenv import load_dotenv
from typing import Literal
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Load environment variables
load_dotenv()

LECTO_API_KEY = os.environ.get("LECTO_API_KEY", "").strip()
LECTO_URL = "https://api.lecto.ai/v1/translate/text"

# Supported languages
LanguageCode = Literal[
    "en", "ta", "hi", "kn", "ml",
    "fr", "de", "es", "ja"
]

LANGUAGES = {
    "en": "English",
    "ta": "Tamil",
    "hi": "Hindi",
    "kn": "Kannada",
    "ml": "Malayalam",
    "fr": "French",
    "de": "German",
    "es": "Spanish",
    "ja": "Japanese"
}

app = FastAPI(
    title="LinguaAI - Language Translator",
    description="AI-powered multilingual translation API",
    version="2.0.1"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://gvdhaaniyashree.github.io",
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TranslationRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)
    source_language: LanguageCode
    target_language: LanguageCode


@app.get("/")
async def home():
    return {
        "status": "healthy",
        "project": "LinguaAI",
        "version": "2.0.1",
        "supported_languages": LANGUAGES
    }


@app.get("/languages")
async def get_languages():
    return {
        "languages": LANGUAGES,
        "total": len(LANGUAGES)
    }


@app.post("/translate")
async def translate(request: TranslationRequest):

    text = request.text.strip()

    if not text:
        raise HTTPException(
            status_code=400,
            detail="Please enter text to translate."
        )

    api_key = os.environ.get("LECTO_API_KEY", "").strip()

    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="Lecto API key is missing. Check Render Environment Variables."
        )

    if request.source_language == request.target_language:
        return {
            "translated_text": text,
            "source_language": request.source_language,
            "target_language": request.target_language
        }

    headers = {
        "X-API-Key": api_key,
        "Content-Type": "application/json"
    }

    payload = {
        "texts": [text],
        "to": [request.target_language],
        "from": request.source_language
    }

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:

            response = await client.post(
                LECTO_URL,
                headers=headers,
                json=payload
            )

            if response.status_code != 200:
                try:
                    error_data = response.json()
                except ValueError:
                    error_data = response.text

                raise HTTPException(
                    status_code=502,
                    detail={
                        "message": "Lecto translation service error",
                        "status_code": response.status_code,
                        "provider_response": error_data
                    }
                )

            data = response.json()

        translations = data.get("translations", [])

        if not translations:
            raise HTTPException(
                status_code=502,
                detail="No translation was returned by Lecto."
            )

        translated_items = translations[0].get("translated", [])

        if not translated_items:
            raise HTTPException(
                status_code=502,
                detail="Translation result was empty."
            )

        return {
            "translated_text": translated_items[0],
            "source_language": request.source_language,
            "target_language": request.target_language
        }

    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504,
            detail="Translation request timed out. Please try again."
        )

    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Could not connect to Lecto translation service."
        )

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="An unexpected server error occurred."
        )
