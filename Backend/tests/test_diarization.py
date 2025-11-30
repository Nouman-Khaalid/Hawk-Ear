"""
Hawk-Ear Diarization Module Tests
==================================
Comprehensive test suite for the speaker diarization service.

Run with: pytest Backend/tests/test_diarization.py -v
"""

import os
import sys
import time
import json
import tempfile
import wave
import struct
from pathlib import Path
from typing import Optional
from unittest.mock import Mock, patch, MagicMock

import pytest

# Add backend to path
BACKEND_DIR = Path(__file__).parent.parent
sys.path.insert(0, str(BACKEND_DIR))

# Import after path setup
from app.services.diarization import (
    DiarizationService,
    SpeakerSegment,
    SpeakerTransition,
    DiarizationResult,
    DiarizationError,
    ModelNotLoadedError,
    AudioProcessingError,
    InvalidAudioError,
    create_diarization_service,
)


# =============================================================================
# TEST FIXTURES
# =============================================================================

@pytest.fixture
def model_path():
    """Get the path to the trained model checkpoint."""
    possible_paths = [
        BACKEND_DIR / "models" / "diarization",
        Path("Backend/models/diarization"),
    ]

    for base_path in possible_paths:
        if base_path.exists():
            ckpt_files = list(base_path.glob("*.ckpt"))
            if ckpt_files:
                return str(ckpt_files[0])

    pytest.skip("Model checkpoint not found")


@pytest.fixture
def diarization_service(model_path):
    """Create a DiarizationService instance."""
    service = DiarizationService(model_path=model_path)
    return service


@pytest.fixture
def loaded_service(diarization_service):
    """Create a loaded DiarizationService instance."""
    try:
        diarization_service.load_model()
        yield diarization_service
    finally:
        diarization_service.unload_model()


@pytest.fixture
def sample_segments():
    """Create sample speaker segments for testing."""
    return [
        SpeakerSegment(
            start_time=0.0,
            end_time=2.5,
            speaker_id="SPEAKER_00",
            confidence=0.95,
            speech_type="clean"
        ),
        SpeakerSegment(
            start_time=2.3,
            end_time=4.8,
            speaker_id="SPEAKER_01",
            confidence=0.92,
            speech_type="overlap"
        ),
        SpeakerSegment(
            start_time=5.0,
            end_time=7.5,
            speaker_id="SPEAKER_00",
            confidence=0.89,
            speech_type="clean"
        ),
        SpeakerSegment(
            start_time=7.5,
            end_time=10.0,
            speaker_id="SPEAKER_02",
            confidence=0.91,
            speech_type="clean"
        ),
    ]


@pytest.fixture
def temp_audio_file():
    """Create a temporary WAV audio file for testing."""
    # Create a simple sine wave audio file
    sample_rate = 16000
    duration = 3.0  # seconds
    frequency = 440  # Hz (A4 note)

    num_samples = int(sample_rate * duration)

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        temp_path = f.name

    # Write WAV file
    with wave.open(temp_path, "wb") as wav_file:
        wav_file.setnchannels(1)  # Mono
        wav_file.setsampwidth(2)  # 16-bit
        wav_file.setframerate(sample_rate)

        # Generate simple audio (silence with some noise)
        import random
        for _ in range(num_samples):
            # Low amplitude noise to simulate silence/speech
            sample = int(random.uniform(-1000, 1000))
            wav_file.writeframes(struct.pack("<h", sample))

    yield temp_path

    # Cleanup
    try:
        os.unlink(temp_path)
    except Exception:
        pass


@pytest.fixture
def multi_speaker_audio_file():
    """Create a longer audio file simulating multiple speakers."""
    sample_rate = 16000
    duration = 10.0  # seconds

    num_samples = int(sample_rate * duration)

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        temp_path = f.name

    with wave.open(temp_path, "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)

        import random
        for i in range(num_samples):
            # Vary amplitude to simulate different speakers
            t = i / sample_rate
            if t < 3:
                amplitude = 2000
            elif t < 6:
                amplitude = 3000
            else:
                amplitude = 2500

            sample = int(random.uniform(-amplitude, amplitude))
            wav_file.writeframes(struct.pack("<h", sample))

    yield temp_path

    try:
        os.unlink(temp_path)
    except Exception:
        pass


# =============================================================================
# TEST: MODEL LOADING
# =============================================================================

class TestModelLoading:
    """Tests for model loading functionality."""

    def test_service_initialization(self, model_path):
        """Test that service initializes correctly."""
        service = DiarizationService(model_path=model_path)

        assert service is not None
        assert not service.is_loaded
        assert service.model_path == model_path

    def test_service_initialization_without_path(self):
        """Test service initialization without explicit path."""
        service = DiarizationService()

        assert service is not None
        assert not service.is_loaded

    def test_model_loading(self, diarization_service):
        """Test that model loads successfully."""
        # This test requires dependencies to be installed
        try:
            result = diarization_service.load_model()

            assert result is True
            assert diarization_service.is_loaded

        except ImportError as e:
            pytest.skip(f"Dependencies not installed: {e}")
        except RuntimeError as e:
            # May fail if HF token not available
            if "401" in str(e) or "auth" in str(e).lower():
                pytest.skip("HuggingFace authentication required")
            raise

    def test_model_already_loaded(self, diarization_service):
        """Test loading an already loaded model."""
        try:
            diarization_service.load_model()
            result = diarization_service.load_model()  # Load again

            assert result is True
            assert diarization_service.is_loaded

        except (ImportError, RuntimeError) as e:
            pytest.skip(f"Model loading not available: {e}")

    def test_model_unload(self, diarization_service):
        """Test model unloading."""
        try:
            diarization_service.load_model()
            diarization_service.unload_model()

            assert not diarization_service.is_loaded

        except (ImportError, RuntimeError) as e:
            pytest.skip(f"Model loading not available: {e}")


# =============================================================================
# TEST: MODEL INFO
# =============================================================================

class TestModelInfo:
    """Tests for model information retrieval."""

    def test_get_model_info(self, diarization_service):
        """Test getting model information."""
        info = diarization_service.get_model_info()

        assert info is not None
        assert "model" in info
        assert "service" in info
        assert "requirements" in info

    def test_model_info_contains_der(self, diarization_service):
        """Test that model info contains DER metric."""
        info = diarization_service.get_model_info()

        assert "der" in info["model"]
        assert info["model"]["der"] == 0.0752

    def test_model_info_contains_training_details(self, diarization_service):
        """Test that model info contains training details."""
        info = diarization_service.get_model_info()

        assert info["model"]["training_dataset"] == "VoxConverse"
        assert info["model"]["best_epoch"] == 6
        assert info["model"]["trainable_parameters"] == "682K"

    def test_model_info_contains_service_status(self, diarization_service):
        """Test that model info shows correct service status."""
        info = diarization_service.get_model_info()

        assert "is_loaded" in info["service"]
        assert "device" in info["service"]
        assert "sample_rate" in info["service"]


# =============================================================================
# TEST: AUDIO PREPROCESSING
# =============================================================================

class TestAudioPreprocessing:
    """Tests for audio preprocessing functionality."""

    def test_preprocess_valid_audio(self, diarization_service, temp_audio_file):
        """Test preprocessing a valid audio file."""
        try:
            audio, duration = diarization_service._preprocess_audio(temp_audio_file)

            assert audio is not None
            assert duration > 0
            assert duration >= 0.5  # Min duration

        except ImportError as e:
            pytest.skip(f"Audio libraries not installed: {e}")

    def test_preprocess_nonexistent_file(self, diarization_service):
        """Test preprocessing a nonexistent file."""
        with pytest.raises(InvalidAudioError) as exc_info:
            diarization_service._preprocess_audio("/nonexistent/file.wav")

        assert "not found" in str(exc_info.value).lower()

    def test_preprocess_invalid_extension(self, diarization_service):
        """Test preprocessing a file with invalid extension."""
        with tempfile.NamedTemporaryFile(suffix=".txt", delete=False) as f:
            f.write(b"not audio")
            temp_path = f.name

        try:
            with pytest.raises(InvalidAudioError) as exc_info:
                diarization_service._preprocess_audio(temp_path)

            assert "unsupported" in str(exc_info.value).lower()
        finally:
            os.unlink(temp_path)

    def test_preprocess_short_audio(self, diarization_service):
        """Test preprocessing audio that's too short."""
        # Create very short audio file
        sample_rate = 16000
        duration = 0.1  # 100ms - below minimum

        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
            temp_path = f.name

        with wave.open(temp_path, "wb") as wav_file:
            wav_file.setnchannels(1)
            wav_file.setsampwidth(2)
            wav_file.setframerate(sample_rate)

            num_samples = int(sample_rate * duration)
            for _ in range(num_samples):
                wav_file.writeframes(struct.pack("<h", 0))

        try:
            with pytest.raises(InvalidAudioError) as exc_info:
                diarization_service._preprocess_audio(temp_path)

            assert "too short" in str(exc_info.value).lower()

        except ImportError:
            pytest.skip("Audio libraries not installed")
        finally:
            os.unlink(temp_path)


# =============================================================================
# TEST: SPEAKER TRANSITIONS
# =============================================================================

class TestSpeakerTransitions:
    """Tests for speaker transition tracking."""

    def test_track_transitions_basic(self, diarization_service, sample_segments):
        """Test basic transition tracking."""
        transitions = diarization_service.track_speaker_transitions(sample_segments)

        assert len(transitions) > 0
        assert all(isinstance(t, SpeakerTransition) for t in transitions)

    def test_track_transitions_empty_segments(self, diarization_service):
        """Test transition tracking with empty segments."""
        transitions = diarization_service.track_speaker_transitions([])

        assert transitions == []

    def test_track_transitions_single_segment(self, diarization_service):
        """Test transition tracking with single segment."""
        segments = [
            SpeakerSegment(
                start_time=0.0,
                end_time=5.0,
                speaker_id="SPEAKER_00",
                confidence=0.9
            )
        ]

        transitions = diarization_service.track_speaker_transitions(segments)

        assert transitions == []

    def test_transition_types(self, diarization_service, sample_segments):
        """Test that transitions are classified correctly."""
        transitions = diarization_service.track_speaker_transitions(sample_segments)

        # Should have both clean_switch and overlap transitions
        transition_types = [t.transition_type for t in transitions]
        assert "clean_switch" in transition_types or "overlap" in transition_types

    def test_transition_from_dict(self, diarization_service):
        """Test transition tracking from dict segments."""
        segments = [
            {"start_time": 0.0, "end_time": 2.0, "speaker_id": "A", "confidence": 0.9},
            {"start_time": 2.5, "end_time": 4.0, "speaker_id": "B", "confidence": 0.9},
        ]

        transitions = diarization_service.track_speaker_transitions(segments)

        assert len(transitions) == 1
        assert transitions[0].from_speaker == "A"
        assert transitions[0].to_speaker == "B"

    def test_same_speaker_no_transition(self, diarization_service):
        """Test that same speaker doesn't create transition."""
        segments = [
            SpeakerSegment(start_time=0.0, end_time=2.0, speaker_id="A", confidence=0.9),
            SpeakerSegment(start_time=2.5, end_time=4.0, speaker_id="A", confidence=0.9),
        ]

        transitions = diarization_service.track_speaker_transitions(segments)

        assert len(transitions) == 0


# =============================================================================
# TEST: PROCESSING LATENCY
# =============================================================================

class TestProcessingLatency:
    """Tests for processing latency requirements."""

    @pytest.mark.slow
    def test_processing_latency_requirement(self, loaded_service, temp_audio_file):
        """Test that processing meets <2 second latency requirement."""
        # Skip if model not properly loaded
        if not loaded_service.is_loaded:
            pytest.skip("Model not loaded")

        start_time = time.time()
        result = loaded_service.process_audio(temp_audio_file)
        latency = time.time() - start_time

        assert latency < 2.0, f"Latency {latency:.2f}s exceeds 2s requirement"
        assert "processing_time_ms" in result["metadata"]

    def test_processing_time_in_metadata(self, loaded_service, temp_audio_file):
        """Test that processing time is included in metadata."""
        if not loaded_service.is_loaded:
            pytest.skip("Model not loaded")

        result = loaded_service.process_audio(temp_audio_file)

        assert "metadata" in result
        assert "processing_time_ms" in result["metadata"]
        assert isinstance(result["metadata"]["processing_time_ms"], int)


# =============================================================================
# TEST: OUTPUT FORMAT
# =============================================================================

class TestOutputFormat:
    """Tests for output format validation."""

    def test_output_has_required_fields(self, loaded_service, temp_audio_file):
        """Test that output has all required fields."""
        if not loaded_service.is_loaded:
            pytest.skip("Model not loaded")

        result = loaded_service.process_audio(temp_audio_file)

        # Required top-level fields
        assert "audio_id" in result
        assert "timestamp" in result
        assert "duration" in result
        assert "num_speakers" in result
        assert "segments" in result
        assert "speaker_transitions" in result
        assert "metadata" in result

    def test_segment_format(self, loaded_service, temp_audio_file):
        """Test that segments have correct format."""
        if not loaded_service.is_loaded:
            pytest.skip("Model not loaded")

        result = loaded_service.process_audio(temp_audio_file)

        for segment in result["segments"]:
            assert "start_time" in segment
            assert "end_time" in segment
            assert "speaker_id" in segment
            assert "confidence" in segment
            assert "speech_type" in segment

            # Validate types
            assert isinstance(segment["start_time"], float)
            assert isinstance(segment["end_time"], float)
            assert isinstance(segment["speaker_id"], str)
            assert isinstance(segment["confidence"], float)

    def test_metadata_format(self, loaded_service, temp_audio_file):
        """Test that metadata has correct format."""
        if not loaded_service.is_loaded:
            pytest.skip("Model not loaded")

        result = loaded_service.process_audio(temp_audio_file)

        metadata = result["metadata"]
        assert "processing_time_ms" in metadata
        assert "model_version" in metadata
        assert "der_estimate" in metadata

    def test_output_json_serializable(self, loaded_service, temp_audio_file):
        """Test that output is JSON serializable."""
        if not loaded_service.is_loaded:
            pytest.skip("Model not loaded")

        result = loaded_service.process_audio(temp_audio_file)

        # Should not raise
        json_str = json.dumps(result)
        parsed = json.loads(json_str)

        assert parsed == result

    def test_speaker_id_format(self, loaded_service, temp_audio_file):
        """Test that speaker IDs follow expected format."""
        if not loaded_service.is_loaded:
            pytest.skip("Model not loaded")

        result = loaded_service.process_audio(temp_audio_file)

        for segment in result["segments"]:
            # Speaker ID should be a string
            assert isinstance(segment["speaker_id"], str)
            # Should not be empty
            assert len(segment["speaker_id"]) > 0


# =============================================================================
# TEST: DATA CLASSES
# =============================================================================

class TestDataClasses:
    """Tests for data class functionality."""

    def test_speaker_segment_to_dict(self):
        """Test SpeakerSegment to_dict method."""
        segment = SpeakerSegment(
            start_time=0.0,
            end_time=2.5,
            speaker_id="SPEAKER_00",
            confidence=0.95,
            speech_type="clean"
        )

        result = segment.to_dict()

        assert result["start_time"] == 0.0
        assert result["end_time"] == 2.5
        assert result["speaker_id"] == "SPEAKER_00"
        assert result["confidence"] == 0.95
        assert result["speech_type"] == "clean"

    def test_speaker_segment_duration(self):
        """Test SpeakerSegment duration property."""
        segment = SpeakerSegment(
            start_time=1.5,
            end_time=4.0,
            speaker_id="SPEAKER_00",
            confidence=0.9
        )

        assert segment.duration == 2.5

    def test_speaker_transition_to_dict(self):
        """Test SpeakerTransition to_dict method."""
        transition = SpeakerTransition(
            timestamp=2.5,
            from_speaker="SPEAKER_00",
            to_speaker="SPEAKER_01",
            transition_type="clean_switch",
            overlap_duration=0.0
        )

        result = transition.to_dict()

        assert result["timestamp"] == 2.5
        assert result["from_speaker"] == "SPEAKER_00"
        assert result["to_speaker"] == "SPEAKER_01"
        assert result["transition_type"] == "clean_switch"

    def test_diarization_result_to_dict(self, sample_segments):
        """Test DiarizationResult to_dict method."""
        transitions = [
            SpeakerTransition(
                timestamp=2.3,
                from_speaker="SPEAKER_00",
                to_speaker="SPEAKER_01",
                transition_type="overlap"
            )
        ]

        result = DiarizationResult(
            audio_id="test_001",
            timestamp="2025-01-20T12:00:00Z",
            duration=10.0,
            num_speakers=3,
            segments=sample_segments,
            speaker_transitions=transitions,
            metadata={"processing_time_ms": 500}
        )

        dict_result = result.to_dict()

        assert dict_result["audio_id"] == "test_001"
        assert dict_result["duration"] == 10.0
        assert dict_result["num_speakers"] == 3
        assert len(dict_result["segments"]) == 4
        assert len(dict_result["speaker_transitions"]) == 1


# =============================================================================
# TEST: EXCEPTIONS
# =============================================================================

class TestExceptions:
    """Tests for exception handling."""

    def test_model_not_loaded_error(self, diarization_service, temp_audio_file):
        """Test that processing without loading raises error."""
        with pytest.raises(ModelNotLoadedError):
            diarization_service.process_audio(temp_audio_file)

    def test_invalid_audio_error_message(self, diarization_service):
        """Test InvalidAudioError message."""
        error = InvalidAudioError("Test error message")
        assert str(error) == "Test error message"

    def test_diarization_error_inheritance(self):
        """Test that custom exceptions inherit correctly."""
        assert issubclass(ModelNotLoadedError, DiarizationError)
        assert issubclass(AudioProcessingError, DiarizationError)
        assert issubclass(InvalidAudioError, DiarizationError)


# =============================================================================
# TEST: CONTEXT MANAGER
# =============================================================================

class TestContextManager:
    """Tests for context manager functionality."""

    def test_context_manager_loads_model(self, model_path):
        """Test that context manager loads model on enter."""
        try:
            with DiarizationService(model_path=model_path) as service:
                assert service.is_loaded
        except (ImportError, RuntimeError) as e:
            pytest.skip(f"Context manager test skipped: {e}")

    def test_context_manager_unloads_on_exit(self, model_path):
        """Test that context manager unloads model on exit."""
        try:
            service = DiarizationService(model_path=model_path)
            with service:
                pass  # Enter and exit

            # After exit, should be unloaded
            assert not service.is_loaded
        except (ImportError, RuntimeError) as e:
            pytest.skip(f"Context manager test skipped: {e}")


# =============================================================================
# TEST: FACTORY FUNCTION
# =============================================================================

class TestFactoryFunction:
    """Tests for factory function."""

    def test_create_service_auto_load_false(self, model_path):
        """Test creating service without auto-loading."""
        service = create_diarization_service(
            model_path=model_path,
            auto_load=False
        )

        assert service is not None
        assert not service.is_loaded

    def test_create_service_auto_load_true(self, model_path):
        """Test creating service with auto-loading."""
        try:
            service = create_diarization_service(
                model_path=model_path,
                auto_load=True
            )

            assert service is not None
            assert service.is_loaded

            service.unload_model()

        except (ImportError, RuntimeError) as e:
            pytest.skip(f"Auto-load test skipped: {e}")


# =============================================================================
# INTEGRATION TESTS
# =============================================================================

class TestIntegration:
    """Integration tests for end-to-end functionality."""

    @pytest.mark.slow
    def test_full_pipeline(self, loaded_service, multi_speaker_audio_file):
        """Test full diarization pipeline."""
        if not loaded_service.is_loaded:
            pytest.skip("Model not loaded")

        result = loaded_service.process_audio(
            multi_speaker_audio_file,
            audio_id="integration_test_001"
        )

        # Verify result structure
        assert result["audio_id"] == "integration_test_001"
        assert result["duration"] > 0
        assert result["num_speakers"] >= 1
        assert len(result["segments"]) >= 1
        assert result["metadata"]["processing_time_ms"] > 0

        # Verify timestamps are valid
        for segment in result["segments"]:
            assert segment["start_time"] >= 0
            assert segment["end_time"] <= result["duration"]
            assert segment["end_time"] > segment["start_time"]

    @pytest.mark.slow
    def test_multiple_files_processing(self, loaded_service, temp_audio_file):
        """Test processing multiple files sequentially."""
        if not loaded_service.is_loaded:
            pytest.skip("Model not loaded")

        results = []
        for i in range(3):
            result = loaded_service.process_audio(
                temp_audio_file,
                audio_id=f"batch_{i}"
            )
            results.append(result)

        assert len(results) == 3
        assert all(r["audio_id"].startswith("batch_") for r in results)


# =============================================================================
# MAIN
# =============================================================================

if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
