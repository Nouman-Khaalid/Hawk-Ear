"""
Test Script for Hawk-Ear Segmentation Service
=============================================
Module 2: Audio Segmentation Testing

This script tests the segmentation service with sample audio files.

Author: Muhammad Nouman (FA22-BDS-028)
Project: Hawk-Ear FYP - COMSATS University Islamabad
"""

import sys
import json
from pathlib import Path

# Add backend to path
backend_root = Path(__file__).parent.parent
sys.path.insert(0, str(backend_root))

from app.utils.logger import setup_logger
from app.services.segmentation import SegmentationService, create_segmentation_service

# Setup logging
logger = setup_logger("test-segmentation", level="INFO")


def print_separator(title: str = ""):
    """Print a visual separator."""
    if title:
        print(f"\n{'='*80}")
        print(f" {title}")
        print(f"{'='*80}\n")
    else:
        print(f"{'='*80}\n")


def test_service_initialization():
    """Test 1: Service initialization."""
    print_separator("TEST 1: Service Initialization")
    
    try:
        service = SegmentationService(sample_rate=16000)
        logger.info("[OK] Service initialized successfully")
        
        print(f"Sample Rate: {service.sample_rate} Hz")
        print(f"Hop Length: {service.hop_length}")
        print(f"Male Pitch Range: {service.male_pitch_range} Hz")
        print(f"Female Pitch Range: {service.female_pitch_range} Hz")
        print(f"Silence Threshold: {service.silence_threshold}")
        
        return True
    except Exception as e:
        logger.error(f"[FAIL] Service initialization failed: {str(e)}")
        return False


def test_audio_loading(audio_path: Path):
    """Test 2: Audio loading."""
    print_separator("TEST 2: Audio Loading")
    
    try:
        service = create_segmentation_service()
        audio, duration = service.load_audio(audio_path)
        
        logger.info(f"[OK] Audio loaded successfully: {audio_path.name}")
        print(f"File: {audio_path.name}")
        print(f"Duration: {duration:.2f} seconds")
        print(f"Samples: {len(audio)}")
        print(f"Sample Rate: {service.sample_rate} Hz")
        
        return True, audio, duration
    except FileNotFoundError:
        logger.warning(f"[FAIL] Audio file not found: {audio_path}")
        return False, None, 0
    except Exception as e:
        logger.error(f"[FAIL] Audio loading failed: {str(e)}")
        return False, None, 0


def test_feature_extraction(audio, duration):
    """Test 3: Feature extraction."""
    print_separator("TEST 3: Feature Extraction")
    
    try:
        service = create_segmentation_service()
        
        # Extract features from first 2 seconds
        end_time = min(2.0, duration)
        features = service.extract_features(audio, 0, end_time)
        
        if not features:
            logger.warning("[FAIL] No features extracted")
            return False
        
        logger.info(f"[OK] Extracted {len(features)} features")
        
        # Print key features
        print("Key Features:")
        print(f"  RMS Energy: {features.get('rms', 0):.4f}")
        print(f"  Zero Crossing Rate: {features.get('zcr_mean', 0):.4f}")
        print(f"  Spectral Centroid: {features.get('spectral_centroid', 0):.2f} Hz")
        print(f"  Harmonic Ratio: {features.get('harmonic_ratio', 0):.2f}")
        print(f"  Pitch Mean: {features.get('pitch_mean', 0):.2f} Hz")
        print(f"  Pitch Std: {features.get('pitch_std', 0):.2f} Hz")
        
        return True, features
    except Exception as e:
        logger.error(f"[FAIL] Feature extraction failed: {str(e)}")
        return False, None


def test_audio_type_classification(features):
    """Test 4: Audio type classification."""
    print_separator("TEST 4: Audio Type Classification")
    
    try:
        service = create_segmentation_service()
        audio_type, confidence = service.classify_audio_type(features)
        
        logger.info(f"[OK] Audio classified as: {audio_type}")
        print(f"Audio Type: {audio_type.upper()}")
        print(f"Confidence: {confidence:.2f}")
        
        return True, audio_type
    except Exception as e:
        logger.error(f"[FAIL] Audio type classification failed: {str(e)}")
        return False, None


def test_gender_detection(features, audio_type):
    """Test 5: Gender detection."""
    print_separator("TEST 5: Gender Detection")
    
    try:
        service = create_segmentation_service()
        gender, confidence = service.detect_gender(features, audio_type)
        
        if gender:
            logger.info(f"[OK] Gender detected: {gender}")
            print(f"Gender: {gender.upper()}")
            print(f"Confidence: {confidence:.2f}")
            print(f"Pitch Mean: {features.get('pitch_mean', 0):.2f} Hz")
        else:
            logger.info("[OK] Gender detection N/A (not speech)")
            print(f"Gender: N/A (audio type: {audio_type})")
        
        return True
    except Exception as e:
        logger.error(f"[FAIL] Gender detection failed: {str(e)}")
        return False


def test_full_audio_processing(audio_path: Path):
    """Test 6: Full audio processing."""
    print_separator("TEST 6: Full Audio Processing")
    
    try:
        service = create_segmentation_service()
        result = service.process_audio(audio_path, segment_duration=2.0)
        
        logger.info(f"[OK] Audio processed successfully")
        
        print(f"Audio ID: {result.audio_id}")
        print(f"Duration: {result.duration:.2f}s")
        print(f"Total Segments: {len(result.segments)}")
        print(f"Processing Time: {result.metadata['processing_time']}s")
        
        # Display first few segments
        print("\nFirst 5 Segments:")
        for i, seg in enumerate(result.segments[:5], 1):
            print(f"  {i}. [{seg.start:.2f}s - {seg.end:.2f}s] "
                  f"Type: {seg.audio_type:>8} | "
                  f"Gender: {seg.gender or 'N/A':>7} | "
                  f"Conf: {seg.confidence:.2f}")
        
        # Get statistics
        stats = service.get_statistics(result)
        print("\nStatistics:")
        print(f"  Speech Segments: {stats['audio_type_counts'].get('speech', 0)}")
        print(f"  Music Segments: {stats['audio_type_counts'].get('music', 0)}")
        print(f"  Noise Segments: {stats['audio_type_counts'].get('noise', 0)}")
        print(f"  Silence Segments: {stats['audio_type_counts'].get('silence', 0)}")
        
        if stats.get('gender_counts'):
            print(f"  Male Speakers: {stats['gender_counts'].get('male', 0)}")
            print(f"  Female Speakers: {stats['gender_counts'].get('female', 0)}")
        
        print(f"  Speech Percentage: {stats['speech_percentage']:.1f}%")
        print(f"  Average Confidence: {stats['average_confidence']:.2f}")
        
        return True, result
    except Exception as e:
        logger.error(f"[FAIL] Full audio processing failed: {str(e)}")
        import traceback
        traceback.print_exc()
        return False, None


def test_diarization_integration(audio_path: Path):
    """Test 7: Integration with diarization results."""
    print_separator("TEST 7: Diarization Integration")
    
    try:
        # Mock diarization result
        mock_diarization = {
            "audio_id": "test-123",
            "segments": [
                {"start_time": 0.0, "end_time": 3.5, "speaker_id": "SPEAKER_00"},
                {"start_time": 3.5, "end_time": 7.2, "speaker_id": "SPEAKER_01"},
                {"start_time": 7.2, "end_time": 10.0, "speaker_id": "SPEAKER_00"},
            ]
        }
        
        service = create_segmentation_service()
        result = service.process_with_diarization(audio_path, mock_diarization)
        
        logger.info("[OK] Diarization integration successful")
        
        print(f"Processed {len(result.segments)} diarization segments")
        print("\nSegments with Speaker Info:")
        for i, seg in enumerate(result.segments, 1):
            speaker = mock_diarization['segments'][i-1]['speaker_id']
            print(f"  {speaker}: [{seg.start:.2f}s - {seg.end:.2f}s] "
                  f"Type: {seg.audio_type:>8} | Gender: {seg.gender or 'N/A':>7}")
        
        return True
    except FileNotFoundError:
        logger.warning("[FAIL] Audio file not found for diarization test")
        return False
    except Exception as e:
        logger.error(f"[FAIL] Diarization integration failed: {str(e)}")
        return False


def save_result_to_file(result, output_path: Path):
    """Save result to JSON file."""
    try:
        output_path.parent.mkdir(parents=True, exist_ok=True)
        
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(result.to_dict(), f, indent=2)
        
        logger.info(f"[OK] Results saved to: {output_path}")
        print(f"\n[OK] Results saved to: {output_path}")
        return True
    except Exception as e:
        logger.error(f"[FAIL] Failed to save results: {str(e)}")
        return False


def main():
    """Run all tests."""
    print_separator("HAWK-EAR SEGMENTATION SERVICE - TEST SUITE")
    
    # Test 1: Service initialization
    if not test_service_initialization():
        print("\n[FAIL] CRITICAL: Service initialization failed. Stopping tests.")
        return
    
    # Find test audio file
    backend_root = Path(__file__).parent.parent
    test_audio_paths = [
        backend_root / "tests" / "fixtures" / "sample_audio.wav",
        backend_root / "tests" / "fixtures" / "test_audio.wav",
        backend_root / "sample_audio.wav",
        Path("sample_audio.wav"),
    ]
    
    audio_path = None
    for path in test_audio_paths:
        if path.exists():
            audio_path = path
            break
    
    if not audio_path:
        logger.warning("[WARN] No test audio file found. Skipping audio tests.")
        print("\n[WARN] No test audio file found at expected locations:")
        for path in test_audio_paths:
            print(f"  - {path}")
        print("\nPlace a test audio file at one of these locations to run full tests.")
        print("\n[OK] Service initialization tests passed!")
        return
    
    # Test 2: Audio loading
    success, audio, duration = test_audio_loading(audio_path)
    if not success:
        print("\n[FAIL] Audio loading failed. Stopping audio tests.")
        return
    
    # Test 3: Feature extraction
    success, features = test_feature_extraction(audio, duration)
    if not success:
        print("\n[FAIL] Feature extraction failed. Stopping tests.")
        return
    
    # Test 4: Audio type classification
    success, audio_type = test_audio_type_classification(features)
    if not success:
        print("\n[FAIL] Audio type classification failed.")
        return
    
    # Test 5: Gender detection
    test_gender_detection(features, audio_type)
    
    # Test 6: Full audio processing
    success, result = test_full_audio_processing(audio_path)
    if success and result:
        # Save results
        output_path = backend_root / "tests" / "fixtures" / "segmentation_result.json"
        save_result_to_file(result, output_path)
    
    # Test 7: Diarization integration
    test_diarization_integration(audio_path)
    
    # Summary
    print_separator("TEST SUMMARY")
    print("[OK] All tests completed!")
    print("\nNext Steps:")
    print("1. Review the results in tests/fixtures/segmentation_result.json")
    print("2. Test with your own audio files")
    print("3. Run benchmark_segmentation.py for performance metrics")
    print("4. Integrate with Module 1 (Diarization) for complete pipeline")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n[WARN] Tests interrupted by user")
    except Exception as e:
        logger.error(f"[FAIL] Test suite failed: {str(e)}", exc_info=True)
        print(f"\n[FAIL] FATAL ERROR: {str(e)}")
