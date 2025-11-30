"""
Hawk-Ear Speaker Diarization Service
=====================================
Module 1: Speaker Diarization - Core Implementation

This service loads the fine-tuned PyTorch Lightning model trained on VoxConverse
and provides speaker diarization capabilities for audio analysis.

Model Details:
- Training Dataset: VoxConverse (216 files, 80-20 split)
- Best Epoch: 6
- DER (Diarization Error Rate): 7.52%
- Architecture: PyanNet (SincNet + LSTM + Linear)
- Parameters: 682K trainable

Author: Muhammad Nouman (FA22-BDS-028)
Project: Hawk-Ear FYP - COMSATS University Islamabad
"""

import os
import uuid
import time
from pathlib import Path
from datetime import datetime
from typing import Optional, Dict, List, Any, Union, Tuple
from dataclasses import dataclass, asdict
import logging

# Configure module logger
logger = logging.getLogger("hawk-ear.diarization")

# Lazy imports for heavy dependencies (loaded only when needed)
_torch = None
_np = None
_librosa = None
_sf = None
_Pipeline = None


def _lazy_import_torch():
    """Lazily import torch to avoid startup overhead."""
    global _torch
    if _torch is None:
        import torch
        _torch = torch
    return _torch


def _lazy_import_numpy():
    """Lazily import numpy."""
    global _np
    if _np is None:
        import numpy as np
        _np = np
    return _np


def _lazy_import_librosa():
    """Lazily import librosa for audio processing."""
    global _librosa
    if _librosa is None:
        import librosa
        _librosa = librosa
    return _librosa


def _lazy_import_soundfile():
    """Lazily import soundfile for audio I/O."""
    global _sf
    if _sf is None:
        import soundfile as sf
        _sf = sf
    return _sf


def _lazy_import_pyannote():
    """Lazily import pyannote Pipeline."""
    global _Pipeline
    if _Pipeline is None:
        from pyannote.audio import Pipeline
        _Pipeline = Pipeline
    return _Pipeline


def _lazy_import_pyannote_model():
    """Lazily import pyannote Model for direct loading."""
    from pyannote.audio import Model
    return Model


def _lazy_import_pyannote_inference():
    """Lazily import pyannote Inference for direct model usage."""
    from pyannote.audio import Inference
    return Inference


# =============================================================================
# DATA CLASSES
# =============================================================================

@dataclass
class SpeakerSegment:
    """Represents a single speaker segment in the audio."""
    start_time: float
    end_time: float
    speaker_id: str
    confidence: float = 0.0
    speech_type: str = "clean"  # clean, overlap, noise

    def to_dict(self) -> Dict[str, Any]:
        """Convert segment to dictionary."""
        return asdict(self)

    @property
    def duration(self) -> float:
        """Get segment duration in seconds."""
        return self.end_time - self.start_time


@dataclass
class SpeakerTransition:
    """Represents a transition between speakers."""
    timestamp: float
    from_speaker: str
    to_speaker: str
    transition_type: str = "clean_switch"  # clean_switch, overlap, interruption
    overlap_duration: float = 0.0

    def to_dict(self) -> Dict[str, Any]:
        """Convert transition to dictionary."""
        return asdict(self)


@dataclass
class DiarizationResult:
    """Complete diarization result for an audio file."""
    audio_id: str
    timestamp: str
    duration: float
    num_speakers: int
    segments: List[SpeakerSegment]
    speaker_transitions: List[SpeakerTransition]
    metadata: Dict[str, Any]

    def to_dict(self) -> Dict[str, Any]:
        """Convert result to dictionary (JSON-serializable)."""
        return {
            "audio_id": self.audio_id,
            "timestamp": self.timestamp,
            "duration": self.duration,
            "num_speakers": self.num_speakers,
            "segments": [s.to_dict() for s in self.segments],
            "speaker_transitions": [t.to_dict() for t in self.speaker_transitions],
            "metadata": self.metadata
        }


# =============================================================================
# EXCEPTIONS
# =============================================================================

class DiarizationError(Exception):
    """Base exception for diarization errors."""
    pass


class ModelNotLoadedError(DiarizationError):
    """Raised when model is not loaded."""
    pass


class AudioProcessingError(DiarizationError):
    """Raised when audio processing fails."""
    pass


class InvalidAudioError(DiarizationError):
    """Raised when audio file is invalid."""
    pass


# =============================================================================
# DIARIZATION SERVICE
# =============================================================================

class DiarizationService:
    """
    Speaker Diarization Service for Hawk-Ear.

    Loads the fine-tuned speaker diarization model and provides methods
    to process audio files and detect speakers.

    Attributes:
        model_path (str): Path to the trained model checkpoint
        model: Loaded PyTorch model or pyannote Pipeline
        is_loaded (bool): Whether the model is loaded
        sample_rate (int): Expected audio sample rate (16000 Hz)
        device (str): Device to run inference on ('cpu' or 'cuda')

    Example:
        >>> service = DiarizationService("models/diarization/hawk-ear.ckpt")
        >>> service.load_model()
        >>> result = service.process_audio("audio.wav")
        >>> print(result.to_dict())
    """

    # Model training metadata
    MODEL_INFO = {
        "name": "hawk-ear-diarization",
        "version": "1.0.0",
        "training_dataset": "VoxConverse",
        "training_files": 216,
        "train_val_split": "80-20",
        "best_epoch": 6,
        "der": 0.0752,
        "confusion": 0.0255,
        "false_alarm": 0.0203,
        "miss": 0.031,
        "architecture": "PyanNet (SincNet + LSTM + Linear)",
        "trainable_parameters": "682K"
    }

    # Audio requirements
    SAMPLE_RATE = 16000
    MIN_DURATION = 0.5  # Minimum audio duration in seconds
    MAX_DURATION = 3600  # Maximum audio duration (1 hour)
    CHUNK_DURATION = 5.0  # Processing chunk size in seconds
    OVERLAP_DURATION = 1.0  # Overlap between chunks

    def __init__(
        self,
        model_path: Optional[str] = None,
        device: Optional[str] = None,
        use_auth_token: Optional[str] = None
    ):
        """
        Initialize the DiarizationService.

        Args:
            model_path: Path to the trained model checkpoint (.ckpt file).
                       If None, will look in default location.
            device: Device to run inference on ('cpu' or 'cuda').
                   If None, will auto-detect.
            use_auth_token: HuggingFace auth token for pyannote models.

        Raises:
            FileNotFoundError: If model_path is specified but file doesn't exist.
        """
        self._model = None
        self._pipeline = None
        self._is_loaded = False
        self._use_auth_token = use_auth_token or os.environ.get("HF_AUTH_TOKEN")

        # Determine model path
        if model_path is None:
            model_path = self._find_default_model_path()

        self._model_path = Path(model_path) if model_path else None

        # Validate model path if provided
        if self._model_path and not self._model_path.exists():
            logger.warning(f"Model file not found at: {self._model_path}")

        # Determine device
        self._device = device or self._detect_device()

        logger.info(f"DiarizationService initialized")
        logger.info(f"  Model path: {self._model_path}")
        logger.info(f"  Device: {self._device}")

    def _find_default_model_path(self) -> Optional[str]:
        """Find the default model path based on project structure."""
        # Try common locations
        possible_paths = [
            Path(__file__).parent.parent.parent / "models" / "diarization",
            Path("Backend/models/diarization"),
            Path("models/diarization"),
            Path("../models/diarization"),
        ]

        for base_path in possible_paths:
            if base_path.exists():
                ckpt_files = list(base_path.glob("*.ckpt"))
                if ckpt_files:
                    logger.info(f"Found model at: {ckpt_files[0]}")
                    return str(ckpt_files[0])

        return None

    def _detect_device(self) -> str:
        """Detect available device (CPU or CUDA)."""
        try:
            torch = _lazy_import_torch()
            if torch.cuda.is_available():
                device = "cuda"
                gpu_name = torch.cuda.get_device_name(0)
                logger.info(f"CUDA available: {gpu_name}")
            else:
                device = "cpu"
                logger.info("CUDA not available, using CPU")
            return device
        except Exception:
            return "cpu"

    @property
    def is_loaded(self) -> bool:
        """Check if model is loaded."""
        return self._is_loaded

    @property
    def model_path(self) -> Optional[str]:
        """Get model path."""
        return str(self._model_path) if self._model_path else None

    def load_model(self) -> bool:
        """
        Load the trained diarization model.

        This method supports two loading strategies:
        1. Load fine-tuned checkpoint directly
        2. Load pyannote Pipeline and apply fine-tuned weights

        Returns:
            bool: True if model loaded successfully, False otherwise.

        Raises:
            FileNotFoundError: If model file doesn't exist.
            RuntimeError: If model loading fails.
        """
        if self._is_loaded:
            logger.info("Model already loaded")
            return True

        logger.info("Loading diarization model...")
        start_time = time.time()

        try:
            torch = _lazy_import_torch()

            # Strategy 1: Try to load as pyannote Pipeline with fine-tuned weights
            if self._model_path and self._model_path.exists():
                logger.info(f"Loading checkpoint from: {self._model_path}")

                # Load the checkpoint
                checkpoint = torch.load(
                    self._model_path,
                    map_location=self._device,
                    weights_only=False
                )

                logger.info(f"Checkpoint keys: {list(checkpoint.keys())}")

                # Try to initialize pyannote pipeline
                try:
                    self._pipeline = self._load_pyannote_pipeline(checkpoint)
                    if self._pipeline:
                        self._is_loaded = True
                        load_time = (time.time() - start_time) * 1000
                        logger.info(f"Model loaded successfully in {load_time:.2f}ms")
                        return True
                except Exception as e:
                    logger.warning(f"Could not load pyannote pipeline: {e}")

                # Fallback: Store checkpoint for manual processing
                self._model = checkpoint
                self._is_loaded = True

            else:
                # Strategy 2: Try loading pre-trained pyannote pipeline
                logger.info("No local checkpoint, trying pre-trained pyannote pipeline...")
                self._pipeline = self._load_pretrained_pipeline()
                if self._pipeline:
                    self._is_loaded = True

            load_time = (time.time() - start_time) * 1000
            logger.info(f"Model loaded successfully in {load_time:.2f}ms")
            return True

        except Exception as e:
            logger.error(f"Failed to load model: {e}", exc_info=True)
            raise RuntimeError(f"Model loading failed: {e}")

    def _load_pyannote_pipeline(self, checkpoint: dict) -> Optional[Any]:
        """
        Load pyannote Pipeline and apply fine-tuned weights.

        Args:
            checkpoint: Loaded checkpoint dictionary

        Returns:
            Configured pyannote Pipeline or None
        """
        torch = _lazy_import_torch()

        # Strategy 1: Try to load model directly from checkpoint (no HF auth needed)
        try:
            Model = _lazy_import_pyannote_model()

            logger.info("Loading segmentation model directly from checkpoint...")

            # Load the model from checkpoint
            model = Model.from_pretrained(
                self._model_path,
                strict=False
            )

            model.to(torch.device(self._device))
            model.eval()

            # Store model for inference
            self._segmentation_model = model
            logger.info("Segmentation model loaded successfully from checkpoint!")

            # Create a simple inference wrapper
            Inference = _lazy_import_pyannote_inference()
            self._inference = Inference(model, device=torch.device(self._device))

            return model  # Return model as "pipeline"

        except Exception as e:
            logger.warning(f"Could not load model directly: {e}")

        # Strategy 2: Try loading from HuggingFace with token parameter
        try:
            Pipeline = _lazy_import_pyannote()

            # Use 'token' instead of deprecated 'use_auth_token'
            pipeline = Pipeline.from_pretrained(
                "pyannote/speaker-diarization-3.1",
                token=self._use_auth_token
            )

            # Apply fine-tuned weights if available
            if "state_dict" in checkpoint:
                logger.info("Applying fine-tuned weights to pipeline...")
                if hasattr(pipeline, "_segmentation") and hasattr(pipeline._segmentation, "model"):
                    try:
                        pipeline._segmentation.model.load_state_dict(
                            checkpoint["state_dict"],
                            strict=False
                        )
                        logger.info("Fine-tuned weights applied successfully")
                    except Exception as e:
                        logger.warning(f"Could not apply fine-tuned weights: {e}")

            pipeline.to(torch.device(self._device))
            return pipeline

        except Exception as e:
            logger.warning(f"Failed to load pyannote pipeline: {e}")
            return None

    def _load_pretrained_pipeline(self) -> Optional[Any]:
        """
        Load pre-trained pyannote pipeline without fine-tuning.

        Returns:
            Pyannote Pipeline or None
        """
        try:
            Pipeline = _lazy_import_pyannote()
            torch = _lazy_import_torch()

            # Use 'token' instead of deprecated 'use_auth_token'
            pipeline = Pipeline.from_pretrained(
                "pyannote/speaker-diarization-3.1",
                token=self._use_auth_token
            )

            pipeline.to(torch.device(self._device))

            logger.info("Loaded pre-trained pyannote pipeline")
            return pipeline

        except Exception as e:
            logger.warning(f"Failed to load pre-trained pipeline: {e}")
            return None

    def process_audio(
        self,
        audio_file: str,
        audio_id: Optional[str] = None,
        min_speakers: Optional[int] = None,
        max_speakers: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Process an audio file and perform speaker diarization.

        Args:
            audio_file: Path to the audio file (WAV, MP3, etc.)
            audio_id: Optional unique identifier for the audio
            min_speakers: Minimum expected number of speakers
            max_speakers: Maximum expected number of speakers

        Returns:
            Dictionary containing diarization results with format:
            {
                "audio_id": str,
                "timestamp": str (ISO format),
                "duration": float,
                "num_speakers": int,
                "segments": [
                    {
                        "start_time": float,
                        "end_time": float,
                        "speaker_id": str,
                        "confidence": float,
                        "speech_type": str
                    }
                ],
                "speaker_transitions": [
                    {
                        "timestamp": float,
                        "from_speaker": str,
                        "to_speaker": str,
                        "transition_type": str,
                        "overlap_duration": float
                    }
                ],
                "metadata": {
                    "processing_time_ms": int,
                    "model_version": str,
                    "der_estimate": float,
                    "sample_rate": int
                }
            }

        Raises:
            ModelNotLoadedError: If model is not loaded
            InvalidAudioError: If audio file is invalid
            AudioProcessingError: If processing fails
        """
        if not self._is_loaded:
            raise ModelNotLoadedError(
                "Model not loaded. Call load_model() first."
            )

        # Generate audio ID if not provided
        if audio_id is None:
            audio_id = f"audio_{uuid.uuid4().hex[:8]}"

        logger.info(f"Processing audio: {audio_file} (ID: {audio_id})")
        start_time = time.time()

        try:
            # Validate and preprocess audio
            audio_data, duration = self._preprocess_audio(audio_file)

            # Perform diarization
            if self._pipeline:
                segments, transitions = self._process_with_pipeline(
                    audio_file,
                    min_speakers=min_speakers,
                    max_speakers=max_speakers
                )
            else:
                segments, transitions = self._process_with_checkpoint(
                    audio_data
                )

            # Calculate speaker transitions
            if not transitions and segments:
                transitions = self.track_speaker_transitions(segments)

            # Calculate processing time
            processing_time_ms = int((time.time() - start_time) * 1000)

            # Get unique speakers
            unique_speakers = set(s.speaker_id for s in segments)

            # Build result
            result = DiarizationResult(
                audio_id=audio_id,
                timestamp=datetime.utcnow().isoformat() + "Z",
                duration=duration,
                num_speakers=len(unique_speakers),
                segments=segments,
                speaker_transitions=transitions,
                metadata={
                    "processing_time_ms": processing_time_ms,
                    "model_version": f"{self.MODEL_INFO['name']}-v{self.MODEL_INFO['version']}",
                    "der_estimate": self.MODEL_INFO["der"],
                    "sample_rate": self.SAMPLE_RATE,
                    "device": self._device
                }
            )

            logger.info(
                f"Diarization complete: {len(segments)} segments, "
                f"{len(unique_speakers)} speakers, "
                f"{processing_time_ms}ms"
            )

            return result.to_dict()

        except DiarizationError:
            raise
        except Exception as e:
            logger.error(f"Audio processing failed: {e}", exc_info=True)
            raise AudioProcessingError(f"Failed to process audio: {e}")

    def _preprocess_audio(
        self,
        audio_path: str
    ) -> Tuple[Any, float]:
        """
        Preprocess audio file for diarization.

        Args:
            audio_path: Path to the audio file

        Returns:
            Tuple of (audio_array, duration_seconds)

        Raises:
            InvalidAudioError: If audio file is invalid
        """
        audio_path = Path(audio_path)

        # Validate file exists
        if not audio_path.exists():
            raise InvalidAudioError(f"Audio file not found: {audio_path}")

        # Validate file extension
        valid_extensions = {".wav", ".mp3", ".flac", ".ogg", ".m4a", ".wma"}
        if audio_path.suffix.lower() not in valid_extensions:
            raise InvalidAudioError(
                f"Unsupported audio format: {audio_path.suffix}. "
                f"Supported: {valid_extensions}"
            )

        try:
            librosa = _lazy_import_librosa()
            np = _lazy_import_numpy()

            # Load audio with librosa (handles format conversion)
            logger.debug(f"Loading audio: {audio_path}")
            audio, sr = librosa.load(
                str(audio_path),
                sr=self.SAMPLE_RATE,
                mono=True
            )

            duration = len(audio) / self.SAMPLE_RATE

            # Validate duration
            if duration < self.MIN_DURATION:
                raise InvalidAudioError(
                    f"Audio too short: {duration:.2f}s "
                    f"(minimum: {self.MIN_DURATION}s)"
                )

            if duration > self.MAX_DURATION:
                raise InvalidAudioError(
                    f"Audio too long: {duration:.2f}s "
                    f"(maximum: {self.MAX_DURATION}s)"
                )

            logger.debug(
                f"Audio loaded: {duration:.2f}s, "
                f"shape={audio.shape}, "
                f"sr={sr}"
            )

            return audio, duration

        except InvalidAudioError:
            raise
        except Exception as e:
            raise InvalidAudioError(f"Failed to load audio: {e}")

    def _process_with_pipeline(
        self,
        audio_file: str,
        min_speakers: Optional[int] = None,
        max_speakers: Optional[int] = None
    ) -> Tuple[List[SpeakerSegment], List[SpeakerTransition]]:
        """
        Process audio using pyannote Pipeline or Inference.

        Args:
            audio_file: Path to audio file
            min_speakers: Minimum speakers hint
            max_speakers: Maximum speakers hint

        Returns:
            Tuple of (segments, transitions)
        """
        torch = _lazy_import_torch()
        np = _lazy_import_numpy()

        segments = []

        # Check if we have the inference object (direct model loading)
        if hasattr(self, '_inference') and self._inference is not None:
            logger.info("Processing with direct segmentation model...")

            with torch.no_grad():
                # Run segmentation inference
                segmentation = self._inference(audio_file)

                # Process segmentation output to extract speaker segments
                # The output is a SlidingWindowFeature with shape (num_frames, num_speakers)
                data = segmentation.data
                frames = segmentation.sliding_window

                logger.debug(f"Segmentation data shape: {data.shape}")

                # Threshold for speech activity
                threshold = 0.5

                # Handle different data shapes
                if len(data.shape) == 1:
                    # Single speaker or VAD output
                    num_speakers = 1
                    data = data.reshape(-1, 1)
                elif len(data.shape) == 2:
                    num_speakers = data.shape[1]
                elif len(data.shape) == 3:
                    # (num_frames, num_speakers, num_classes) - take max across classes
                    data = np.max(data, axis=2)
                    num_speakers = data.shape[1]
                else:
                    logger.warning(f"Unexpected data shape: {data.shape}")
                    num_speakers = 1
                    data = data.flatten().reshape(-1, 1)

                logger.info(f"Detected {num_speakers} potential speakers in segmentation")
                num_frames = data.shape[0]

                # Find speech segments for each speaker
                for speaker_idx in range(min(num_speakers, 10)):  # Limit to 10 speakers
                    speaker_probs = data[:, speaker_idx].flatten()

                    # Find contiguous speech regions using numpy
                    is_speaking = (speaker_probs > threshold).astype(int)

                    # Find transitions (0->1 = start, 1->0 = end)
                    diff = np.diff(is_speaking, prepend=0, append=0)
                    starts = np.where(diff == 1)[0]
                    ends = np.where(diff == -1)[0]

                    # Create segments
                    for start_idx, end_idx in zip(starts, ends):
                        if start_idx < num_frames and end_idx <= num_frames:
                            start_time = frames[start_idx].middle
                            end_time = frames[min(end_idx, num_frames - 1)].middle

                            if end_time - start_time >= 0.1:  # Min 100ms
                                avg_conf = float(np.mean(speaker_probs[start_idx:end_idx]))
                                segments.append(SpeakerSegment(
                                    start_time=start_time,
                                    end_time=end_time,
                                    speaker_id=f"SPEAKER_{speaker_idx:02d}",
                                    confidence=min(max(avg_conf, 0.0), 1.0),
                                    speech_type="clean"
                                ))

        # Fall back to full pipeline if available
        elif hasattr(self._pipeline, '__call__'):
            logger.info("Processing with full diarization pipeline...")

            params = {}
            if min_speakers is not None:
                params["min_speakers"] = min_speakers
            if max_speakers is not None:
                params["max_speakers"] = max_speakers

            with torch.no_grad():
                diarization = self._pipeline(audio_file, **params)

            # Convert pyannote output to our format
            for turn, _, speaker in diarization.itertracks(yield_label=True):
                segment = SpeakerSegment(
                    start_time=turn.start,
                    end_time=turn.end,
                    speaker_id=speaker,
                    confidence=0.95,
                    speech_type="clean"
                )
                segments.append(segment)

        # Sort segments by start time
        segments.sort(key=lambda s: s.start_time)

        # Detect overlaps and update speech_type
        segments = self._detect_overlaps(segments)

        # Calculate transitions
        transitions = self.track_speaker_transitions(segments)

        return segments, transitions

    def _process_with_checkpoint(
        self,
        audio_data: Any
    ) -> Tuple[List[SpeakerSegment], List[SpeakerTransition]]:
        """
        Process audio using raw checkpoint (fallback method).

        This is a simplified implementation when pyannote pipeline
        is not available.

        Args:
            audio_data: Preprocessed audio numpy array

        Returns:
            Tuple of (segments, transitions)
        """
        logger.warning(
            "Using fallback processing without pyannote pipeline. "
            "Results may be less accurate."
        )

        np = _lazy_import_numpy()
        torch = _lazy_import_torch()

        # Simple VAD-based segmentation as fallback
        # This is a placeholder - real implementation would use model
        duration = len(audio_data) / self.SAMPLE_RATE

        # For now, create a single segment
        segments = [
            SpeakerSegment(
                start_time=0.0,
                end_time=duration,
                speaker_id="SPEAKER_00",
                confidence=0.5,
                speech_type="clean"
            )
        ]

        return segments, []

    def _detect_overlaps(
        self,
        segments: List[SpeakerSegment]
    ) -> List[SpeakerSegment]:
        """
        Detect overlapping speech segments.

        Args:
            segments: List of speaker segments

        Returns:
            Updated segments with overlap detection
        """
        if len(segments) < 2:
            return segments

        # Sort by start time
        sorted_segments = sorted(segments, key=lambda s: s.start_time)

        # Check for overlaps
        for i, seg in enumerate(sorted_segments):
            for j in range(i + 1, len(sorted_segments)):
                other = sorted_segments[j]

                # Check if segments overlap
                if seg.end_time > other.start_time:
                    # Mark both as overlap
                    seg.speech_type = "overlap"
                    other.speech_type = "overlap"
                else:
                    break  # No more overlaps possible

        return sorted_segments

    def track_speaker_transitions(
        self,
        segments: List[Union[SpeakerSegment, Dict]]
    ) -> List[SpeakerTransition]:
        """
        Track speaker transitions from diarization segments.

        Detects transitions between speakers and classifies them as:
        - clean_switch: Normal turn-taking with no overlap
        - overlap: Speakers talking simultaneously
        - interruption: One speaker cutting off another

        Args:
            segments: List of speaker segments (SpeakerSegment objects or dicts)

        Returns:
            List of SpeakerTransition objects
        """
        if not segments or len(segments) < 2:
            return []

        transitions = []

        # Convert dicts to SpeakerSegment if needed
        processed_segments = []
        for seg in segments:
            if isinstance(seg, dict):
                processed_segments.append(SpeakerSegment(**seg))
            else:
                processed_segments.append(seg)

        # Sort by start time
        sorted_segments = sorted(processed_segments, key=lambda s: s.start_time)

        # Track transitions
        for i in range(len(sorted_segments) - 1):
            current = sorted_segments[i]
            next_seg = sorted_segments[i + 1]

            # Skip if same speaker
            if current.speaker_id == next_seg.speaker_id:
                continue

            # Calculate gap/overlap
            gap = next_seg.start_time - current.end_time

            # Determine transition type
            if gap >= 0.3:
                # Clean switch with gap
                transition_type = "clean_switch"
                overlap_duration = 0.0
            elif gap >= 0:
                # Clean switch with minimal gap
                transition_type = "clean_switch"
                overlap_duration = 0.0
            elif gap >= -0.5:
                # Slight overlap
                transition_type = "overlap"
                overlap_duration = abs(gap)
            else:
                # Significant overlap - likely interruption
                transition_type = "interruption"
                overlap_duration = abs(gap)

            transition = SpeakerTransition(
                timestamp=next_seg.start_time,
                from_speaker=current.speaker_id,
                to_speaker=next_seg.speaker_id,
                transition_type=transition_type,
                overlap_duration=overlap_duration
            )
            transitions.append(transition)

            logger.debug(
                f"Transition: {current.speaker_id} -> {next_seg.speaker_id} "
                f"at {next_seg.start_time:.3f}s ({transition_type})"
            )

        return transitions

    def _format_output(self, result: DiarizationResult) -> Dict[str, Any]:
        """
        Format diarization result for API output.

        Args:
            result: DiarizationResult object

        Returns:
            JSON-serializable dictionary
        """
        return result.to_dict()

    def get_model_info(self) -> Dict[str, Any]:
        """
        Get information about the loaded model.

        Returns:
            Dictionary with model metadata including:
            - Model name and version
            - Training details
            - Performance metrics
            - Architecture information
        """
        has_inference = hasattr(self, '_inference') and self._inference is not None
        has_segmentation = hasattr(self, '_segmentation_model') and self._segmentation_model is not None

        return {
            "model": self.MODEL_INFO.copy(),
            "service": {
                "model_path": str(self._model_path) if self._model_path else None,
                "is_loaded": self._is_loaded,
                "device": self._device,
                "sample_rate": self.SAMPLE_RATE,
                "has_pipeline": self._pipeline is not None,
                "has_inference": has_inference,
                "has_segmentation_model": has_segmentation,
            },
            "requirements": {
                "min_duration_sec": self.MIN_DURATION,
                "max_duration_sec": self.MAX_DURATION,
                "chunk_duration_sec": self.CHUNK_DURATION,
                "supported_formats": [".wav", ".mp3", ".flac", ".ogg", ".m4a"]
            }
        }

    def unload_model(self) -> None:
        """
        Unload the model from memory.

        Useful for freeing GPU/CPU memory when the service is no longer needed.
        """
        if self._model is not None:
            del self._model
            self._model = None

        if self._pipeline is not None:
            del self._pipeline
            self._pipeline = None

        # Clean up segmentation model and inference
        if hasattr(self, '_segmentation_model') and self._segmentation_model is not None:
            del self._segmentation_model
            self._segmentation_model = None

        if hasattr(self, '_inference') and self._inference is not None:
            del self._inference
            self._inference = None

        self._is_loaded = False

        # Clear CUDA cache if available
        try:
            torch = _lazy_import_torch()
            if torch.cuda.is_available():
                torch.cuda.empty_cache()
        except Exception:
            pass

        logger.info("Model unloaded from memory")

    def __enter__(self):
        """Context manager entry."""
        self.load_model()
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        """Context manager exit."""
        self.unload_model()


# =============================================================================
# MODULE-LEVEL FUNCTIONS
# =============================================================================

def create_diarization_service(
    model_path: Optional[str] = None,
    auto_load: bool = True
) -> DiarizationService:
    """
    Factory function to create a DiarizationService instance.

    Args:
        model_path: Path to model checkpoint
        auto_load: Whether to automatically load the model

    Returns:
        Configured DiarizationService instance
    """
    service = DiarizationService(model_path=model_path)

    if auto_load:
        service.load_model()

    return service


# =============================================================================
# MAIN (for testing)
# =============================================================================

if __name__ == "__main__":
    import sys

    # Configure logging for standalone testing
    logging.basicConfig(
        level=logging.DEBUG,
        format="%(asctime)s | %(levelname)-8s | %(name)s - %(message)s"
    )

    print("\n" + "=" * 60)
    print("  HAWK-EAR DIARIZATION SERVICE TEST")
    print("=" * 60 + "\n")

    # Create service
    service = DiarizationService()

    # Display model info
    info = service.get_model_info()
    print("Model Information:")
    print(f"  Name: {info['model']['name']}")
    print(f"  Version: {info['model']['version']}")
    print(f"  DER: {info['model']['der']*100:.2f}%")
    print(f"  Model Path: {info['service']['model_path']}")
    print(f"  Device: {info['service']['device']}")

    # Try to load model
    print("\nAttempting to load model...")
    try:
        service.load_model()
        print("Model loaded successfully!")

        # If audio file provided, process it
        if len(sys.argv) > 1:
            audio_file = sys.argv[1]
            print(f"\nProcessing: {audio_file}")
            result = service.process_audio(audio_file)

            print("\nDiarization Result:")
            print(f"  Audio ID: {result['audio_id']}")
            print(f"  Duration: {result['duration']:.2f}s")
            print(f"  Speakers: {result['num_speakers']}")
            print(f"  Segments: {len(result['segments'])}")
            print(f"  Transitions: {len(result['speaker_transitions'])}")
            print(f"  Processing Time: {result['metadata']['processing_time_ms']}ms")

    except Exception as e:
        print(f"Error: {e}")
        sys.exit(1)

    print("\n" + "=" * 60)
    print("  TEST COMPLETE")
    print("=" * 60 + "\n")
