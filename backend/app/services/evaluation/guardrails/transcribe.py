from openai import OpenAI, AsyncOpenAI
import asyncio
import os
from dotenv import load_dotenv
load_dotenv()

# Sync client for speechToText (called via asyncio.to_thread)
_openai_client = OpenAI(api_key=os.getenv("OPENAI_API_KEY", "").strip())

# Async client for annotation
_async_client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY", "").strip())

# Annotation prompt — includes instruction to handle partial transcripts so
# chunked annotation works correctly even without full call context.
ANNOTATION_SYSTEM_PROMPT = (
    "You are processing a raw call centre transcript from a speech-to-text engine. "
    "Do the following in a single pass:\n\n"
    "1. CORRECT transcription errors: Fix only obvious speech-to-text mistakes where "
    "the intended word is clear from context (e.g. 'cost' -> 'cause', misheard words). "
    "Do NOT rephrase, reword, or improve the language — only fix clear transcription mistakes.\n\n"
    "2. ANNOTATE speakers: Label each line with either 'Agent:' or 'Customer:' based on context. "
    "Call centre agents typically greet, ask verification questions, and provide solutions. "
    "Customers describe problems and ask questions. "
    "This may be a partial excerpt — annotate what you can see.\n\n"
    "Return ONLY the corrected, annotated transcript. "
    "No explanations, no preamble, and no markdown formatting or code fences."
)

# Maximum characters per annotation chunk.
# Smaller chunks = more parallel calls = faster total annotation.
# A 25-min call transcript is ~8000-10000 chars → 4 chunks at 2500 chars each,
# all annotated simultaneously. Each chunk completes in ~8-10s vs ~25s for 5000-char chunks.
ANNOTATION_CHUNK_CHARS = 2500


def speechToText(audioPath: str) -> str:
    """
    Convert audio file to raw transcript text via Whisper API.
    Synchronous — intended to be called via asyncio.to_thread.
    """
    with open(audioPath, "rb") as audio_file:
        transcript = _openai_client.audio.transcriptions.create(
            model="whisper-1",
            file=audio_file,
        )
    return transcript.text


async def _annotate_chunk(chunk: str) -> str:
    """Annotate a single chunk of raw transcript text. Fully async."""
    response = await _async_client.chat.completions.create(
        model="gpt-4o-mini",
        max_tokens=2000,
        messages=[
            {"role": "system", "content": ANNOTATION_SYSTEM_PROMPT},
            {"role": "user", "content": chunk},
        ],
    )
    result = response.choices[0].message.content.strip()
    if result.startswith("```"):
        lines = result.split("\n")
        result = "\n".join(lines[1:-1]).strip()
    return result


async def annotateTranscriptAsync(raw_text: str) -> str:
    """
    Annotate a raw Whisper transcript with Agent:/Customer: speaker labels.

    For long transcripts, splits into chunks and annotates in parallel to avoid
    the single large GPT-4o-mini call that was taking 60+ seconds on 25-min calls.
    Chunks are split on sentence boundaries to avoid cutting mid-sentence.

    Args:
        raw_text: Raw transcript string from speechToText.

    Returns:
        Annotated transcript string with Agent:/Customer: prefixes.
    """
    if len(raw_text) <= ANNOTATION_CHUNK_CHARS:
        # Short transcript — single call, no chunking needed
        return await _annotate_chunk(raw_text)

    # Split into chunks on sentence boundaries ('. ' or '\n')
    # to avoid cutting a sentence in half between chunks.
    chunks = []
    remaining = raw_text
    while len(remaining) > ANNOTATION_CHUNK_CHARS:
        # Find last sentence boundary before the chunk limit
        split_at = remaining.rfind('. ', 0, ANNOTATION_CHUNK_CHARS)
        if split_at == -1:
            split_at = remaining.rfind('\n', 0, ANNOTATION_CHUNK_CHARS)
        if split_at == -1:
            split_at = ANNOTATION_CHUNK_CHARS
        else:
            split_at += 1  # include the period/newline in this chunk
        chunks.append(remaining[:split_at].strip())
        remaining = remaining[split_at:].strip()
    if remaining:
        chunks.append(remaining)

    # Annotate all chunks in parallel
    annotated_chunks = await asyncio.gather(
        *[_annotate_chunk(chunk) for chunk in chunks]
    )
    return "\n".join(annotated_chunks)


def rawTextToAnnotatedScript(filepath: str) -> None:
    """
    Legacy file-based annotation — kept for backward compatibility.
    Reads raw text from filepath, annotates, writes result back in place.

    Prefer annotateTranscriptAsync() for new code.
    """
    with open(filepath, "r") as f:
        raw_text = f.read()

    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    client = OpenAI(api_key=api_key)

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content": ANNOTATION_SYSTEM_PROMPT},
            {"role": "user", "content": raw_text},
        ],
    )

    result = response.choices[0].message.content.strip()

    if result.startswith("```"):
        lines = result.split("\n")
        result = "\n".join(lines[1:-1]).strip()

    with open(filepath, "w") as f:
        f.write(result)