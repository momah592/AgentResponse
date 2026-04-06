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
from app.services.evaluation.guardrails.transcribe import speechToText

# Files still above this after compression will be split into chunks.

# 24MB leaves 1MB headroom below Whisper's 25MB hard limit.

WHISPER_SAFE_MB = 24
# Each audio chunk will be at most this many seconds long.

# At 64kbps mono, 20 minutes = ~10MB — well within Whisper's limit.

CHUNK_DURATION_SECONDS = 20 * 60  # 20 minutes
# Overlap between consecutive chunks in seconds.

# Prevents a sentence being cut mid-word at chunk boundaries.

OVERLAP_SECONDS = 10
# ffmpeg output settings — mono 64kbps MP3, 16kHz sample rate (Whisper optimal).

FFMPEG_COMPRESS_ARGS = ["-ac", "1", "-b:a", "64k", "-ar", "16000"]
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
                "-y",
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

    Hint: Use _get_duration_seconds() to get total duration.
    The start time for chunk i is: max(0, i * (CHUNK_DURATION_SECONDS - OVERLAP_SECONDS))
    Use _run_ffmpeg() with -ss <start> -t CHUNK_DURATION_SECONDS to cut each segment,
    plus FFMPEG_COMPRESS_ARGS so all segments have a consistent output format.
    Name each file using: f"{prefix}_chunk_{currentSeg:03d}.mp3"
    """
    duration = _get_duration_seconds(input_path)
    step = CHUNK_DURATION_SECONDS - OVERLAP_SECONDS
    num_chunks = math.ceil(duration / step)
    prefix = str(uuid.uuid4())
    segments = []

    for currentSeg in range(num_chunks):

        start = currentSeg * step
        if start < 0:
            start = 0

        filename = f"{prefix}_chunk_{currentSeg:03d}.mp3"
        output_path = os.path.abspath(os.path.join(output_dir, filename))

        try:
            _run_ffmpeg(
                [
                    "-y",                      # overwrite if exists
                    "-ss", str(start),         # start time
                    "-t", str(CHUNK_DURATION_SECONDS),  # duration of chunk
                    "-i", input_path,          # input file
                    *FFMPEG_COMPRESS_ARGS,    # ensure consistent format
                    output_path
                ]
            )
        except Exception as e:
            raise RuntimeError(
                f"ffmpeg failed on chunk {currentSeg}:\n{str(e)}"
            )

        segments.append(output_path)

    return segments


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
        await asyncio.to_thread(compress_audio, audio_path, compressed_path)

        file_size_mb = os.path.getsize(compressed_path) / (1024 * 1024)

        if file_size_mb <= WHISPER_SAFE_MB:
            result = await asyncio.to_thread(speechToText, compressed_path)
            return result

        segments = await asyncio.to_thread(split_audio, compressed_path, tmp_dir)

        try:
            tasks = [ asyncio.to_thread(speechToText, seg) for seg in segments]
            transcripts = await asyncio.gather(*tasks)
            return stitch_transcripts(transcripts)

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