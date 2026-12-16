
import time
from groq import AsyncGroq
from app.config.settings import settings

client = AsyncGroq(
    api_key=settings.groq_api_key
)


async def generate_reply(
    message: str,
    conversation_history: list[dict[str, str]] | None = None
) -> str:

    messages = [
        {
            "role": "system",
            "content": "You are MindMesh's helpful AI teammate. Give clear, accurate and useful answers."
        }
    ]

    # Add previous conversation
    for item in conversation_history or []:
        role = item.get("role", "")
        content = item.get("content", "")

        if role in ["user", "assistant"] and content:
            messages.append({
                "role": role,
                "content": content
            })

    # Add current message
    messages.append({
        "role": "user",
        "content": message
    })

    start_time = time.perf_counter()

    response = await client.chat.completions.create(
        model="openai/gpt-oss-20b",
        messages=messages,
        temperature=0.3,
        max_tokens=1024
    )

    end_time = time.perf_counter()

    print(f"Groq API Time: {end_time - start_time:.2f} seconds")

    message = response.choices[0].message

    if message.tool_calls:
        return {
            "type": "tool_call",
            "tool_calls": [
                {
                    "id": tool.id,
                    "name": tool.function.name,
                    "arguments": tool.function.arguments
                }
                for tool in message.tool_calls
            ]
        }

    return {
        "type": "text",
        "content": message.content or "Sorry, I couldn't generate a response."
    }