"""
Audio Pre-Processor
Handles compression and chunking of audio files before Whisper transcription.
This module is the single point of contact for all audio file manipulation —
calls.py should only call transcribe_audio() and nothing else.
Pipeline:
1. Compress uploaded file to mono 64kbps MP3 (always — normalises all inputs)
2. If compressed file is still > 24MB, split into fixed-duration segments
3. Send all segments to Whisper in parallel
4. Stitch transcripts back together
5. Return single transcript string (identical format to speechToText output)
Dependencies:
- ffmpeg is installed in the Docker image (see backend/Dockerfile)
- openai Whisper API (reuses existing OPENAI_API_KEY from environment)
Why compress first:
- Whisper hard limit is 25MB. Call recordings at high bitrate easily exceed this.
- A 25-min call at 128kbps stereo = ~60MB. At 64kbps mono = ~12MB.
- Compression takes 2-4s locally; eliminates chunking for most real call lengths.
- Transcription quality is unaffected — speech intelligibility does not
improve above 64kbps mono for telephony audio.
Chunking threshold:
- Only files still > 24MB after compression reach the chunking path.
- At 64kbps mono, 24MB = approximately 50 minutes of audio.
- Realistic call centre calls (5-20 min) never reach this path after compression.
- The path exists for correctness, not because it will be exercised in demos.
"""
import asyncio
import math
import os
import subprocess
import uuid
from pathlib import Path
from openai import AsyncOpenAI
import os

# Dedicated async Whisper client for parallel transcription.
# Using AsyncOpenAI directly (not the sync client via to_thread) is critical —
# the sync client serialises concurrent requests through its connection pool,
# which defeats the purpose of parallel chunk transcription.
_whisper_client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY", "").strip())


async def _whisper_transcribe(audio_path: str) -> str:
    """Transcribe a single audio segment via Whisper API. Fully async."""
    with open(audio_path, "rb") as f:
        transcript = await _whisper_client.audio.transcriptions.create(
            model="whisper-1",
            file=f,
        )
    return transcript.text

# Files still above this after compression will be split into chunks.

# 24MB leaves 1MB headroom below Whisper's 25MB hard limit.

WHISPER_SAFE_MB = 24

# Audio is always split into chunks for parallel Whisper transcription.
# Smaller chunks = more parallelism = faster total transcription.
# 5 minutes at 64kbps mono ≈ 2.4MB — well within Whisper's 25MB limit.
# A 25-minute call produces 5 chunks, all transcribed simultaneously.
CHUNK_DURATION_SECONDS = 5 * 60  # 5 minutes

# Overlap between consecutive chunks in seconds.
# Prevents a sentence being cut mid-word at chunk boundaries.
OVERLAP_SECONDS = 10
# ffmpeg output settings — mono 64kbps MP3, 16kHz sample rate (Whisper optimal).
# -threads 0 tells ffmpeg to use all available CPU cores for encoding.
FFMPEG_COMPRESS_ARGS = ["-ac", "1", "-b:a", "64k", "-ar", "16000", "-threads", "0"]
def _run_ffmpeg(args: list[str]) -> None:
    """
    Run an ffmpeg command. Raises RuntimeError on non-zero exit.
    stderr is suppressed unless the command fails.
    """
    result = subprocess.run(
        ["ffmpeg", "-y", *args],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
    )
    if result.returncode != 0:
        raise RuntimeError(
            f"ffmpeg failed (exit {result.returncode}):\n"
            + result.stderr.decode("utf-8", errors="replace")
        )
    
def _get_duration_seconds(file_path: str) -> float:
    """
    Return audio duration in seconds using ffprobe.
    Raises RuntimeError if ffprobe is unavailable or the file is unreadable.
    """
    result = subprocess.run(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            file_path,
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    if result.returncode != 0:
        raise RuntimeError(
        f"ffprobe failed on {file_path}:\n"
        + result.stderr.decode("utf-8", errors="replace")
        )
    return float(result.stdout.strip())

def compress_audio(input_path: str, output_path: str) -> None:
    """
    Compress audio to mono 64kbps MP3 at 16kHz using ffmpeg.
    Overwrites output_path if it already exists.

    Args:
        input_path:  Path to the original uploaded audio file.
        output_path: Path to write the compressed MP3.

    Raises:
        RuntimeError: If ffmpeg fails or the file cannot be read.

    Hint: Use _run_ffmpeg() with the -i flag for input and FFMPEG_COMPRESS_ARGS
    for the output settings, followed by output_path.
    """
    try:
        _run_ffmpeg(
            [
                "-i", input_path,
                *FFMPEG_COMPRESS_ARGS,
                output_path
            ]
        )
    except Exception as e:
        raise RuntimeError(
            f"ffmpeg failed to compress {input_path}:\n{str(e)}"
        )


def split_audio(input_path: str, output_dir: str) -> list[str]:
    """
    Split audio into fixed-duration segments with overlap.

    Segments are named <uuid>_chunk_000.mp3, <uuid>_chunk_001.mp3, etc.
    Returns a list of absolute paths in order (first segment first).

    The overlap means the last OVERLAP_SECONDS of chunk N are also the
    first OVERLAP_SECONDS of chunk N+1. This prevents sentences being cut
    at chunk boundaries. stitch_transcripts() handles the minor duplication.

    Args:
        input_path: Path to the (already compressed) audio file.
        output_dir: Directory in which to write segment files.

    Returns:
        Ordered list of segment file paths.
    """
    from concurrent.futures import ThreadPoolExecutor, as_completed

    duration = _get_duration_seconds(input_path)
    step = CHUNK_DURATION_SECONDS - OVERLAP_SECONDS
    num_chunks = math.ceil(duration / step)
    prefix = str(uuid.uuid4())

    def _make_chunk(currentSeg: int) -> tuple[int, str]:
        start = currentSeg * step
        if start < 0:
            start = 0
        filename = f"{prefix}_chunk_{currentSeg:03d}.mp3"
        output_path = os.path.abspath(os.path.join(output_dir, filename))
        _run_ffmpeg([
            "-i", input_path,
            "-ss", str(start),
            "-t", str(CHUNK_DURATION_SECONDS),
            *FFMPEG_COMPRESS_ARGS,
            output_path,
        ])
        return currentSeg, output_path

    # Run all ffmpeg chunk processes in parallel using a thread pool.
    # Each ffmpeg call is CPU-bound (re-encoding) so threads are appropriate here.
    results: dict[int, str] = {}
    with ThreadPoolExecutor(max_workers=num_chunks) as executor:
        futures = {executor.submit(_make_chunk, i): i for i in range(num_chunks)}
        for future in as_completed(futures):
            idx, path = future.result()  # raises if ffmpeg failed
            results[idx] = path

    # Return segments in order regardless of completion order
    return [results[i] for i in range(num_chunks)]


def stitch_transcripts(transcripts: list[str]) -> str:
    """
    Join transcripts from consecutive audio chunks into a single string.

    For a single transcript, return it unchanged.
    For multiple transcripts, join them so the result reads as one continuous
    transcript. The OVERLAP_SECONDS between chunks means there may be a small
    amount of duplicated text at boundaries — this is acceptable since the LLM
    guardrails are robust to minor repetition.

    Args:
        transcripts: Ordered list of raw transcript strings from Whisper.

    Returns:
        Single combined transcript string.
    """
    if len(transcripts) == 1:
        return transcripts[0]
    
    transcripts_with_text = [transcript for transcript in transcripts if transcript.strip()]

    return "\n".join(transcripts_with_text)


async def transcribe_audio(audio_path: str) -> str:
    """
    Full transcription pipeline: compress → chunk if needed → Whisper → stitch.

    This is the only function calls.py should call. Everything else in this
    module is an implementation detail.

    Args:
        audio_path: Path to the uploaded audio file (any format, any size).

    Returns:
        Raw transcript string (not yet speaker-annotated — identical format
        to what speechToText() returns today).

    Raises:
        RuntimeError: If ffmpeg/ffprobe are unavailable.
        Exception:    If Whisper transcription fails on any segment.
    """
    tmp_dir = Path(audio_path).parent
    compressed_path = str(tmp_dir / f"{uuid.uuid4()}_compressed.mp3")

    try:
        # Stage 1: Compress — normalise bitrate/channels regardless of source quality.
        await asyncio.to_thread(compress_audio, audio_path, compressed_path)

        file_size_mb = os.path.getsize(compressed_path) / (1024 * 1024)

        # Stage 2a: Small files — single Whisper call, no chunking overhead.
        # Chunking adds ffmpeg splitting + multiple API round trips which costs
        # more than it saves for short calls. Threshold: 10MB compressed ≈ 20 minutes.
        if file_size_mb <= 10:
            return await _whisper_transcribe(compressed_path)

        # Stage 2b: Large files — split into chunks and transcribe in parallel.
        # Whisper API latency scales with audio duration, so 5 parallel 5-minute
        # chunks finish in ~15s vs ~75s for one 25-minute call sent sequentially.
        # Each chunk is sent to Whisper as soon as ffmpeg finishes writing it,
        # overlapping encoding with API calls.
        duration = await asyncio.to_thread(_get_duration_seconds, compressed_path)
        step = CHUNK_DURATION_SECONDS - OVERLAP_SECONDS
        num_chunks = math.ceil(duration / step)
        prefix = str(uuid.uuid4())
        segments = []

        async def _split_and_transcribe(idx: int) -> str:
            """Write one chunk then immediately transcribe it."""
            start = idx * step
            seg_path = os.path.join(
                str(tmp_dir), f"{prefix}_chunk_{idx:03d}.mp3"
            )
            await asyncio.to_thread(
                _run_ffmpeg,
                [
                    "-i", compressed_path,
                    "-ss", str(start),
                    "-t", str(CHUNK_DURATION_SECONDS),
                    *FFMPEG_COMPRESS_ARGS,
                    seg_path,
                ],
            )
            segments.append(seg_path)
            return await _whisper_transcribe(seg_path)

        try:
            ordered_transcripts = await asyncio.gather(
                *[_split_and_transcribe(i) for i in range(num_chunks)]
            )
            return stitch_transcripts(list(ordered_transcripts))
        finally:
            for seg in segments:
                try:
                    os.unlink(seg)
                except OSError:
                    pass

    finally:
        try:
            os.unlink(compressed_path)
        except OSError:
            pass