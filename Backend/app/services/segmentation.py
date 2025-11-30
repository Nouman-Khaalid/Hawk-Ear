"""
Hawk-Ear Audio Segmentation Service
===================================
Module 2: Audio Segmentation - Gender & Audio Type Classification

This service provides:
- Gender detection (Male/Female)
- Audio type classification (Speech/Music/Noise/Silence)
- Timestamp labeling for segments
- Integration with Module 1 (Diarization) output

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
logger = logging.getLogger("hawk-ear.segmentation")

# Lazy imports for heavy dependencies
_np = None
_librosa = None
_sf = None
_scipy = None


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


def _lazy_import_scipy():
    """Lazily import scipy for signal processing."""
    global _scipy
    if _scipy is None:
        import scipy
        _scipy = scipy
    return _scipy


# =============================================================================
# DATA CLASSES
# =============================================================================

@dataclass
class AudioSegment:
    """Represents a classified audio segment."""
    start: float
    end: float
    audio_type: str  # speech, music, noise, silence
    gender: Optional[str] = None  # male, female, unknown (only for speech)
    confidence: float = 0.0
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert segment to dictionary."""
        return asdict(self)
    
    @property
    def duration(self) -> float:
        """Get segment duration in seconds."""
        return self.end - self.start


@dataclass
class SegmentationResult:
    """Complete segmentation result for an audio file."""
    audio_id: str
    timestamp: str
    duration: float
    segments: List[AudioSegment]
    metadata: Dict[str, Any]
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert result to dictionary (JSON-serializable)."""
        return {
            "audio_id": self.audio_id,
            "timestamp": self.timestamp,
            "duration": self.duration,
            "segments": [seg.to_dict() for seg in self.segments],
            "metadata": self.metadata
        }


# =============================================================================
# SEGMENTATION SERVICE
# =============================================================================

class SegmentationService:
    """
    Audio Segmentation Service for gender detection and audio type classification.
    
    Features:
    - Gender detection using pitch and formant analysis
    - Audio type classification (speech/music/noise/silence)
    - Timestamp labeling for each segment
    - Integration with diarization results
    """
    
    def __init__(self, sample_rate: int = 16000, hop_length: int = 512):
        """
        Initialize the segmentation service.
        
        Args:
            sample_rate: Target sample rate for audio processing (default: 16000 Hz)
            hop_length: Hop length for feature extraction (default: 512)
        """
        self.sample_rate = sample_rate
        self.hop_length = hop_length
        self.frame_length = 2048
        
        # Gender detection thresholds (based on pitch analysis)
        self.male_pitch_range = (85, 180)    # Hz
        self.female_pitch_range = (165, 255)  # Hz
        
        # Audio type classification thresholds
        self.silence_threshold = 0.01  # RMS energy threshold
        self.speech_zcr_range = (0.02, 0.15)  # Zero crossing rate for speech
        self.music_harmonic_ratio = 0.5  # Harmonic-to-percussive ratio
        
        # Segment processing settings
        self.min_segment_duration = 0.5  # Minimum segment length in seconds
        self.analysis_window = 1.0  # Analysis window in seconds
        
        logger.info(f"SegmentationService initialized: SR={sample_rate}Hz, hop={hop_length}")
    
    
    def load_audio(self, audio_path: Union[str, Path]) -> Tuple[Any, float]:
        """
        Load audio file and resample to target sample rate.
        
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
            
            # Load audio with target sample rate
            audio, sr = librosa.load(str(audio_path), sr=self.sample_rate, mono=True)
            
            if len(audio) == 0:
                raise ValueError("Audio file is empty")
            
            duration = len(audio) / self.sample_rate
            logger.info(f"Audio loaded: duration={duration:.2f}s, samples={len(audio)}")
            
            return audio, duration
            
        except Exception as e:
            logger.error(f"Failed to load audio: {str(e)}")
            raise ValueError(f"Invalid audio file: {str(e)}")
    
    
    def extract_features(self, audio: Any, start_time: float = 0, end_time: Optional[float] = None) -> Dict[str, Any]:
        """
        Extract audio features for classification.
        
        Args:
            audio: Audio waveform (numpy array)
            start_time: Start time in seconds
            end_time: End time in seconds (None for full audio)
            
        Returns:
            Dictionary of extracted features
        """
        librosa = _lazy_import_librosa()
        np = _lazy_import_numpy()
        
        # Extract segment
        start_sample = int(start_time * self.sample_rate)
        end_sample = int(end_time * self.sample_rate) if end_time else len(audio)
        segment = audio[start_sample:end_sample]
        
        if len(segment) == 0:
            return {}
        
        features = {}
        
        try:
            # Energy features
            features['rms'] = float(np.sqrt(np.mean(segment**2)))
            features['energy'] = float(np.sum(segment**2))
            
            # Zero crossing rate (useful for speech vs music)
            zcr = librosa.feature.zero_crossing_rate(segment, frame_length=self.frame_length, 
                                                     hop_length=self.hop_length)
            features['zcr_mean'] = float(np.mean(zcr))
            features['zcr_std'] = float(np.std(zcr))
            
            # Spectral features
            spectral_centroids = librosa.feature.spectral_centroid(y=segment, sr=self.sample_rate,
                                                                   hop_length=self.hop_length)
            features['spectral_centroid'] = float(np.mean(spectral_centroids))
            
            spectral_rolloff = librosa.feature.spectral_rolloff(y=segment, sr=self.sample_rate,
                                                                hop_length=self.hop_length)
            features['spectral_rolloff'] = float(np.mean(spectral_rolloff))
            
            # Spectral bandwidth
            spectral_bandwidth = librosa.feature.spectral_bandwidth(y=segment, sr=self.sample_rate,
                                                                    hop_length=self.hop_length)
            features['spectral_bandwidth'] = float(np.mean(spectral_bandwidth))
            
            # MFCCs (Mel-frequency cepstral coefficients)
            mfccs = librosa.feature.mfcc(y=segment, sr=self.sample_rate, n_mfcc=13,
                                        hop_length=self.hop_length)
            for i in range(min(5, mfccs.shape[0])):
                features[f'mfcc_{i+1}'] = float(np.mean(mfccs[i]))
            
            # Harmonic-percussive separation (useful for music detection)
            try:
                harmonic, percussive = librosa.effects.hpss(segment)
                harmonic_energy = np.sum(harmonic**2)
                percussive_energy = np.sum(percussive**2)
                total_energy = harmonic_energy + percussive_energy
                
                if total_energy > 0:
                    features['harmonic_ratio'] = float(harmonic_energy / total_energy)
                    features['percussive_ratio'] = float(percussive_energy / total_energy)
                else:
                    features['harmonic_ratio'] = 0.0
                    features['percussive_ratio'] = 0.0
            except Exception as e:
                logger.debug(f"HPSS failed: {str(e)}")
                features['harmonic_ratio'] = 0.5
                features['percussive_ratio'] = 0.5
            
            # Pitch detection (for gender classification)
            try:
                pitches, magnitudes = librosa.piptrack(y=segment, sr=self.sample_rate,
                                                      hop_length=self.hop_length)
                
                # Extract pitch values where magnitude is high
                pitch_values = []
                for t in range(pitches.shape[1]):
                    index = magnitudes[:, t].argmax()
                    pitch = pitches[index, t]
                    if pitch > 0:
                        pitch_values.append(pitch)
                
                if pitch_values:
                    features['pitch_mean'] = float(np.mean(pitch_values))
                    features['pitch_std'] = float(np.std(pitch_values))
                    features['pitch_median'] = float(np.median(pitch_values))
                    features['pitch_min'] = float(np.min(pitch_values))
                    features['pitch_max'] = float(np.max(pitch_values))
                else:
                    features['pitch_mean'] = 0.0
                    features['pitch_std'] = 0.0
                    features['pitch_median'] = 0.0
                    features['pitch_min'] = 0.0
                    features['pitch_max'] = 0.0
                    
            except Exception as e:
                logger.debug(f"Pitch detection failed: {str(e)}")
                features['pitch_mean'] = 0.0
                features['pitch_std'] = 0.0
                features['pitch_median'] = 0.0
            
        except Exception as e:
            logger.error(f"Feature extraction failed: {str(e)}")
            return {}
        
        return features
    
    
    def classify_audio_type(self, features: Dict[str, Any]) -> Tuple[str, float]:
        """
        Classify audio segment as speech, music, noise, or silence.
        
        Args:
            features: Dictionary of audio features
            
        Returns:
            Tuple of (audio_type, confidence)
        """
        if not features:
            return "unknown", 0.0
        
        np = _lazy_import_numpy()
        
        rms = features.get('rms', 0)
        zcr_mean = features.get('zcr_mean', 0)
        harmonic_ratio = features.get('harmonic_ratio', 0.5)
        spectral_centroid = features.get('spectral_centroid', 0)
        spectral_bandwidth = features.get('spectral_bandwidth', 0)
        
        # Rule-based classification
        confidence_scores = {
            'silence': 0.0,
            'speech': 0.0,
            'music': 0.0,
            'noise': 0.0
        }
        
        # Silence detection (low energy)
        if rms < self.silence_threshold:
            confidence_scores['silence'] = 0.95
        else:
            # Speech characteristics: moderate ZCR, lower harmonic ratio
            if self.speech_zcr_range[0] <= zcr_mean <= self.speech_zcr_range[1]:
                confidence_scores['speech'] += 0.4
            
            if harmonic_ratio < 0.6:
                confidence_scores['speech'] += 0.3
            
            if 1000 < spectral_centroid < 3000:
                confidence_scores['speech'] += 0.3
            
            # Music characteristics: high harmonic ratio, varied spectral content
            if harmonic_ratio >= self.music_harmonic_ratio:
                confidence_scores['music'] += 0.5
            
            if spectral_bandwidth > 2000:
                confidence_scores['music'] += 0.3
            
            if zcr_mean < self.speech_zcr_range[0]:
                confidence_scores['music'] += 0.2
            
            # Noise characteristics: high ZCR, low harmonic ratio, high bandwidth
            if zcr_mean > self.speech_zcr_range[1]:
                confidence_scores['noise'] += 0.4
            
            if harmonic_ratio < 0.3:
                confidence_scores['noise'] += 0.3
            
            if spectral_bandwidth > 3000:
                confidence_scores['noise'] += 0.3
        
        # Get classification with highest confidence
        audio_type = max(confidence_scores, key=confidence_scores.get)
        confidence = confidence_scores[audio_type]
        
        # Normalize confidence to 0-1 range
        confidence = min(1.0, max(0.0, confidence))
        
        return audio_type, confidence
    
    
    def detect_gender(self, features: Dict[str, Any], audio_type: str) -> Tuple[Optional[str], float]:
        """
        Detect speaker gender based on pitch analysis.
        
        Args:
            features: Dictionary of audio features
            audio_type: Type of audio (only applies to 'speech')
            
        Returns:
            Tuple of (gender, confidence) where gender is 'male', 'female', or None
        """
        # Only apply gender detection to speech segments
        if audio_type != 'speech':
            return None, 0.0
        
        if not features or 'pitch_mean' not in features:
            return "unknown", 0.0
        
        np = _lazy_import_numpy()
        
        pitch_mean = features['pitch_mean']
        pitch_std = features.get('pitch_std', 0)
        
        # No valid pitch detected
        if pitch_mean == 0:
            return "unknown", 0.0
        
        # Gender classification based on pitch
        male_min, male_max = self.male_pitch_range
        female_min, female_max = self.female_pitch_range
        
        # Calculate overlap with male and female ranges
        if male_min <= pitch_mean <= male_max:
            # Check if it's in the overlap zone (165-180 Hz)
            if female_min <= pitch_mean <= male_max:
                # Ambiguous zone - use additional features
                if pitch_std < 20:
                    confidence = 0.6
                else:
                    confidence = 0.5
                
                # Lean towards female if closer to female range
                if pitch_mean > 172:
                    return "female", confidence
                else:
                    return "male", confidence
            else:
                # Clearly male range
                confidence = 0.85 if pitch_std < 30 else 0.75
                return "male", confidence
                
        elif female_min <= pitch_mean <= female_max:
            # Clearly female range
            confidence = 0.85 if pitch_std < 30 else 0.75
            return "female", confidence
        
        elif pitch_mean < male_min:
            # Very low pitch - likely male
            return "male", 0.7
        
        elif pitch_mean > female_max:
            # Very high pitch - could be female or child
            return "female", 0.6
        
        return "unknown", 0.0
    
    
    def process_segment(self, audio: Any, start: float, end: float) -> AudioSegment:
        """
        Process a single audio segment.
        
        Args:
            audio: Audio waveform
            start: Start time in seconds
            end: End time in seconds
            
        Returns:
            AudioSegment with classification results
        """
        # Extract features
        features = self.extract_features(audio, start, end)
        
        if not features:
            return AudioSegment(
                start=start,
                end=end,
                audio_type="unknown",
                gender="unknown",
                confidence=0.0
            )
        
        # Classify audio type
        audio_type, type_confidence = self.classify_audio_type(features)
        
        # Detect gender (only for speech)
        gender, gender_confidence = self.detect_gender(features, audio_type)
        
        # Combined confidence
        confidence = (type_confidence + gender_confidence) / 2 if gender else type_confidence
        
        return AudioSegment(
            start=start,
            end=end,
            audio_type=audio_type,
            gender=gender,
            confidence=round(confidence, 2)
        )
    
    
    def process_audio(
        self,
        audio_path: Union[str, Path],
        diarization_segments: Optional[List[Dict[str, Any]]] = None,
        segment_duration: float = 2.0
    ) -> SegmentationResult:
        """
        Process audio file and generate segmentation results.
        
        Args:
            audio_path: Path to audio file
            diarization_segments: Optional diarization results from Module 1
            segment_duration: Duration of segments if no diarization (seconds)
            
        Returns:
            SegmentationResult with all classified segments
            
        Raises:
            FileNotFoundError: If audio file doesn't exist
            ValueError: If audio processing fails
        """
        start_time = time.time()
        audio_path = Path(audio_path)
        
        logger.info(f"Processing audio: {audio_path.name}")
        
        try:
            # Load audio
            audio, duration = self.load_audio(audio_path)
            
            segments = []
            
            # Use diarization segments if provided
            if diarization_segments:
                logger.info(f"Using {len(diarization_segments)} diarization segments")
                
                for seg in diarization_segments:
                    start = seg.get('start_time', seg.get('start', 0))
                    end = seg.get('end_time', seg.get('end', duration))
                    
                    # Process segment
                    audio_segment = self.process_segment(audio, start, end)
                    segments.append(audio_segment)
                    
            else:
                # Create fixed-duration segments
                logger.info(f"Creating fixed segments: duration={segment_duration}s")
                
                current_time = 0
                while current_time < duration:
                    end_time = min(current_time + segment_duration, duration)
                    
                    # Skip very short segments
                    if end_time - current_time < self.min_segment_duration:
                        break
                    
                    # Process segment
                    audio_segment = self.process_segment(audio, current_time, end_time)
                    segments.append(audio_segment)
                    
                    current_time = end_time
            
            processing_time = time.time() - start_time
            
            # Create result
            result = SegmentationResult(
                audio_id=str(uuid.uuid4()),
                timestamp=datetime.now().isoformat(),
                duration=duration,
                segments=segments,
                metadata={
                    "audio_file": audio_path.name,
                    "sample_rate": self.sample_rate,
                    "num_segments": len(segments),
                    "processing_time": round(processing_time, 3),
                    "used_diarization": diarization_segments is not None
                }
            )
            
            logger.info(f"Segmentation complete: {len(segments)} segments in {processing_time:.2f}s")
            
            return result
            
        except Exception as e:
            logger.error(f"Segmentation failed: {str(e)}", exc_info=True)
            raise
    
    
    def process_with_diarization(
        self,
        audio_path: Union[str, Path],
        diarization_result: Dict[str, Any]
    ) -> SegmentationResult:
        """
        Process audio using diarization results from Module 1.
        
        Args:
            audio_path: Path to audio file
            diarization_result: Full diarization result from Module 1
            
        Returns:
            SegmentationResult with gender and audio type for each speaker segment
        """
        segments = diarization_result.get('segments', [])
        return self.process_audio(audio_path, diarization_segments=segments)
    
    
    def get_statistics(self, result: SegmentationResult) -> Dict[str, Any]:
        """
        Generate statistics from segmentation results.
        
        Args:
            result: SegmentationResult object
            
        Returns:
            Dictionary with statistics
        """
        segments = result.segments
        
        if not segments:
            return {}
        
        # Count by audio type
        audio_types = {}
        for seg in segments:
            audio_types[seg.audio_type] = audio_types.get(seg.audio_type, 0) + 1
        
        # Count by gender (speech only)
        gender_counts = {}
        speech_segments = [s for s in segments if s.audio_type == 'speech']
        for seg in speech_segments:
            if seg.gender:
                gender_counts[seg.gender] = gender_counts.get(seg.gender, 0) + 1
        
        # Calculate durations
        total_duration = sum(seg.duration for seg in segments)
        speech_duration = sum(seg.duration for seg in segments if seg.audio_type == 'speech')
        music_duration = sum(seg.duration for seg in segments if seg.audio_type == 'music')
        noise_duration = sum(seg.duration for seg in segments if seg.audio_type == 'noise')
        silence_duration = sum(seg.duration for seg in segments if seg.audio_type == 'silence')
        
        # Average confidence
        avg_confidence = sum(seg.confidence for seg in segments) / len(segments)
        
        return {
            "total_segments": len(segments),
            "audio_type_counts": audio_types,
            "gender_counts": gender_counts,
            "durations": {
                "total": round(total_duration, 2),
                "speech": round(speech_duration, 2),
                "music": round(music_duration, 2),
                "noise": round(noise_duration, 2),
                "silence": round(silence_duration, 2)
            },
            "speech_percentage": round((speech_duration / total_duration * 100), 2) if total_duration > 0 else 0,
            "average_confidence": round(avg_confidence, 2)
        }


# =============================================================================
# UTILITY FUNCTIONS
# =============================================================================

def create_segmentation_service(sample_rate: int = 16000) -> SegmentationService:
    """
    Factory function to create a SegmentationService instance.
    
    Args:
        sample_rate: Target sample rate for audio processing
        
    Returns:
        Initialized SegmentationService
    """
    return SegmentationService(sample_rate=sample_rate)


def process_audio_file(
    audio_path: Union[str, Path],
    diarization_result: Optional[Dict[str, Any]] = None,
    sample_rate: int = 16000
) -> Dict[str, Any]:
    """
    Convenience function to process a single audio file.
    
    Args:
        audio_path: Path to audio file
        diarization_result: Optional diarization results from Module 1
        sample_rate: Target sample rate
        
    Returns:
        Dictionary with segmentation results
    """
    service = create_segmentation_service(sample_rate)
    
    if diarization_result:
        result = service.process_with_diarization(audio_path, diarization_result)
    else:
        result = service.process_audio(audio_path)
    
    return result.to_dict()


# =============================================================================
# MODULE INITIALIZATION
# =============================================================================

logger.info("Hawk-Ear Segmentation Service loaded")
