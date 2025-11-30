"""
Benchmark Script for Hawk-Ear Segmentation Service
==================================================
Module 2: Performance Benchmarking

This script benchmarks the segmentation service performance.

Author: Muhammad Nouman (FA22-BDS-028)
Project: Hawk-Ear FYP - COMSATS University Islamabad
"""

import sys
import time
import json
from pathlib import Path
from typing import List, Dict, Any
import statistics

# Add backend to path
backend_root = Path(__file__).parent.parent
sys.path.insert(0, str(backend_root))

from app.utils.logger import setup_logger
from app.services.segmentation import SegmentationService, create_segmentation_service

# Setup logging
logger = setup_logger("benchmark-segmentation", level="INFO")


def print_separator(title: str = ""):
    """Print a visual separator."""
    if title:
        print(f"\n{'='*80}")
        print(f" {title}")
        print(f"{'='*80}\n")
    else:
        print(f"{'='*80}\n")


def generate_test_audio_info():
    """Generate information about test audio files."""
    return [
        {
            "name": "Short Speech (5s)",
            "duration": 5.0,
            "expected_segments": 3,
            "description": "Short conversational speech"
        },
        {
            "name": "Medium Speech (30s)",
            "duration": 30.0,
            "expected_segments": 15,
            "description": "Medium-length interview"
        },
        {
            "name": "Long Speech (2min)",
            "duration": 120.0,
            "expected_segments": 60,
            "description": "Long conversation"
        },
        {
            "name": "Mixed Audio (1min)",
            "duration": 60.0,
            "expected_segments": 30,
            "description": "Speech + music + silence"
        }
    ]


class BenchmarkRunner:
    """Run performance benchmarks on the segmentation service."""
    
    def __init__(self):
        self.service = create_segmentation_service()
        self.results = []
    
    def benchmark_feature_extraction(self, audio_path: Path, num_runs: int = 10) -> Dict[str, Any]:
        """Benchmark feature extraction performance."""
        print_separator("Benchmark: Feature Extraction")
        
        try:
            # Load audio once
            audio, duration = self.service.load_audio(audio_path)
            
            times = []
            for i in range(num_runs):
                start_time = time.time()
                features = self.service.extract_features(audio, 0, min(2.0, duration))
                elapsed = time.time() - start_time
                times.append(elapsed)
            
            result = {
                "operation": "Feature Extraction (2s segment)",
                "num_runs": num_runs,
                "min_time": min(times),
                "max_time": max(times),
                "avg_time": statistics.mean(times),
                "median_time": statistics.median(times),
                "std_dev": statistics.stdev(times) if len(times) > 1 else 0,
                "features_extracted": len(features) if features else 0
            }
            
            print(f"Runs: {num_runs}")
            print(f"Average Time: {result['avg_time']*1000:.2f} ms")
            print(f"Min Time: {result['min_time']*1000:.2f} ms")
            print(f"Max Time: {result['max_time']*1000:.2f} ms")
            print(f"Std Dev: {result['std_dev']*1000:.2f} ms")
            print(f"Features: {result['features_extracted']}")
            
            return result
            
        except Exception as e:
            logger.error(f"Feature extraction benchmark failed: {str(e)}")
            return {}
    
    def benchmark_classification(self, audio_path: Path, num_runs: int = 10) -> Dict[str, Any]:
        """Benchmark audio type classification performance."""
        print_separator("Benchmark: Audio Type Classification")
        
        try:
            audio, duration = self.service.load_audio(audio_path)
            features = self.service.extract_features(audio, 0, min(2.0, duration))
            
            times = []
            for i in range(num_runs):
                start_time = time.time()
                audio_type, confidence = self.service.classify_audio_type(features)
                elapsed = time.time() - start_time
                times.append(elapsed)
            
            result = {
                "operation": "Audio Type Classification",
                "num_runs": num_runs,
                "min_time": min(times),
                "max_time": max(times),
                "avg_time": statistics.mean(times),
                "median_time": statistics.median(times),
                "std_dev": statistics.stdev(times) if len(times) > 1 else 0
            }
            
            print(f"Runs: {num_runs}")
            print(f"Average Time: {result['avg_time']*1000:.2f} ms")
            print(f"Min Time: {result['min_time']*1000:.2f} ms")
            print(f"Max Time: {result['max_time']*1000:.2f} ms")
            
            return result
            
        except Exception as e:
            logger.error(f"Classification benchmark failed: {str(e)}")
            return {}
    
    def benchmark_gender_detection(self, audio_path: Path, num_runs: int = 10) -> Dict[str, Any]:
        """Benchmark gender detection performance."""
        print_separator("Benchmark: Gender Detection")
        
        try:
            audio, duration = self.service.load_audio(audio_path)
            features = self.service.extract_features(audio, 0, min(2.0, duration))
            
            times = []
            for i in range(num_runs):
                start_time = time.time()
                gender, confidence = self.service.detect_gender(features, "speech")
                elapsed = time.time() - start_time
                times.append(elapsed)
            
            result = {
                "operation": "Gender Detection",
                "num_runs": num_runs,
                "min_time": min(times),
                "max_time": max(times),
                "avg_time": statistics.mean(times),
                "median_time": statistics.median(times),
                "std_dev": statistics.stdev(times) if len(times) > 1 else 0
            }
            
            print(f"Runs: {num_runs}")
            print(f"Average Time: {result['avg_time']*1000:.3f} ms")
            print(f"Min Time: {result['min_time']*1000:.3f} ms")
            print(f"Max Time: {result['max_time']*1000:.3f} ms")
            
            return result
            
        except Exception as e:
            logger.error(f"Gender detection benchmark failed: {str(e)}")
            return {}
    
    def benchmark_full_processing(self, audio_path: Path, segment_durations: List[float] = [1.0, 2.0, 5.0]) -> List[Dict[str, Any]]:
        """Benchmark full audio processing with different segment durations."""
        print_separator("Benchmark: Full Audio Processing")
        
        results = []
        
        try:
            audio, duration = self.service.load_audio(audio_path)
            print(f"Audio Duration: {duration:.2f}s\n")
            
            for seg_duration in segment_durations:
                print(f"Testing with {seg_duration}s segments...")
                
                start_time = time.time()
                result = self.service.process_audio(audio_path, segment_duration=seg_duration)
                processing_time = time.time() - start_time
                
                stats = self.service.get_statistics(result)
                
                rtf = processing_time / duration  # Real-time factor
                
                benchmark = {
                    "operation": f"Full Processing ({seg_duration}s segments)",
                    "audio_duration": duration,
                    "segment_duration": seg_duration,
                    "num_segments": len(result.segments),
                    "processing_time": processing_time,
                    "real_time_factor": rtf,
                    "segments_per_second": len(result.segments) / processing_time,
                    "speech_percentage": stats.get('speech_percentage', 0),
                    "average_confidence": stats.get('average_confidence', 0)
                }
                
                print(f"  Segments: {benchmark['num_segments']}")
                print(f"  Processing Time: {processing_time:.3f}s")
                print(f"  Real-Time Factor: {rtf:.3f}x")
                print(f"  Throughput: {benchmark['segments_per_second']:.1f} segments/sec")
                print()
                
                results.append(benchmark)
                
        except Exception as e:
            logger.error(f"Full processing benchmark failed: {str(e)}")
        
        return results
    
    def benchmark_memory_usage(self, audio_path: Path) -> Dict[str, Any]:
        """Benchmark memory usage during processing."""
        print_separator("Benchmark: Memory Usage")
        
        try:
            import psutil
            import os
            
            process = psutil.Process(os.getpid())
            
            # Memory before
            mem_before = process.memory_info().rss / 1024 / 1024  # MB
            
            # Process audio
            result = self.service.process_audio(audio_path, segment_duration=2.0)
            
            # Memory after
            mem_after = process.memory_info().rss / 1024 / 1024  # MB
            
            benchmark = {
                "operation": "Memory Usage",
                "memory_before_mb": mem_before,
                "memory_after_mb": mem_after,
                "memory_increase_mb": mem_after - mem_before,
                "num_segments": len(result.segments)
            }
            
            print(f"Memory Before: {mem_before:.2f} MB")
            print(f"Memory After: {mem_after:.2f} MB")
            print(f"Memory Increase: {mem_after - mem_before:.2f} MB")
            
            return benchmark
            
        except ImportError:
            print("⚠ psutil not installed. Run: pip install psutil")
            return {}
        except Exception as e:
            logger.error(f"Memory benchmark failed: {str(e)}")
            return {}
    
    def benchmark_diarization_integration(self, audio_path: Path) -> Dict[str, Any]:
        """Benchmark integration with diarization results."""
        print_separator("Benchmark: Diarization Integration")
        
        try:
            # Mock diarization with many segments
            mock_segments = []
            for i in range(20):
                mock_segments.append({
                    "start_time": i * 2.0,
                    "end_time": (i + 1) * 2.0,
                    "speaker_id": f"SPEAKER_{i % 3:02d}"
                })
            
            mock_diarization = {
                "audio_id": "benchmark",
                "segments": mock_segments
            }
            
            start_time = time.time()
            result = self.service.process_with_diarization(audio_path, mock_diarization)
            processing_time = time.time() - start_time
            
            benchmark = {
                "operation": "Diarization Integration",
                "num_diarization_segments": len(mock_segments),
                "processing_time": processing_time,
                "segments_per_second": len(mock_segments) / processing_time
            }
            
            print(f"Diarization Segments: {len(mock_segments)}")
            print(f"Processing Time: {processing_time:.3f}s")
            print(f"Throughput: {benchmark['segments_per_second']:.1f} segments/sec")
            
            return benchmark
            
        except Exception as e:
            logger.error(f"Diarization integration benchmark failed: {str(e)}")
            return {}
    
    def run_all_benchmarks(self, audio_path: Path) -> Dict[str, Any]:
        """Run all benchmarks."""
        print_separator("HAWK-EAR SEGMENTATION SERVICE - PERFORMANCE BENCHMARK")
        
        print(f"Audio File: {audio_path.name}")
        print(f"Sample Rate: {self.service.sample_rate} Hz")
        
        all_results = {
            "audio_file": audio_path.name,
            "sample_rate": self.service.sample_rate,
            "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
            "benchmarks": {}
        }
        
        # Feature extraction
        result = self.benchmark_feature_extraction(audio_path, num_runs=100)
        if result:
            all_results["benchmarks"]["feature_extraction"] = result
        
        # Classification
        result = self.benchmark_classification(audio_path, num_runs=1000)
        if result:
            all_results["benchmarks"]["classification"] = result
        
        # Gender detection
        result = self.benchmark_gender_detection(audio_path, num_runs=1000)
        if result:
            all_results["benchmarks"]["gender_detection"] = result
        
        # Full processing
        results = self.benchmark_full_processing(audio_path)
        if results:
            all_results["benchmarks"]["full_processing"] = results
        
        # Memory usage
        result = self.benchmark_memory_usage(audio_path)
        if result:
            all_results["benchmarks"]["memory_usage"] = result
        
        # Diarization integration
        result = self.benchmark_diarization_integration(audio_path)
        if result:
            all_results["benchmarks"]["diarization_integration"] = result
        
        return all_results


def print_summary(results: Dict[str, Any]):
    """Print benchmark summary."""
    print_separator("BENCHMARK SUMMARY")
    
    benchmarks = results.get("benchmarks", {})
    
    print("Performance Metrics:")
    print()
    
    # Feature extraction
    if "feature_extraction" in benchmarks:
        fe = benchmarks["feature_extraction"]
        print(f"Feature Extraction (2s):")
        print(f"  Average: {fe['avg_time']*1000:.2f} ms")
        print(f"  Features: {fe['features_extracted']}")
        print()
    
    # Classification
    if "classification" in benchmarks:
        cls = benchmarks["classification"]
        print(f"Audio Type Classification:")
        print(f"  Average: {cls['avg_time']*1000:.3f} ms")
        print()
    
    # Gender detection
    if "gender_detection" in benchmarks:
        gd = benchmarks["gender_detection"]
        print(f"Gender Detection:")
        print(f"  Average: {gd['avg_time']*1000:.3f} ms")
        print()
    
    # Full processing
    if "full_processing" in benchmarks:
        print("Full Audio Processing:")
        for fp in benchmarks["full_processing"]:
            print(f"  {fp['segment_duration']}s segments:")
            print(f"    Processing Time: {fp['processing_time']:.3f}s")
            print(f"    Real-Time Factor: {fp['real_time_factor']:.3f}x")
            print(f"    Throughput: {fp['segments_per_second']:.1f} seg/s")
        print()
    
    # Memory
    if "memory_usage" in benchmarks:
        mem = benchmarks["memory_usage"]
        print(f"Memory Usage:")
        print(f"  Increase: {mem['memory_increase_mb']:.2f} MB")
        print()
    
    # Diarization integration
    if "diarization_integration" in benchmarks:
        di = benchmarks["diarization_integration"]
        print(f"Diarization Integration:")
        print(f"  Throughput: {di['segments_per_second']:.1f} seg/s")
        print()
    
    print("Performance Assessment:")
    
    # Check if real-time capable
    if "full_processing" in benchmarks:
        rtfs = [fp['real_time_factor'] for fp in benchmarks["full_processing"]]
        min_rtf = min(rtfs)
        
        if min_rtf < 1.0:
            print(f"  [OK] REAL-TIME CAPABLE (RTF: {min_rtf:.3f}x)")
        else:
            print(f"  [WARN] NOT real-time capable (RTF: {min_rtf:.3f}x)")
        
        print(f"  [OK] Can process {1/min_rtf:.1f}x faster than real-time")


def save_results(results: Dict[str, Any], output_path: Path):
    """Save benchmark results to JSON."""
    try:
        output_path.parent.mkdir(parents=True, exist_ok=True)
        
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(results, f, indent=2)
        
        print(f"\n[OK] Results saved to: {output_path}")
        
    except Exception as e:
        logger.error(f"Failed to save results: {str(e)}")


def main():
    """Run benchmarks."""
    
    # Find test audio
    backend_root = Path(__file__).parent.parent
    test_audio_paths = [
        backend_root / "tests" / "fixtures" / "sample_audio.wav",
        backend_root / "sample_audio.wav",
        Path("sample_audio.wav"),
    ]
    
    audio_path = None
    for path in test_audio_paths:
        if path.exists():
            audio_path = path
            break
    
    if not audio_path:
        print("[FAIL] No test audio file found. Place sample_audio.wav in:")
        for path in test_audio_paths:
            print(f"  - {path}")
        return
    
    # Run benchmarks
    runner = BenchmarkRunner()
    results = runner.run_all_benchmarks(audio_path)
    
    # Print summary
    print_summary(results)
    
    # Save results
    output_path = backend_root / "tests" / "fixtures" / "segmentation_benchmark.json"
    save_results(results, output_path)
    
    print_separator()
    print("[OK] Benchmark complete!")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n[WARN] Benchmark interrupted by user")
    except Exception as e:
        logger.error(f"Benchmark failed: {str(e)}", exc_info=True)
        print(f"\n[FAIL] FATAL ERROR: {str(e)}")
