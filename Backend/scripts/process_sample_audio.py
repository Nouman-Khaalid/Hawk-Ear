#!/usr/bin/env python3
"""
Hawk-Ear Sample Audio Processing
=================================
Process a sample audio file through the diarization pipeline.

Usage:
    python Backend/scripts/process_sample_audio.py [audio_file.wav]

If no audio file is provided, creates a synthetic test audio.
"""

import sys
import os
import json
import time
import wave
import struct
import tempfile
import random
from pathlib import Path
from datetime import datetime

# Add backend to path
SCRIPT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = SCRIPT_DIR.parent
sys.path.insert(0, str(BACKEND_DIR))


def create_test_audio(duration: float = 5.0, sample_rate: int = 16000) -> str:
    """
    Create a synthetic test audio file.

    Args:
        duration: Audio duration in seconds
        sample_rate: Sample rate in Hz

    Returns:
        Path to created audio file
    """
    num_samples = int(sample_rate * duration)

    # Create temp file
    temp_dir = BACKEND_DIR / "tests" / "fixtures"
    temp_dir.mkdir(parents=True, exist_ok=True)

    audio_path = temp_dir / "test_audio.wav"

    with wave.open(str(audio_path), "wb") as wav_file:
        wav_file.setnchannels(1)  # Mono
        wav_file.setsampwidth(2)  # 16-bit
        wav_file.setframerate(sample_rate)

        # Generate audio with varying patterns to simulate speech
        for i in range(num_samples):
            t = i / sample_rate

            # Vary amplitude to simulate different speakers/segments
            if t < duration * 0.3:
                # First "speaker"
                amplitude = 2500 + random.uniform(-500, 500)
                freq = 200
            elif t < duration * 0.6:
                # Second "speaker"
                amplitude = 3500 + random.uniform(-500, 500)
                freq = 300
            else:
                # Third "speaker"
                amplitude = 2000 + random.uniform(-500, 500)
                freq = 250

            # Add some speech-like variation
            import math
            sample = int(amplitude * math.sin(2 * math.pi * freq * t))
            sample += int(random.uniform(-500, 500))  # Add noise
            sample = max(-32767, min(32767, sample))

            wav_file.writeframes(struct.pack("<h", sample))

    return str(audio_path)


def process_audio(audio_path: str) -> dict:
    """
    Process audio file through diarization pipeline.

    Args:
        audio_path: Path to audio file

    Returns:
        Diarization result dictionary
    """
    from app.services.diarization import DiarizationService

    # Find model
    model_dir = BACKEND_DIR / "models" / "diarization"
    ckpt_files = list(model_dir.glob("*.ckpt")) if model_dir.exists() else []

    if not ckpt_files:
        raise FileNotFoundError(f"No model checkpoint found in {model_dir}")

    model_path = str(ckpt_files[0])

    # Initialize and load service
    print("Initializing service...")
    service = DiarizationService(model_path=model_path)

    print("Loading model...")
    service.load_model()

    # Process audio
    print(f"Processing: {audio_path}")
    start_time = time.time()

    result = service.process_audio(
        audio_path,
        audio_id=f"sample_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
    )

    total_time = time.time() - start_time
    print(f"Total processing time: {total_time:.2f}s")

    # Cleanup
    service.unload_model()

    return result


def print_result(result: dict):
    """Pretty print diarization result."""
    print("\n" + "=" * 60)
    print("  DIARIZATION RESULT")
    print("=" * 60)

    print(f"\n  Audio ID:      {result['audio_id']}")
    print(f"  Timestamp:     {result['timestamp']}")
    print(f"  Duration:      {result['duration']:.2f} seconds")
    print(f"  Speakers:      {result['num_speakers']}")
    print(f"  Segments:      {len(result['segments'])}")
    print(f"  Transitions:   {len(result['speaker_transitions'])}")

    print("\n" + "-" * 40)
    print("  SEGMENTS")
    print("-" * 40)

    for i, seg in enumerate(result['segments'][:10]):  # Show first 10
        print(f"  [{i+1}] {seg['speaker_id']}: "
              f"{seg['start_time']:.2f}s - {seg['end_time']:.2f}s "
              f"({seg['speech_type']}, conf={seg['confidence']:.2f})")

    if len(result['segments']) > 10:
        print(f"  ... and {len(result['segments']) - 10} more segments")

    if result['speaker_transitions']:
        print("\n" + "-" * 40)
        print("  SPEAKER TRANSITIONS")
        print("-" * 40)

        for trans in result['speaker_transitions'][:5]:
            print(f"  {trans['timestamp']:.2f}s: "
                  f"{trans['from_speaker']} -> {trans['to_speaker']} "
                  f"({trans['transition_type']})")

        if len(result['speaker_transitions']) > 5:
            print(f"  ... and {len(result['speaker_transitions']) - 5} more transitions")

    print("\n" + "-" * 40)
    print("  METADATA")
    print("-" * 40)
    print(f"  Processing Time: {result['metadata']['processing_time_ms']}ms")
    print(f"  Model Version:   {result['metadata']['model_version']}")
    print(f"  DER Estimate:    {result['metadata']['der_estimate']*100:.2f}%")

    print("\n" + "=" * 60 + "\n")


def save_result(result: dict, output_path: str):
    """Save result to JSON file."""
    with open(output_path, "w") as f:
        json.dump(result, f, indent=2)
    print(f"Result saved to: {output_path}")


def main():
    """Main entry point."""
    print("\n" + "=" * 60)
    print("  HAWK-EAR SAMPLE AUDIO PROCESSOR")
    print("=" * 60 + "\n")

    # Determine audio file
    if len(sys.argv) > 1:
        audio_path = sys.argv[1]
        if not Path(audio_path).exists():
            print(f"ERROR: Audio file not found: {audio_path}")
            return 1
        print(f"Using provided audio: {audio_path}")
    else:
        print("No audio file provided. Creating synthetic test audio...")
        audio_path = create_test_audio(duration=10.0)
        print(f"Created: {audio_path}")

    # Process audio
    try:
        result = process_audio(audio_path)

        # Display result
        print_result(result)

        # Save result
        output_dir = BACKEND_DIR / "tests" / "fixtures"
        output_dir.mkdir(parents=True, exist_ok=True)
        output_path = output_dir / "sample_result.json"
        save_result(result, str(output_path))

        # Check performance
        processing_time = result['metadata']['processing_time_ms']
        if processing_time < 2000:
            print(f"LATENCY CHECK: PASSED ({processing_time}ms < 2000ms)")
        else:
            print(f"LATENCY CHECK: WARNING ({processing_time}ms >= 2000ms)")

        print("\nSAMPLE PROCESSING: COMPLETE")
        return 0

    except ImportError as e:
        print(f"\nERROR: Missing dependencies: {e}")
        print("Please install: pip install -r requirements.txt")
        return 1

    except Exception as e:
        print(f"\nERROR: Processing failed: {e}")

        if "401" in str(e) or "auth" in str(e).lower():
            print("\nHINT: HuggingFace authentication may be required.")
            print("Set HF_AUTH_TOKEN environment variable")

        return 1


if __name__ == "__main__":
    sys.exit(main())
