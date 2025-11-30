#!/usr/bin/env python3
"""
Hawk-Ear Performance Benchmark
===============================
Benchmark the diarization service for latency and throughput.

Run with: python Backend/scripts/benchmark_performance.py
"""

import sys
import os
import time
import wave
import struct
import random
import statistics
import tempfile
from pathlib import Path
from typing import List, Dict, Any
from dataclasses import dataclass

# Add backend to path
SCRIPT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = SCRIPT_DIR.parent
sys.path.insert(0, str(BACKEND_DIR))


@dataclass
class BenchmarkResult:
    """Benchmark result data."""
    test_name: str
    audio_duration: float
    processing_time_ms: float
    num_segments: int
    num_speakers: int
    success: bool
    error: str = ""


def create_benchmark_audio(duration: float, sample_rate: int = 16000) -> str:
    """Create benchmark audio file."""
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        temp_path = f.name

    num_samples = int(sample_rate * duration)

    with wave.open(temp_path, "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)

        for i in range(num_samples):
            t = i / sample_rate
            # Simulate speech patterns
            amplitude = 2000 + 1000 * (i % (sample_rate * 2)) / (sample_rate * 2)
            sample = int(random.uniform(-amplitude, amplitude))
            wav_file.writeframes(struct.pack("<h", sample))

    return temp_path


def run_benchmark(
    service,
    audio_path: str,
    test_name: str,
    audio_duration: float
) -> BenchmarkResult:
    """Run a single benchmark test."""
    try:
        start_time = time.time()
        result = service.process_audio(audio_path)
        processing_time = (time.time() - start_time) * 1000

        return BenchmarkResult(
            test_name=test_name,
            audio_duration=audio_duration,
            processing_time_ms=processing_time,
            num_segments=len(result['segments']),
            num_speakers=result['num_speakers'],
            success=True
        )
    except Exception as e:
        return BenchmarkResult(
            test_name=test_name,
            audio_duration=audio_duration,
            processing_time_ms=0,
            num_segments=0,
            num_speakers=0,
            success=False,
            error=str(e)
        )


def print_benchmark_header():
    """Print benchmark header."""
    print("\n" + "=" * 70)
    print("  HAWK-EAR PERFORMANCE BENCHMARK")
    print("  Testing: Latency, Throughput, Memory")
    print("=" * 70 + "\n")


def print_result_table(results: List[BenchmarkResult]):
    """Print benchmark results as a table."""
    print("\n" + "-" * 70)
    print(f"{'Test Name':<20} {'Duration':<10} {'Time (ms)':<12} "
          f"{'Segments':<10} {'Speakers':<10} {'Status':<8}")
    print("-" * 70)

    for r in results:
        status = "PASS" if r.success else "FAIL"
        print(f"{r.test_name:<20} {r.audio_duration:<10.1f} "
              f"{r.processing_time_ms:<12.2f} {r.num_segments:<10} "
              f"{r.num_speakers:<10} {status:<8}")

    print("-" * 70)


def print_statistics(results: List[BenchmarkResult]):
    """Print statistical summary."""
    successful = [r for r in results if r.success]

    if not successful:
        print("\nNo successful results to analyze.")
        return

    times = [r.processing_time_ms for r in successful]
    durations = [r.audio_duration for r in successful]

    print("\n" + "-" * 40)
    print("  STATISTICS")
    print("-" * 40)
    print(f"  Total Tests:        {len(results)}")
    print(f"  Successful:         {len(successful)}")
    print(f"  Failed:             {len(results) - len(successful)}")
    print()
    print(f"  Min Processing:     {min(times):.2f} ms")
    print(f"  Max Processing:     {max(times):.2f} ms")
    print(f"  Mean Processing:    {statistics.mean(times):.2f} ms")
    print(f"  Median Processing:  {statistics.median(times):.2f} ms")

    if len(times) > 1:
        print(f"  Std Dev:            {statistics.stdev(times):.2f} ms")

    # Real-time factor (RTF)
    rtf_values = [t / (d * 1000) for t, d in zip(times, durations)]
    mean_rtf = statistics.mean(rtf_values)
    print()
    print(f"  Real-Time Factor:   {mean_rtf:.4f}")
    print(f"  (RTF < 1.0 means faster than real-time)")


def check_latency_requirement(results: List[BenchmarkResult]):
    """Check if latency requirement (<2s) is met."""
    print("\n" + "-" * 40)
    print("  LATENCY REQUIREMENT CHECK")
    print("-" * 40)

    requirement_ms = 2000  # 2 seconds

    successful = [r for r in results if r.success]
    passed = [r for r in successful if r.processing_time_ms < requirement_ms]

    print(f"  Requirement:        < {requirement_ms} ms")
    print(f"  Tests Passed:       {len(passed)} / {len(successful)}")

    if len(passed) == len(successful) and successful:
        print("  Status:             PASSED")
        return True
    else:
        print("  Status:             FAILED")
        for r in successful:
            if r.processing_time_ms >= requirement_ms:
                print(f"    - {r.test_name}: {r.processing_time_ms:.2f}ms (exceeded)")
        return False


def run_all_benchmarks():
    """Run all benchmark tests."""
    print_benchmark_header()

    # Import service
    print("[1/3] Importing DiarizationService...")
    try:
        from app.services.diarization import DiarizationService
        print("      OK")
    except ImportError as e:
        print(f"      FAIL: {e}")
        return 1

    # Initialize service
    print("\n[2/3] Initializing and loading model...")
    try:
        model_dir = BACKEND_DIR / "models" / "diarization"
        ckpt_files = list(model_dir.glob("*.ckpt")) if model_dir.exists() else []

        if not ckpt_files:
            print("      FAIL: No model checkpoint found")
            return 1

        service = DiarizationService(model_path=str(ckpt_files[0]))
        service.load_model()

        if not service.is_loaded:
            print("      FAIL: Model not loaded")
            return 1

        print("      OK")

    except Exception as e:
        print(f"      FAIL: {e}")
        return 1

    # Run benchmarks
    print("\n[3/3] Running benchmarks...")
    print()

    results: List[BenchmarkResult] = []
    test_configs = [
        ("short_1s", 1.0),
        ("short_2s", 2.0),
        ("standard_5s", 5.0),
        ("standard_10s", 10.0),
        ("medium_30s", 30.0),
        ("long_60s", 60.0),
    ]

    audio_files = []

    try:
        for test_name, duration in test_configs:
            print(f"  Running: {test_name} ({duration}s audio)...", end=" ", flush=True)

            # Create audio
            audio_path = create_benchmark_audio(duration)
            audio_files.append(audio_path)

            # Run benchmark
            result = run_benchmark(service, audio_path, test_name, duration)
            results.append(result)

            if result.success:
                print(f"OK ({result.processing_time_ms:.0f}ms)")
            else:
                print(f"FAIL ({result.error[:30]}...)")

        # Print results
        print_result_table(results)
        print_statistics(results)
        passed = check_latency_requirement(results)

        # Cleanup
        service.unload_model()

        print("\n" + "=" * 70)
        print("  BENCHMARK COMPLETE")
        print("=" * 70 + "\n")

        return 0 if passed else 1

    finally:
        # Cleanup audio files
        for path in audio_files:
            try:
                os.unlink(path)
            except Exception:
                pass


def main():
    """Main entry point."""
    try:
        return run_all_benchmarks()
    except KeyboardInterrupt:
        print("\n\nBenchmark interrupted.")
        return 1
    except Exception as e:
        print(f"\n\nBenchmark failed: {e}")
        return 1


if __name__ == "__main__":
    sys.exit(main())
