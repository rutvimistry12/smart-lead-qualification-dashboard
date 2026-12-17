import os
from pathlib import Path
import httpx
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env")


class LLMConfigurationError(Exception):
    """Raised when no LLM API key is configured."""


class LLMServiceError(Exception):
    """Raised when the upstream LLM API fails or returns an invalid response."""


def _build_prompt(name: str, email: str, company: str, message: str, score: int, priority: str) -> str:
    company_label = company.strip() if company and company.strip() else "Not provided"
    return (
        "You are a B2B sales qualification assistant. Summarize this inbound customer lead "
        "in 2 to 3 concise sentences covering: (1) what the prospect wants, (2) urgency/fit signals, "
        "and (3) the recommended next step for the sales rep. Keep it plain text without markdown.\n\n"
        f"Lead Name: {name}\n"
        f"Email: {email}\n"
        f"Company: {company_label}\n"
        f"Qualification Score: {score}/60 ({priority} Priority)\n"
        f"Inquiry Message: {message}"
    )


async def _call_gemini(prompt: str, api_key: str) -> str:
    model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

    async with httpx.AsyncClient(timeout=20.0) as client:
        response = await client.post(
            url,
            params={"key": api_key},
            json={
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": 0.3, "maxOutputTokens": 220},
            },
        )

    if response.status_code >= 400:
        detail = response.text[:300]
        raise LLMServiceError(f"Gemini API error ({response.status_code}): {detail}")

    data = response.json()
    try:
        text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
    except (KeyError, IndexError, TypeError) as exc:
        raise LLMServiceError("Gemini API returned an unexpected response format.") from exc

    if not text:
        raise LLMServiceError("Gemini API returned an empty summary.")
    return text


async def _call_openai(prompt: str, api_key: str) -> str:
    base_url = (os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").strip() or "https://api.openai.com/v1").rstrip("/")
    model = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini"
    url = f"{base_url}/chat/completions"

    async with httpx.AsyncClient(timeout=20.0) as client:
        response = await client.post(
            url,
            headers={"Authorization": f"Bearer {api_key}"},
            json={
                "model": model,
                "messages": [
                    {"role": "system", "content": "You summarize B2B sales leads concisely in plain text."},
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.3,
                "max_tokens": 220,
            },
        )

    if response.status_code >= 400:
        detail = response.text[:300]
        raise LLMServiceError(f"OpenAI API error ({response.status_code}): {detail}")

    data = response.json()
    try:
        text = data["choices"][0]["message"]["content"].strip()
    except (KeyError, IndexError, TypeError) as exc:
        raise LLMServiceError("OpenAI API returned an unexpected response format.") from exc

    if not text:
        raise LLMServiceError("OpenAI API returned an empty summary.")
    return text


async def generate_lead_summary(
    *,
    name: str,
    email: str,
    company: str,
    message: str,
    score: int,
    priority: str,
) -> str:
    """
    Generate a concise AI lead summary using Gemini or OpenAI.
    Checks GEMINI_API_KEY first, then OPENAI_API_KEY.
    """
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    openai_key = os.getenv("OPENAI_API_KEY", "").strip()

    if not gemini_key and not openai_key:
        raise LLMConfigurationError(
            "No LLM API key configured. Add GEMINI_API_KEY or OPENAI_API_KEY to backend/.env and restart the backend."
        )

    prompt = _build_prompt(
        name=name,
        email=email,
        company=company,
        message=message,
        score=score,
        priority=priority,
    )

    try:
        if gemini_key:
            return await _call_gemini(prompt, gemini_key)
        return await _call_openai(prompt, openai_key)
    except httpx.HTTPError as exc:
        raise LLMServiceError(f"Network error contacting LLM API: {exc}") from exc
