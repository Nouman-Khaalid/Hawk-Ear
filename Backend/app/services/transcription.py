"""
Hawk-Ear Speech Transcription Service
=====================================
Module 5: Speech-to-Text Transcription with Speaker Tagging

This service provides:
- Speech-to-text transcription using OpenAI Whisper
- Speaker tagging integration with Module 1 (Diarization)
- Timestamped transcriptions for searchability
- Batch processing support (up to 3 minutes audio)
- Confidence scores for transcriptions

Features (FE-1, FE-2, FE-3):
- FE-1: Generate transcriptions from audio
- FE-2: Apply speaker tags from diarization output
- FE-3: Embed timestamps for searchability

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
logger = logging.getLogger("hawk-ear.transcription")

# Lazy imports for heavy dependencies
_whisper = None
_torch = None
_np = None
_librosa = None
_sf = None


def _lazy_import_whisper():
    """Lazily import OpenAI Whisper."""
    global _whisper
    if _whisper is None:
        import whisper
        _whisper = whisper
    return _whisper


def _lazy_import_torch():
    """Lazily import torch."""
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


# =============================================================================
# DATA CLASSES
# =============================================================================

@dataclass
class TranscriptionSegment:
    """Represents a single transcribed segment with speaker tag."""
    start: float
    end: float
    speaker_id: str
    text: str
    confidence: float = 0.0
    language: str = "en"
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert segment to dictionary."""
        return asdict(self)
    
    @property
    def duration(self) -> float:
        """Get segment duration in seconds."""
        return self.end - self.start


@dataclass
class TranscriptionResult:
    """Complete transcription result for an audio file."""
    audio_id: str
    timestamp: str
    duration: float
    language: str
    transcription: List[TranscriptionSegment]
    metadata: Dict[str, Any]
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert result to dictionary (JSON-serializable)."""
        return {
            "audio_id": self.audio_id,
            "timestamp": self.timestamp,
            "duration": self.duration,
            "language": self.language,
            "transcription": [seg.to_dict() for seg in self.transcription],
            "metadata": self.metadata
        }
    
    def get_full_text(self, include_speakers: bool = True) -> str:
        """
        Get full transcript as readable text.
        
        Args:
            include_speakers: Whether to include speaker tags
            
        Returns:
            Full transcript as string
        """
        lines = []
        for seg in self.transcription:
            if include_speakers:
                lines.append(f"[{seg.speaker_id}] {seg.text}")
            else:
                lines.append(seg.text)
        return "\n".join(lines)


# =============================================================================
# TRANSCRIPTION SERVICE
# =============================================================================

class TranscriptionService:
    """
    Speech-to-text transcription service with speaker tagging.
    
    Features:
    - Whisper-based speech recognition
    - Speaker tag integration from diarization
    - Timestamped transcriptions
    - Batch processing support
    - Confidence scoring
    """
    
    def __init__(self, model_size: str = "base", device: str = "auto"):
        """
        Initialize the transcription service.
        
        Args:
            model_size: Whisper model size (tiny, base, small, medium, large)
                       - tiny: Fastest, least accurate (~1GB)
                       - base: Good balance (default) (~1.5GB)
                       - small: Better accuracy (~2.5GB)
                       - medium: High accuracy (~5GB)
                       - large: Best accuracy (~10GB)
            device: Device to use ("cuda", "cpu", or "auto")
        """
        self.model_size = model_size
        self.model = None
        
        # Auto-detect device
        if device == "auto":
            torch = _lazy_import_torch()
            self.device = "cuda" if torch.cuda.is_available() else "cpu"
        else:
            self.device = device
        
        # Processing settings
        self.sample_rate = 16000  # Whisper uses 16kHz
        self.max_segment_length = 30.0  # Max 30s per segment for Whisper
        self.language = "en"  # Default language
        
        logger.info(f"TranscriptionService initialized: model={model_size}, device={self.device}")
    
    
    def load_model(self):
        """
        Load the Whisper model.
        
        Raises:
            RuntimeError: If model loading fails
        """
        if self.model is not None:
            logger.warning("Model already loaded")
            return
        
        try:
            whisper = _lazy_import_whisper()
            
            logger.info(f"Loading Whisper {self.model_size} model on {self.device}...")
            start_time = time.time()
            
            self.model = whisper.load_model(self.model_size, device=self.device)
            
            load_time = time.time() - start_time
            logger.info(f"Model loaded successfully in {load_time:.2f}s")
            
        except Exception as e:
            logger.error(f"Failed to load Whisper model: {str(e)}", exc_info=True)
            raise RuntimeError(f"Model loading failed: {str(e)}")
    
    
    def load_audio(self, audio_path: Union[str, Path]) -> Tuple[Any, float]:
        """
        Load audio file and resample to 16kHz for Whisper.
        
        Args:
            audio_path: Path to audio file
            
        Returns:
            Tuple of (audio_data, duration)
            
        Raises:
            FileNotFoundError: If audio file doesn't exist
            ValueError: If audio file is invalid or empty
        """
        librosa = _lazy_import_librosa()
        np = _lazy_import_numpy()
        
        audio_path = Path(audio_path)
        if not audio_path.exists():
            raise FileNotFoundError(f"Audio file not found: {audio_path}")
        
        try:
            logger.info(f"Loading audio: {audio_path.name}")
            
            # Load audio at 16kHz (Whisper requirement)
            audio, sr = librosa.load(str(audio_path), sr=self.sample_rate, mono=True)
            
            if len(audio) == 0:
                raise ValueError("Audio file is empty")
            
            duration = len(audio) / self.sample_rate
            logger.info(f"Audio loaded: duration={duration:.2f}s, samples={len(audio)}")
            
            return audio, duration
            
        except Exception as e:
            logger.error(f"Failed to load audio: {str(e)}")
            raise ValueError(f"Invalid audio file: {str(e)}")
    
    
    def extract_audio_segment(self, audio: Any, start: float, end: float) -> Any:
        """
        Extract a segment from audio array.
        
        Args:
            audio: Full audio array
            start: Start time in seconds
            end: End time in seconds
            
        Returns:
            Audio segment as numpy array
        """
        np = _lazy_import_numpy()
        
        start_sample = int(start * self.sample_rate)
        end_sample = int(end * self.sample_rate)
        
        # Ensure bounds
        start_sample = max(0, start_sample)
        end_sample = min(len(audio), end_sample)
        
        segment = audio[start_sample:end_sample]
        
        # Pad if too short (Whisper needs minimum length)
        if len(segment) < self.sample_rate * 0.1:  # Less than 0.1s
            logger.debug(f"Segment too short ({len(segment)} samples), padding")
            segment = np.pad(segment, (0, int(self.sample_rate * 0.1) - len(segment)))
        
        return segment
    
    
    def transcribe_segment(self, audio_segment: Any, language: Optional[str] = None) -> Dict[str, Any]:
        """
        Transcribe a single audio segment.
        
        Args:
            audio_segment: Audio data as numpy array
            language: Language code (None for auto-detect)
            
        Returns:
            Dictionary with transcription results
            
        Raises:
            RuntimeError: If model not loaded or transcription fails
        """
        if self.model is None:
            raise RuntimeError("Model not loaded. Call load_model() first.")
        
        np = _lazy_import_numpy()
        
        try:
            # Ensure audio is float32 and normalized
            if audio_segment.dtype != np.float32:
                audio_segment = audio_segment.astype(np.float32)
            
            # Transcribe
            result = self.model.transcribe(
                audio_segment,
                language=language or self.language,
                fp16=(self.device == "cuda"),  # Use FP16 on CUDA for speed
                verbose=False
            )
            
            return result
            
        except Exception as e:
            logger.error(f"Transcription failed: {str(e)}")
            raise RuntimeError(f"Transcription error: {str(e)}")
    
    
    def merge_continuous_segments(self, segments: List[TranscriptionSegment]) -> List[TranscriptionSegment]:
        """
        Merge continuous segments from the same speaker.
        
        Args:
            segments: List of transcription segments
            
        Returns:
            Merged list of segments
        """
        if not segments:
            return []
        
        merged = []
        current = segments[0]
        
        for next_seg in segments[1:]:
            # Check if same speaker and continuous (within 1 second gap)
            time_gap = next_seg.start - current.end
            same_speaker = current.speaker_id == next_seg.speaker_id
            continuous = time_gap < 1.0
            
            if same_speaker and continuous:
                # Merge with current segment
                current = TranscriptionSegment(
                    start=current.start,
                    end=next_seg.end,
                    speaker_id=current.speaker_id,
                    text=current.text + " " + next_seg.text,
                    confidence=(current.confidence + next_seg.confidence) / 2,
                    language=current.language
                )
            else:
                # Save current and start new
                merged.append(current)
                current = next_seg
        
        # Add last segment
        merged.append(current)
        
        return merged
    
    
    def process_with_diarization(
        self,
        audio_path: Union[str, Path],
        diarization_segments: List[Dict[str, Any]],
        merge_segments: bool = True,
        language: Optional[str] = None
    ) -> TranscriptionResult:
        """
        Process audio with diarization segments to create speaker-tagged transcript.
        
        Args:
            audio_path: Path to audio file
            diarization_segments: List of diarization segments from Module 1
                                 Each segment should have: start_time, end_time, speaker_id
            merge_segments: Whether to merge continuous same-speaker segments
            language: Language code (None for auto-detect)
            
        Returns:
            TranscriptionResult with speaker-tagged transcriptions
            
        Raises:
            FileNotFoundError: If audio file doesn't exist
            RuntimeError: If model not loaded
            ValueError: If segments are invalid
        """
        start_time = time.time()
        audio_path = Path(audio_path)
        
        if self.model is None:
            raise RuntimeError("Model not loaded. Call load_model() first.")
        
        if not diarization_segments:
            raise ValueError("No diarization segments provided")
        
        logger.info(f"Processing audio with {len(diarization_segments)} diarization segments")
        
        try:
            # Load audio
            audio, duration = self.load_audio(audio_path)
            
            # Process each diarization segment
            transcriptions = []
            
            for i, diar_seg in enumerate(diarization_segments, 1):
                start = diar_seg.get('start_time', diar_seg.get('start', 0))
                end = diar_seg.get('end_time', diar_seg.get('end', duration))
                speaker_id = diar_seg.get('speaker_id', f"SPEAKER_UNKNOWN")
                
                logger.info(f"Transcribing segment {i}/{len(diarization_segments)}: "
                           f"{speaker_id} [{start:.2f}s - {end:.2f}s]")
                
                # Extract audio segment
                audio_segment = self.extract_audio_segment(audio, start, end)
                
                # Transcribe segment
                try:
                    result = self.transcribe_segment(audio_segment, language)
                    
                    text = result.get('text', '').strip()
                    detected_language = result.get('language', language or self.language)
                    
                    # Calculate confidence (average of word probabilities if available)
                    confidence = 0.0
                    if 'segments' in result and result['segments']:
                        word_probs = []
                        for seg in result['segments']:
                            if 'avg_logprob' in seg:
                                # Convert log probability to probability
                                prob = min(1.0, max(0.0, 2 ** seg['avg_logprob']))
                                word_probs.append(prob)
                        if word_probs:
                            confidence = sum(word_probs) / len(word_probs)
                    
                    # Skip empty transcriptions
                    if not text or text == "":
                        logger.debug(f"Empty transcription for segment {i}, skipping")
                        continue
                    
                    # Create transcription segment
                    trans_segment = TranscriptionSegment(
                        start=start,
                        end=end,
                        speaker_id=speaker_id,
                        text=text,
                        confidence=round(confidence, 3),
                        language=detected_language
                    )
                    
                    transcriptions.append(trans_segment)
                    logger.debug(f"Transcribed: [{speaker_id}] {text[:50]}...")
                    
                except Exception as e:
                    logger.warning(f"Failed to transcribe segment {i}: {str(e)}")
                    continue
            
            # Merge continuous segments if requested
            if merge_segments and len(transcriptions) > 1:
                logger.info(f"Merging continuous segments...")
                original_count = len(transcriptions)
                transcriptions = self.merge_continuous_segments(transcriptions)
                logger.info(f"Merged {original_count} segments into {len(transcriptions)}")
            
            processing_time = time.time() - start_time
            
            # Detect primary language
            languages = [seg.language for seg in transcriptions]
            primary_language = max(set(languages), key=languages.count) if languages else "en"
            
            # Create result
            result = TranscriptionResult(
                audio_id=str(uuid.uuid4()),
                timestamp=datetime.now().isoformat(),
                duration=duration,
                language=primary_language,
                transcription=transcriptions,
                metadata={
                    "audio_file": audio_path.name,
                    "model_size": self.model_size,
                    "device": self.device,
                    "sample_rate": self.sample_rate,
                    "num_segments": len(transcriptions),
                    "processing_time": round(processing_time, 3),
                    "merged_segments": merge_segments,
                    "diarization_segments_count": len(diarization_segments)
                }
            )
            
            logger.info(f"Transcription complete: {len(transcriptions)} segments in {processing_time:.2f}s")
            
            return result
            
        except Exception as e:
            logger.error(f"Transcription processing failed: {str(e)}", exc_info=True)
            raise
    
    
    def process_audio(
        self,
        audio_path: Union[str, Path],
        segment_duration: float = 30.0,
        language: Optional[str] = None
    ) -> TranscriptionResult:
        """
        Process audio without diarization (simple chunking by time).
        
        Args:
            audio_path: Path to audio file
            segment_duration: Duration of each segment in seconds
            language: Language code (None for auto-detect)
            
        Returns:
            TranscriptionResult without speaker tags
        """
        start_time = time.time()
        audio_path = Path(audio_path)
        
        if self.model is None:
            raise RuntimeError("Model not loaded. Call load_model() first.")
        
        logger.info(f"Processing audio without diarization: {audio_path.name}")
        
        try:
            # Load audio
            audio, duration = self.load_audio(audio_path)
            
            # Create time-based segments
            segments = []
            current_time = 0.0
            segment_id = 0
            
            while current_time < duration:
                end_time = min(current_time + segment_duration, duration)
                
                segments.append({
                    'start_time': current_time,
                    'end_time': end_time,
                    'speaker_id': f"SEGMENT_{segment_id:03d}"
                })
                
                current_time = end_time
                segment_id += 1
            
            # Process with generated segments
            result = self.process_with_diarization(
                audio_path,
                segments,
                merge_segments=False,
                language=language
            )
            
            processing_time = time.time() - start_time
            result.metadata['processing_time'] = round(processing_time, 3)
            result.metadata['diarization_used'] = False
            
            return result
            
        except Exception as e:
            logger.error(f"Audio processing failed: {str(e)}", exc_info=True)
            raise
    
    
    def get_statistics(self, result: TranscriptionResult) -> Dict[str, Any]:
        """
        Generate statistics from transcription results.
        
        Args:
            result: TranscriptionResult object
            
        Returns:
            Dictionary with statistics
        """
        segments = result.transcription
        
        if not segments:
            return {}
        
        # Count by speaker
        speaker_counts = {}
        speaker_durations = {}
        speaker_word_counts = {}
        
        for seg in segments:
            speaker = seg.speaker_id
            speaker_counts[speaker] = speaker_counts.get(speaker, 0) + 1
            speaker_durations[speaker] = speaker_durations.get(speaker, 0) + seg.duration
            speaker_word_counts[speaker] = speaker_word_counts.get(speaker, 0) + len(seg.text.split())
        
        # Calculate averages
        total_words = sum(len(seg.text.split()) for seg in segments)
        avg_confidence = sum(seg.confidence for seg in segments) / len(segments)
        total_speech_time = sum(seg.duration for seg in segments)
        
        return {
            "total_segments": len(segments),
            "total_speakers": len(speaker_counts),
            "total_words": total_words,
            "total_speech_time": round(total_speech_time, 2),
            "avg_confidence": round(avg_confidence, 3),
            "speaker_counts": speaker_counts,
            "speaker_durations": {k: round(v, 2) for k, v in speaker_durations.items()},
            "speaker_word_counts": speaker_word_counts,
            "speech_rate_wpm": round((total_words / total_speech_time) * 60, 1) if total_speech_time > 0 else 0
        }


# =============================================================================
# UTILITY FUNCTIONS
# =============================================================================

def create_transcription_service(model_size: str = "base", device: str = "auto") -> TranscriptionService:
    """
    Factory function to create a TranscriptionService instance.
    
    Args:
        model_size: Whisper model size
        device: Device to use
        
    Returns:
        Initialized TranscriptionService
    """
    return TranscriptionService(model_size=model_size, device=device)


def transcribe_with_diarization(
    audio_path: Union[str, Path],
    diarization_segments: List[Dict[str, Any]],
    model_size: str = "base"
) -> Dict[str, Any]:
    """
    Convenience function to transcribe audio with diarization.
    
    Args:
        audio_path: Path to audio file
        diarization_segments: Diarization segments from Module 1
        model_size: Whisper model size
        
    Returns:
        Dictionary with transcription results
    """
    service = create_transcription_service(model_size)
    service.load_model()
    result = service.process_with_diarization(audio_path, diarization_segments)
    return result.to_dict()


# =============================================================================
# MODULE INITIALIZATION
# =============================================================================

logger.info("Hawk-Ear Transcription Service loaded")
