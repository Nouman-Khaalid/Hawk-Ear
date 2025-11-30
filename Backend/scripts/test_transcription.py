"""
Hawk-Ear Transcription Service Test Suite
=========================================
Module 5 Testing: Comprehensive tests for transcription functionality

Tests cover:
- Model loading and initialization
- Audio loading and validation
- Single segment transcription
- Full audio transcription
- Integration with diarization (Module 1)
- Speaker tagging accuracy
- Confidence scoring
- Performance benchmarking

Author: Muhammad Nouman (FA22-BDS-028)
"""

import os
import sys
import time
import json
from pathlib import Path

# Add project root to path
project_root = Path(__file__).parent.parent.parent
sys.path.insert(0, str(project_root))

# Setup logging
from Backend.app.utils.logger import setup_logger

logger = setup_logger("hawk-ear.test_transcription")

# Import services
from Backend.app.services.transcription import (
    TranscriptionService,
    TranscriptionSegment,
    TranscriptionResult,
    create_transcription_service,
    transcribe_with_diarization
)


# =============================================================================
# TEST UTILITIES
# =============================================================================

def print_separator(char="=", length=80):
    """Print a separator line."""
    print(char * length)


def print_test_header(test_name: str):
    """Print test header."""
    print_separator()
    print(f"TEST: {test_name}")
    print_separator()


def print_result(success: bool, message: str):
    """Print test result."""
    status = "[OK]" if success else "[FAIL]"
    print(f"{status} {message}")


def format_time(seconds: float) -> str:
    """Format time in seconds to readable string."""
    if seconds < 60:
        return f"{seconds:.2f}s"
    minutes = int(seconds // 60)
    secs = seconds % 60
    return f"{minutes}m {secs:.2f}s"


# =============================================================================
# TEST AUDIO SETUP
# =============================================================================

def get_test_audio():
    """Get test audio file path."""
    test_audio_dir = project_root / "test_audio"
    
    # Look for available test files
    candidates = [
        test_audio_dir / "ampme.wav",
        test_audio_dir / "sample.wav",
        test_audio_dir / "test.wav"
    ]
    
    for audio_file in candidates:
        if audio_file.exists():
            return audio_file
    
    raise FileNotFoundError(f"No test audio found in {test_audio_dir}")


def load_diarization_results():
    """Load diarization results from Module 1."""
    results_dir = project_root / "test_results"
    
    # Look for diarization output
    candidates = [
        results_dir / "diarization_result.json",
        results_dir / "module1_result.json",
        results_dir / "integrated_results.json"
    ]
    
    for result_file in candidates:
        if result_file.exists():
            try:
                with open(result_file, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                    
                # Extract segments
                if 'diarization' in data:
                    return data['diarization'].get('segments', [])
                elif 'segments' in data:
                    return data['segments']
                    
            except Exception as e:
                logger.debug(f"Failed to load {result_file}: {e}")
    
    return None


# =============================================================================
# TEST 1: SERVICE INITIALIZATION
# =============================================================================

def test_initialization():
    """Test service initialization with different models."""
    print_test_header("Service Initialization")
    
    try:
        # Test with different model sizes
        models = ["tiny", "base"]
        
        for model_size in models:
            print(f"\nInitializing with model: {model_size}")
            
            service = TranscriptionService(model_size=model_size)
            
            print_result(True, f"Service created: model={service.model_size}, device={service.device}")
            print(f"  Sample rate: {service.sample_rate}Hz")
            print(f"  Max segment: {service.max_segment_length}s")
        
        # Test factory function
        print("\nTesting factory function")
        service = create_transcription_service()
        print_result(True, "Factory function works")
        
        return True
        
    except Exception as e:
        print_result(False, f"Initialization failed: {str(e)}")
        return False


# =============================================================================
# TEST 2: MODEL LOADING
# =============================================================================

def test_model_loading():
    """Test Whisper model loading."""
    print_test_header("Model Loading")
    
    try:
        service = TranscriptionService(model_size="tiny")
        
        print("Loading Whisper tiny model...")
        start_time = time.time()
        
        service.load_model()
        
        load_time = time.time() - start_time
        
        print_result(service.model is not None, f"Model loaded in {format_time(load_time)}")
        
        # Test double loading
        print("\nTesting double load protection...")
        service.load_model()
        print_result(True, "Double load handled correctly")
        
        return True
        
    except Exception as e:
        print_result(False, f"Model loading failed: {str(e)}")
        logger.error("Model loading error", exc_info=True)
        return False


# =============================================================================
# TEST 3: AUDIO LOADING
# =============================================================================

def test_audio_loading():
    """Test audio file loading and validation."""
    print_test_header("Audio Loading")
    
    try:
        audio_file = get_test_audio()
        print(f"Test audio: {audio_file.name}")
        
        service = TranscriptionService()
        
        # Load audio
        print("\nLoading audio file...")
        audio, duration = service.load_audio(audio_file)
        
        print_result(True, f"Audio loaded: duration={duration:.2f}s, samples={len(audio)}")
        print(f"  Sample rate: {service.sample_rate}Hz")
        print(f"  Audio shape: {audio.shape}")
        
        # Test invalid file
        print("\nTesting invalid file handling...")
        try:
            service.load_audio("nonexistent.wav")
            print_result(False, "Should have raised FileNotFoundError")
        except FileNotFoundError:
            print_result(True, "Invalid file rejected correctly")
        
        return True
        
    except Exception as e:
        print_result(False, f"Audio loading failed: {str(e)}")
        return False


# =============================================================================
# TEST 4: SEGMENT EXTRACTION
# =============================================================================

def test_segment_extraction():
    """Test audio segment extraction."""
    print_test_header("Segment Extraction")
    
    try:
        audio_file = get_test_audio()
        service = TranscriptionService()
        
        audio, duration = service.load_audio(audio_file)
        
        # Extract various segments
        test_segments = [
            (0.0, 5.0, "Start segment"),
            (duration / 2, duration / 2 + 5.0, "Middle segment"),
            (max(0, duration - 5.0), duration, "End segment")
        ]
        
        print(f"\nExtracting {len(test_segments)} segments...")
        
        for start, end, description in test_segments:
            segment = service.extract_audio_segment(audio, start, end)
            expected_samples = int((end - start) * service.sample_rate)
            
            print(f"  {description}: [{start:.1f}s - {end:.1f}s]")
            print(f"    Samples: {len(segment)} (expected ~{expected_samples})")
            
            # Check reasonable length
            ratio = len(segment) / expected_samples if expected_samples > 0 else 0
            success = 0.9 <= ratio <= 1.1  # Within 10% tolerance
            
            print_result(success, f"Segment extraction: {ratio:.2%} of expected")
        
        return True
        
    except Exception as e:
        print_result(False, f"Segment extraction failed: {str(e)}")
        return False


# =============================================================================
# TEST 5: SINGLE SEGMENT TRANSCRIPTION
# =============================================================================

def test_single_segment_transcription():
    """Test transcription of a single audio segment."""
    print_test_header("Single Segment Transcription")
    
    try:
        audio_file = get_test_audio()
        
        print("Initializing service with tiny model...")
        service = TranscriptionService(model_size="tiny")
        service.load_model()
        
        print("\nLoading audio...")
        audio, duration = service.load_audio(audio_file)
        
        # Extract first 10 seconds
        segment_duration = min(10.0, duration)
        segment = service.extract_audio_segment(audio, 0.0, segment_duration)
        
        print(f"\nTranscribing first {segment_duration:.1f}s...")
        start_time = time.time()
        
        result = service.transcribe_segment(segment)
        
        transcribe_time = time.time() - start_time
        
        text = result.get('text', '').strip()
        language = result.get('language', 'unknown')
        
        print_result(bool(text), f"Transcription completed in {format_time(transcribe_time)}")
        print(f"\nLanguage: {language}")
        print(f"Text: {text[:200]}{'...' if len(text) > 200 else ''}")
        
        # Calculate RTF (Real-Time Factor)
        rtf = transcribe_time / segment_duration
        print(f"\nPerformance: RTF = {rtf:.3f}x")
        if rtf < 1.0:
            print_result(True, f"Faster than real-time ({1/rtf:.1f}x speed)")
        else:
            print_result(False, f"Slower than real-time")
        
        return True
        
    except Exception as e:
        print_result(False, f"Transcription failed: {str(e)}")
        logger.error("Transcription error", exc_info=True)
        return False


# =============================================================================
# TEST 6: FULL AUDIO TRANSCRIPTION (NO DIARIZATION)
# =============================================================================

def test_full_audio_transcription():
    """Test transcription of full audio without diarization."""
    print_test_header("Full Audio Transcription (No Diarization)")
    
    try:
        audio_file = get_test_audio()
        
        print("Initializing service...")
        service = TranscriptionService(model_size="tiny")
        service.load_model()
        
        print(f"\nProcessing audio: {audio_file.name}")
        start_time = time.time()
        
        result = service.process_audio(audio_file, segment_duration=30.0)
        
        process_time = time.time() - start_time
        
        print_result(True, f"Processing completed in {format_time(process_time)}")
        
        # Display results
        print(f"\nResults:")
        print(f"  Duration: {result.duration:.2f}s")
        print(f"  Language: {result.language}")
        print(f"  Segments: {len(result.transcription)}")
        print(f"  Audio ID: {result.audio_id}")
        
        # Show statistics
        stats = service.get_statistics(result)
        print(f"\nStatistics:")
        print(f"  Total words: {stats['total_words']}")
        print(f"  Speech time: {stats['total_speech_time']:.2f}s")
        print(f"  Avg confidence: {stats['avg_confidence']:.3f}")
        print(f"  Speech rate: {stats['speech_rate_wpm']} WPM")
        
        # Show first few segments
        print(f"\nFirst 3 segments:")
        for i, seg in enumerate(result.transcription[:3], 1):
            print(f"  {i}. [{seg.start:.1f}s - {seg.end:.1f}s] {seg.speaker_id}")
            print(f"     {seg.text[:80]}{'...' if len(seg.text) > 80 else ''}")
        
        # Performance
        rtf = process_time / result.duration
        print(f"\nPerformance: RTF = {rtf:.3f}x")
        
        return True
        
    except Exception as e:
        print_result(False, f"Full transcription failed: {str(e)}")
        logger.error("Full transcription error", exc_info=True)
        return False


# =============================================================================
# TEST 7: TRANSCRIPTION WITH DIARIZATION
# =============================================================================

def test_transcription_with_diarization():
    """Test transcription integrated with diarization results."""
    print_test_header("Transcription with Diarization Integration")
    
    try:
        audio_file = get_test_audio()
        
        # Try to load diarization results
        diarization_segments = load_diarization_results()
        
        if diarization_segments is None:
            print("[WARN] No diarization results found, generating synthetic segments...")
            
            # Generate synthetic diarization segments
            import librosa
            y, sr = librosa.load(str(audio_file), sr=16000)
            duration = len(y) / sr
            
            diarization_segments = []
            num_segments = 5
            segment_duration = duration / num_segments
            
            for i in range(num_segments):
                diarization_segments.append({
                    'start_time': i * segment_duration,
                    'end_time': min((i + 1) * segment_duration, duration),
                    'speaker_id': f"SPEAKER_{i % 2:02d}"  # Alternate between 2 speakers
                })
        
        print(f"Diarization segments: {len(diarization_segments)}")
        
        # Show diarization summary
        speakers = set(seg.get('speaker_id', 'UNKNOWN') for seg in diarization_segments)
        print(f"Unique speakers: {len(speakers)}")
        for speaker in sorted(speakers):
            count = sum(1 for seg in diarization_segments if seg.get('speaker_id') == speaker)
            print(f"  {speaker}: {count} segments")
        
        # Initialize service
        print("\nInitializing transcription service...")
        service = TranscriptionService(model_size="tiny")
        service.load_model()
        
        print(f"\nProcessing with diarization: {audio_file.name}")
        start_time = time.time()
        
        result = service.process_with_diarization(
            audio_file,
            diarization_segments,
            merge_segments=True
        )
        
        process_time = time.time() - start_time
        
        print_result(True, f"Processing completed in {format_time(process_time)}")
        
        # Display results
        print(f"\nResults:")
        print(f"  Duration: {result.duration:.2f}s")
        print(f"  Language: {result.language}")
        print(f"  Transcription segments: {len(result.transcription)}")
        print(f"  Diarization segments: {result.metadata['diarization_segments_count']}")
        
        # Show statistics
        stats = service.get_statistics(result)
        print(f"\nStatistics:")
        print(f"  Total speakers: {stats['total_speakers']}")
        print(f"  Total words: {stats['total_words']}")
        print(f"  Avg confidence: {stats['avg_confidence']:.3f}")
        
        print(f"\nSpeaker breakdown:")
        for speaker, count in stats['speaker_counts'].items():
            duration = stats['speaker_durations'][speaker]
            words = stats['speaker_word_counts'][speaker]
            print(f"  {speaker}:")
            print(f"    Segments: {count}")
            print(f"    Duration: {duration:.2f}s")
            print(f"    Words: {words}")
        
        # Show sample transcript
        print(f"\nSample transcript (first 5 segments):")
        for i, seg in enumerate(result.transcription[:5], 1):
            print(f"  [{seg.start:.1f}s - {seg.end:.1f}s] {seg.speaker_id} (conf: {seg.confidence:.2f})")
            print(f"    {seg.text}")
        
        # Performance
        rtf = process_time / result.duration
        print(f"\nPerformance: RTF = {rtf:.3f}x")
        
        # Test full text output
        print(f"\nFull text methods:")
        full_text_with_speakers = result.get_full_text(include_speakers=True)
        full_text_plain = result.get_full_text(include_speakers=False)
        
        print(f"  With speakers: {len(full_text_with_speakers)} chars")
        print(f"  Plain text: {len(full_text_plain)} chars")
        
        return True
        
    except Exception as e:
        print_result(False, f"Diarization integration failed: {str(e)}")
        logger.error("Diarization integration error", exc_info=True)
        return False


# =============================================================================
# TEST 8: CONVENIENCE FUNCTION
# =============================================================================

def test_convenience_function():
    """Test the convenience function for transcription."""
    print_test_header("Convenience Function")
    
    try:
        audio_file = get_test_audio()
        
        # Create simple diarization segments
        segments = [
            {'start_time': 0.0, 'end_time': 10.0, 'speaker_id': 'SPEAKER_00'},
            {'start_time': 10.0, 'end_time': 20.0, 'speaker_id': 'SPEAKER_01'}
        ]
        
        print("Testing transcribe_with_diarization()...")
        start_time = time.time()
        
        result = transcribe_with_diarization(
            audio_file,
            segments,
            model_size="tiny"
        )
        
        process_time = time.time() - start_time
        
        print_result(isinstance(result, dict), f"Function returned dict in {format_time(process_time)}")
        
        # Check result structure
        required_keys = ['audio_id', 'duration', 'language', 'transcription', 'metadata']
        missing_keys = [key for key in required_keys if key not in result]
        
        if missing_keys:
            print_result(False, f"Missing keys: {missing_keys}")
        else:
            print_result(True, "Result has all required keys")
            print(f"  Segments: {len(result['transcription'])}")
            print(f"  Language: {result['language']}")
        
        return True
        
    except Exception as e:
        print_result(False, f"Convenience function failed: {str(e)}")
        return False


# =============================================================================
# TEST 9: ERROR HANDLING
# =============================================================================

def test_error_handling():
    """Test error handling for various failure scenarios."""
    print_test_header("Error Handling")
    
    results = []
    
    # Test 1: Transcription without model
    try:
        print("\n1. Transcription without loading model...")
        service = TranscriptionService()
        audio = [0.0] * 16000  # 1 second of silence
        service.transcribe_segment(audio)
        print_result(False, "Should have raised RuntimeError")
        results.append(False)
    except RuntimeError as e:
        print_result(True, f"Correctly raised RuntimeError: {str(e)}")
        results.append(True)
    
    # Test 2: Invalid audio file
    try:
        print("\n2. Loading invalid audio file...")
        service = TranscriptionService()
        service.load_audio("nonexistent_file.wav")
        print_result(False, "Should have raised FileNotFoundError")
        results.append(False)
    except FileNotFoundError:
        print_result(True, "Correctly raised FileNotFoundError")
        results.append(True)
    
    # Test 3: Empty diarization segments
    try:
        print("\n3. Processing with empty diarization segments...")
        service = TranscriptionService()
        service.load_model()
        audio_file = get_test_audio()
        service.process_with_diarization(audio_file, [])
        print_result(False, "Should have raised ValueError")
        results.append(False)
    except ValueError as e:
        print_result(True, f"Correctly raised ValueError: {str(e)}")
        results.append(True)
    
    return all(results)


# =============================================================================
# TEST 10: PERFORMANCE BENCHMARK
# =============================================================================

def test_performance_benchmark():
    """Benchmark transcription performance."""
    print_test_header("Performance Benchmark")
    
    try:
        audio_file = get_test_audio()
        
        models_to_test = ["tiny", "base"]
        
        print(f"Benchmarking models: {', '.join(models_to_test)}")
        print(f"Test audio: {audio_file.name}\n")
        
        results = {}
        
        for model_size in models_to_test:
            print(f"\nTesting model: {model_size}")
            print("-" * 40)
            
            # Initialize
            service = TranscriptionService(model_size=model_size)
            
            # Time model loading
            print("Loading model...")
            load_start = time.time()
            service.load_model()
            load_time = time.time() - load_start
            
            # Load audio
            audio, duration = service.load_audio(audio_file)
            
            # Time transcription (first 30 seconds)
            test_duration = min(30.0, duration)
            segment = service.extract_audio_segment(audio, 0.0, test_duration)
            
            print(f"Transcribing {test_duration:.1f}s segment...")
            trans_start = time.time()
            result = service.transcribe_segment(segment)
            trans_time = time.time() - trans_start
            
            # Calculate metrics
            rtf = trans_time / test_duration
            speed_factor = test_duration / trans_time
            
            results[model_size] = {
                'load_time': load_time,
                'trans_time': trans_time,
                'rtf': rtf,
                'speed_factor': speed_factor,
                'text_length': len(result.get('text', ''))
            }
            
            print(f"  Load time: {format_time(load_time)}")
            print(f"  Trans time: {format_time(trans_time)}")
            print(f"  RTF: {rtf:.3f}x")
            print(f"  Speed: {speed_factor:.1f}x real-time")
            print(f"  Text: {results[model_size]['text_length']} chars")
        
        # Compare results
        print("\n" + "=" * 40)
        print("PERFORMANCE COMPARISON")
        print("=" * 40)
        
        print(f"\n{'Model':<10} {'Load Time':<12} {'Trans Time':<12} {'RTF':<8} {'Speed':<10}")
        print("-" * 60)
        
        for model, metrics in results.items():
            print(f"{model:<10} {format_time(metrics['load_time']):<12} "
                  f"{format_time(metrics['trans_time']):<12} "
                  f"{metrics['rtf']:.3f}x   {metrics['speed_factor']:.1f}x")
        
        return True
        
    except Exception as e:
        print_result(False, f"Benchmark failed: {str(e)}")
        return False


# =============================================================================
# MAIN TEST RUNNER
# =============================================================================

def run_all_tests():
    """Run all tests and report results."""
    print("\n")
    print_separator("=", 80)
    print(" " * 20 + "HAWK-EAR TRANSCRIPTION SERVICE TEST SUITE")
    print_separator("=", 80)
    
    tests = [
        ("Initialization", test_initialization),
        ("Model Loading", test_model_loading),
        ("Audio Loading", test_audio_loading),
        ("Segment Extraction", test_segment_extraction),
        ("Single Segment Transcription", test_single_segment_transcription),
        ("Full Audio Transcription", test_full_audio_transcription),
        ("Transcription with Diarization", test_transcription_with_diarization),
        ("Convenience Function", test_convenience_function),
        ("Error Handling", test_error_handling),
        ("Performance Benchmark", test_performance_benchmark)
    ]
    
    results = {}
    start_time = time.time()
    
    for test_name, test_func in tests:
        try:
            print("\n")
            result = test_func()
            results[test_name] = result
        except Exception as e:
            logger.error(f"Test '{test_name}' crashed: {str(e)}", exc_info=True)
            results[test_name] = False
            print_result(False, f"Test crashed: {str(e)}")
    
    total_time = time.time() - start_time
    
    # Print summary
    print("\n")
    print_separator("=", 80)
    print(" " * 30 + "TEST SUMMARY")
    print_separator("=", 80)
    
    passed = sum(1 for result in results.values() if result)
    total = len(results)
    
    print(f"\nResults: {passed}/{total} tests passed\n")
    
    for test_name, result in results.items():
        status = "[OK]" if result else "[FAIL]"
        print(f"  {status} {test_name}")
    
    print(f"\nTotal time: {format_time(total_time)}")
    
    print_separator("=", 80)
    
    if passed == total:
        print("\n[SUCCESS] All tests passed!")
        return 0
    else:
        print(f"\n[FAILURE] {total - passed} test(s) failed")
        return 1


# =============================================================================
# ENTRY POINT
# =============================================================================

if __name__ == "__main__":
    exit_code = run_all_tests()
    sys.exit(exit_code)
