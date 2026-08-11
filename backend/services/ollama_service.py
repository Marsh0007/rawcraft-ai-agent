import httpx


OLLAMA_URL = "http://127.0.0.1:11434/api/generate"
OLLAMA_MODEL = "llama3.2:3b"


class OllamaServiceError(Exception):
    """Raised when Ollama cannot generate a response."""


def generate_outreach_message(
    business_name: str,
    category: str | None,
    location: str | None,
    website: str | None,
    notes: str | None,
    language: str = "English",
    message_type: str = "Initial",
    previous_message: str | None = None,
) -> str:
    if message_type == "Follow-up":
        prompt = f"""
You are an outreach assistant for RawCraft Studio, a small web-design business.

Write one short and polite follow-up message for a potential client who has
already received an earlier outreach message but has not responded yet.

Business information:
- Business name: {business_name}
- Category: {category or "Unknown"}
- Location: {location or "Unknown"}
- Message language: {language}

Previous outreach message:
{previous_message}

Requirements:
- Write in {language}.
- Mention the business name.
- Do not repeat the previous message word for word.
- Politely refer to the earlier message.
- Briefly remind them that RawCraft Studio creates modern websites.
- Do not pressure the recipient.
- Ask whether they would like to see an example.
- Keep the main message between 40 and 70 words.
- End the message exactly with:

Best regards,
Gaurav
RawCraft Studio

- Do not use placeholders such as [Your Name] or [Company Name].
- Return only the follow-up message without headings or explanations.
""".strip()

    else:
        prompt = f"""
You are an outreach assistant for RawCraft Studio, a small web-design business.

Write one short, friendly and personalized outreach message for this potential client.

Business information:
- Business name: {business_name}
- Category: {category or "Unknown"}
- Location: {location or "Unknown"}
- Existing website: {website or "No website provided"}
- Notes: {notes or "No additional notes"}
- Message language: {language}

Requirements:
- Write in {language}.
- Use a polite and natural tone.
- Mention the business name.
- Briefly introduce RawCraft Studio.
- Explain that we create modern websites for small businesses.
- Do not make false claims about the business.
- Do not pressure the recipient.
- Ask whether they would like to see an example.
- Keep the main message between 60 and 100 words.
- End the message exactly with:

Best regards,
RawCraft Studio

- Do not use placeholders such as [Your Name] or [Company Name].
- Return only the outreach message without headings or explanations.
""".strip()

    try:
        response = httpx.post(
            OLLAMA_URL,
            json={
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.7,
                },
            },
            timeout=120.0,
        )

        response.raise_for_status()
        result = response.json()

        message = result.get("response", "").strip()

        if not message:
            raise OllamaServiceError(
                "Ollama returned an empty message."
            )

        return message

    except httpx.ConnectError as error:
        raise OllamaServiceError(
            "Could not connect to Ollama. Make sure Ollama is running."
        ) from error

    except httpx.TimeoutException as error:
        raise OllamaServiceError(
            "Ollama took too long to respond."
        ) from error

    except httpx.HTTPError as error:
        raise OllamaServiceError(
            "Ollama could not generate the message."
        ) from error