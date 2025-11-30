"""
Generate Sample Audio for Testing
==================================
Creates synthetic test audio files for segmentation testing.

Author: Muhammad Nouman (FA22-BDS-028)
"""

import sys
from pathlib import Path

# Add backend to path
backend_root = Path(__file__).parent.parent
sys.path.insert(0, str(backend_root))

import numpy as np
import soundfile as sf
from app.utils.logger import setup_logger

logger = setup_logger("generate-audio", level="INFO")


def generate_sine_wave(frequency: float, duration: float, sample_rate: int = 16000) -> np.ndarray:
    """Generate a sine wave."""
    t = np.linspace(0, duration, int(sample_rate * duration), False)
    return np.sin(2 * np.pi * frequency * t)


def generate_speech_like_audio(duration: float, pitch: float, sample_rate: int = 16000) -> np.ndarray:
    """
    Generate speech-like audio with harmonics.
    
    Args:
        duration: Duration in seconds
        pitch: Fundamental frequency in Hz (85-180 for male, 165-255 for female)
        sample_rate: Sample rate
    """
    t = np.linspace(0, duration, int(sample_rate * duration), False)
    
    # Fundamental frequency
    audio = 0.5 * np.sin(2 * np.pi * pitch * t)
    
    # Add harmonics (typical for human voice)
    audio += 0.3 * np.sin(2 * np.pi * pitch * 2 * t)
    audio += 0.2 * np.sin(2 * np.pi * pitch * 3 * t)
    audio += 0.1 * np.sin(2 * np.pi * pitch * 4 * t)
    
    # Add slight amplitude modulation (simulates speech variations)
    modulation = 1 + 0.3 * np.sin(2 * np.pi * 4 * t)
    audio = audio * modulation
    
    # Normalize
    audio = audio / np.max(np.abs(audio))
    
    return audio


def generate_music_like_audio(duration: float, sample_rate: int = 16000) -> np.ndarray:
    """Generate music-like audio with multiple frequencies."""
    t = np.linspace(0, duration, int(sample_rate * duration), False)
    
    # Musical chord (C major)
    c_note = np.sin(2 * np.pi * 261.63 * t)  # C4
    e_note = np.sin(2 * np.pi * 329.63 * t)  # E4
    g_note = np.sin(2 * np.pi * 392.00 * t)  # G4
    
    audio = (c_note + e_note + g_note) / 3
    
    # Add rhythm
    rhythm = np.ones_like(t)
    for i in range(0, int(duration * 2)):
        start = i * sample_rate // 2
        end = start + sample_rate // 4
        if i % 2 == 0:
            rhythm[start:end] = 0.5
    
    audio = audio * rhythm
    
    # Normalize
    audio = audio / np.max(np.abs(audio))
    
    return audio


def generate_noise(duration: float, sample_rate: int = 16000) -> np.ndarray:
    """Generate white noise."""
    audio = np.random.normal(0, 0.1, int(sample_rate * duration))
    return audio


def generate_silence(duration: float, sample_rate: int = 16000) -> np.ndarray:
    """Generate silence."""
    return np.zeros(int(sample_rate * duration))


def create_test_audio(output_path: Path, sample_rate: int = 16000):
    """Create a test audio file with different segments."""
    
    logger.info(f"Creating test audio: {output_path.name}")
    
    segments = []
    
    # Male speech (3 seconds)
    logger.info("Adding male speech segment...")
    male_speech = generate_speech_like_audio(3.0, pitch=120, sample_rate=sample_rate)
    segments.append(male_speech)
    
    # Silence (0.5 seconds)
    logger.info("Adding silence...")
    silence = generate_silence(0.5, sample_rate)
    segments.append(silence)
    
    # Female speech (3 seconds)
    logger.info("Adding female speech segment...")
    female_speech = generate_speech_like_audio(3.0, pitch=220, sample_rate=sample_rate)
    segments.append(female_speech)
    
    # Silence (0.5 seconds)
    segments.append(generate_silence(0.5, sample_rate))
    
    # Music (2 seconds)
    logger.info("Adding music segment...")
    music = generate_music_like_audio(2.0, sample_rate)
    segments.append(music)
    
    # Noise (1 second)
    logger.info("Adding noise segment...")
    noise = generate_noise(1.0, sample_rate)
    segments.append(noise)
    
    # Silence (0.5 seconds)
    segments.append(generate_silence(0.5, sample_rate))
    
    # Combine all segments
    audio = np.concatenate(segments)
    
    # Ensure proper amplitude
    audio = audio * 0.8
    
    # Save audio file
    output_path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(output_path, audio, sample_rate)
    
    duration = len(audio) / sample_rate
    logger.info(f"[OK] Test audio created: {output_path}")
    logger.info(f"  Duration: {duration:.2f}s")
    logger.info(f"  Sample Rate: {sample_rate} Hz")
    logger.info(f"  Segments: Male speech, Silence, Female speech, Silence, Music, Noise, Silence")
    
    return output_path


def main():
    """Generate test audio files."""
    backend_root = Path(__file__).parent.parent
    
    print("="*80)
    print(" Hawk-Ear Test Audio Generator")
    print("="*80)
    print()
    
    # Create test audio
    output_path = backend_root / "tests" / "fixtures" / "sample_audio.wav"
    create_test_audio(output_path)
    
    print()
    print("[OK] Test audio generation complete!")
    print(f"\nGenerated files:")
    print(f"  - {output_path}")
    print()
    print("Next steps:")
    print("  1. Run: python Backend/scripts/test_segmentation.py")
    print("  2. Run: python Backend/scripts/benchmark_segmentation.py")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n[WARN] Generation interrupted")
    except Exception as e:
        logger.error(f"Generation failed: {str(e)}", exc_info=True)
        print(f"\n[FAIL] ERROR: {str(e)}")
