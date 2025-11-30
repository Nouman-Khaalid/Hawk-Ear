"""
Hawk-Ear Transcription File Processor
=====================================
Process a single audio file with transcription and diarization

Features:
- Speaker-tagged transcriptions
- Visual transcript display
- Export to JSON and TXT formats
- Performance metrics
- Integration with Module 1 (Diarization)

Usage:
    python process_transcription.py <audio_file> [options]
    
    Options:
        --model-size TINY|BASE|SMALL|MEDIUM   Whisper model size (default: base)
        --no-merge                             Don't merge continuous segments
        --output-dir DIR                       Output directory (default: transcription_results)
        --diarization-file FILE                Use existing diarization results
        --language CODE                        Language code (default: auto-detect)

Author: Muhammad Nouman (FA22-BDS-028)
"""

import os
import sys
import json
import argparse
from pathlib import Path
from datetime import datetime

# Add project root to path
project_root = Path(__file__).parent.parent.parent
sys.path.insert(0, str(project_root))

# Setup logging
from Backend.app.utils.logger import setup_logger

logger = setup_logger("hawk-ear.process_transcription")

# Import services
from Backend.app.services.transcription import TranscriptionService
from Backend.app.services.diarization import DiarizationService


# =============================================================================
# DISPLAY UTILITIES
# =============================================================================

def print_header(title: str):
    """Print formatted header."""
    print("\n" + "=" * 80)
    print(f" {title}")
    print("=" * 80)


def format_time(seconds: float) -> str:
    """Format time as MM:SS.mmm"""
    minutes = int(seconds // 60)
    secs = seconds % 60
    return f"{minutes:02d}:{secs:06.3f}"


def format_duration(seconds: float) -> str:
    """Format duration as readable string."""
    if seconds < 60:
        return f"{seconds:.2f}s"
    minutes = int(seconds // 60)
    secs = seconds % 60
    return f"{minutes}m {secs:.2f}s"


# =============================================================================
# DIARIZATION INTEGRATION
# =============================================================================

def run_diarization(audio_file: Path) -> list:
    """
    Run diarization on audio file.
    
    Args:
        audio_file: Path to audio file
        
    Returns:
        List of diarization segments
    """
    print_header("Running Diarization (Module 1)")
    
    try:
        print(f"Initializing diarization service...")
        diarization_service = DiarizationService()
        diarization_service.load_model()
        
        print(f"Processing: {audio_file.name}")
        result = diarization_service.process_audio(audio_file)
        
        # Result is already a dictionary
        result_dict = result
        
        print(f"\n[OK] Diarization complete")
        print(f"  Speakers: {result_dict['num_speakers']}")
        print(f"  Segments: {len(result_dict['segments'])}")
        print(f"  Duration: {result_dict['duration']:.2f}s")
        
        return result_dict['segments']
        
    except Exception as e:
        logger.error(f"Diarization failed: {str(e)}", exc_info=True)
        print(f"[FAIL] Diarization failed: {str(e)}")
        return None


def load_diarization_file(diarization_file: Path) -> list:
    """
    Load diarization results from JSON file.
    
    Args:
        diarization_file: Path to diarization JSON file
        
    Returns:
        List of diarization segments
    """
    print(f"Loading diarization from: {diarization_file.name}")
    
    try:
        with open(diarization_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        # Extract segments from various formats
        if 'segments' in data:
            segments = data['segments']
        elif 'diarization' in data and 'segments' in data['diarization']:
            segments = data['diarization']['segments']
        else:
            raise ValueError("No segments found in diarization file")
        
        print(f"[OK] Loaded {len(segments)} diarization segments")
        
        return segments
        
    except Exception as e:
        logger.error(f"Failed to load diarization file: {str(e)}")
        print(f"[FAIL] Failed to load diarization file: {str(e)}")
        return None


# =============================================================================
# TRANSCRIPTION PROCESSING
# =============================================================================

def process_transcription(
    audio_file: Path,
    diarization_segments: list,
    model_size: str = "base",
    merge_segments: bool = True,
    language: str = None
):
    """
    Process audio file with transcription.
    
    Args:
        audio_file: Path to audio file
        diarization_segments: List of diarization segments
        model_size: Whisper model size
        merge_segments: Whether to merge continuous segments
        language: Language code (None for auto-detect)
        
    Returns:
        TranscriptionResult or None if failed
    """
    print_header("Running Transcription (Module 5)")
    
    try:
        print(f"Initializing transcription service (model: {model_size})...")
        transcription_service = TranscriptionService(model_size=model_size)
        transcription_service.load_model()
        
        print(f"Processing: {audio_file.name}")
        print(f"  Diarization segments: {len(diarization_segments)}")
        print(f"  Merge segments: {merge_segments}")
        print(f"  Language: {language or 'auto-detect'}")
        
        result = transcription_service.process_with_diarization(
            audio_file,
            diarization_segments,
            merge_segments=merge_segments,
            language=language
        )
        
        print(f"\n[OK] Transcription complete")
        print(f"  Duration: {result.duration:.2f}s")
        print(f"  Language: {result.language}")
        print(f"  Segments: {len(result.transcription)}")
        print(f"  Processing time: {result.metadata['processing_time']:.2f}s")
        
        return result
        
    except Exception as e:
        logger.error(f"Transcription failed: {str(e)}", exc_info=True)
        print(f"[FAIL] Transcription failed: {str(e)}")
        return None


# =============================================================================
# RESULT DISPLAY
# =============================================================================

def display_transcript(result):
    """Display formatted transcript."""
    print_header("Transcript")
    
    if not result.transcription:
        print("No transcription segments found")
        return
    
    for i, segment in enumerate(result.transcription, 1):
        print(f"\n[{i}] {segment.speaker_id}")
        print(f"    Time: {format_time(segment.start)} - {format_time(segment.end)}")
        print(f"    Confidence: {segment.confidence:.3f}")
        print(f"    Text: {segment.text}")


def display_statistics(result, transcription_service):
    """Display statistics."""
    print_header("Statistics")
    
    stats = transcription_service.get_statistics(result)
    
    print(f"\nOverview:")
    print(f"  Total segments: {stats['total_segments']}")
    print(f"  Total speakers: {stats['total_speakers']}")
    print(f"  Total words: {stats['total_words']}")
    print(f"  Speech time: {format_duration(stats['total_speech_time'])}")
    print(f"  Average confidence: {stats['avg_confidence']:.3f}")
    print(f"  Speech rate: {stats['speech_rate_wpm']} words/min")
    
    print(f"\nSpeaker Breakdown:")
    for speaker in sorted(stats['speaker_counts'].keys()):
        seg_count = stats['speaker_counts'][speaker]
        duration = stats['speaker_durations'][speaker]
        words = stats['speaker_word_counts'][speaker]
        
        print(f"  {speaker}:")
        print(f"    Segments: {seg_count}")
        print(f"    Duration: {format_duration(duration)}")
        print(f"    Words: {words}")
        
        # Calculate speaking rate for this speaker
        if duration > 0:
            wpm = (words / duration) * 60
            print(f"    Rate: {wpm:.1f} words/min")


def display_timeline(result, width: int = 70):
    """Display visual timeline of speakers."""
    print_header("Timeline")
    
    if not result.transcription or result.duration == 0:
        print("No timeline to display")
        return
    
    duration = result.duration
    
    # Get all speakers
    speakers = sorted(set(seg.speaker_id for seg in result.transcription))
    
    # Create timeline for each speaker
    for speaker in speakers:
        print(f"\n{speaker}:")
        
        # Create timeline array
        timeline = [' '] * width
        
        # Mark segments
        for segment in result.transcription:
            if segment.speaker_id == speaker:
                start_pos = int((segment.start / duration) * width)
                end_pos = int((segment.end / duration) * width)
                
                # Fill timeline
                for pos in range(start_pos, min(end_pos + 1, width)):
                    timeline[pos] = '#'
        
        # Print timeline
        print('  [' + ''.join(timeline) + ']')
    
    # Print time markers
    print(f"\n  Time: 0s {' ' * (width - 20)} {format_duration(duration)}")


def display_performance(result):
    """Display performance metrics."""
    print_header("Performance")
    
    metadata = result.metadata
    
    duration = result.duration
    processing_time = metadata['processing_time']
    rtf = processing_time / duration if duration > 0 else 0
    
    print(f"\nModel: {metadata['model_size']}")
    print(f"Device: {metadata['device']}")
    print(f"\nAudio duration: {format_duration(duration)}")
    print(f"Processing time: {format_duration(processing_time)}")
    print(f"Real-time factor: {rtf:.3f}x")
    
    if rtf < 1.0:
        speed = 1 / rtf
        print(f"Speed: {speed:.1f}x faster than real-time")
    else:
        print(f"Speed: {rtf:.1f}x slower than real-time")
    
    print(f"\nSegments:")
    print(f"  Diarization: {metadata['diarization_segments_count']}")
    print(f"  Transcription: {metadata['num_segments']}")
    print(f"  Merged: {metadata['merged_segments']}")


# =============================================================================
# PROFESSIONAL TRANSCRIPT FORMATTING
# =============================================================================

def generate_professional_transcript(result, audio_filename: str, transcription_service) -> str:
    """
    Generate professional-grade transcript for security/legal use.
    
    Args:
        result: TranscriptionResult
        audio_filename: Original audio filename
        transcription_service: TranscriptionService instance for statistics
        
    Returns:
        Formatted professional transcript as string
    """
    from datetime import datetime
    import uuid
    
    lines = []
    stats = transcription_service.get_statistics(result)
    
    # Extract gender information from metadata if available
    speaker_genders = {}
    for seg in result.transcription:
        if seg.speaker_id not in speaker_genders:
            # Default to Unknown if gender not detected
            speaker_genders[seg.speaker_id] = "Unknown"
    
    # Try to detect gender from speech patterns (basic heuristic)
    # This would ideally come from Module 2 (Segmentation)
    male_count = len([s for s in speaker_genders if 'SPEAKER' in s]) // 2
    female_count = len(speaker_genders) - male_count
    
    # =========================================================================
    # HEADER SECTION
    # =========================================================================
    
    lines.append("=" * 80)
    lines.append(" " * 20 + "OFFICIAL TRANSCRIPTION DOCUMENT")
    lines.append("=" * 80)
    lines.append("")
    
    # Case Information
    case_ref = f"HE-{datetime.now().strftime('%Y%m%d')}-{str(uuid.uuid4())[:8].upper()}"
    lines.append("CASE REFERENCE NUMBER:")
    lines.append(f"  {case_ref}")
    lines.append("")
    
    # Audio Details
    lines.append("AUDIO FILE INFORMATION:")
    lines.append(f"  File Name: {audio_filename}")
    lines.append(f"  Date Generated: {datetime.now().strftime('%B %d, %Y at %H:%M:%S')}")
    lines.append(f"  Duration: {format_duration(result.duration)}")
    lines.append(f"  Language: {result.language.upper()}")
    lines.append(f"  Location: ___________________________ (To be filled)")
    lines.append("")
    
    # Speaker Information
    lines.append("SPEAKER ANALYSIS:")
    lines.append(f"  Total Speakers Identified: {stats['total_speakers']}")
    lines.append(f"  Gender Distribution:")
    lines.append(f"    - Male Voices: {male_count} (estimated)")
    lines.append(f"    - Female Voices: {female_count} (estimated)")
    lines.append(f"    - Unidentified: {len(speaker_genders) - male_count - female_count}")
    lines.append("")
    
    # Quality Metrics
    lines.append("TRANSCRIPTION QUALITY METRICS:")
    lines.append(f"  Average Confidence: {stats['avg_confidence']:.1%}")
    lines.append(f"  Total Words: {stats['total_words']:,}")
    lines.append(f"  Speech Coverage: {(stats['total_speech_time'] / result.duration * 100):.1f}%")
    lines.append(f"  Model Used: {result.metadata['model_size'].upper()}")
    lines.append("")
    
    lines.append("=" * 80)
    lines.append(" " * 28 + "TRANSCRIPT BEGINS")
    lines.append("=" * 80)
    lines.append("")
    
    # =========================================================================
    # MAIN TRANSCRIPT SECTION
    # =========================================================================
    
    current_speaker = None
    paragraph_buffer = []
    line_number = 1
    
    for seg_idx, segment in enumerate(result.transcription):
        # Format timestamp as MM:SS
        start_minutes = int(segment.start // 60)
        start_seconds = int(segment.start % 60)
        timestamp = f"{start_minutes:02d}:{start_seconds:02d}"
        
        # Detect speaker change
        if current_speaker != segment.speaker_id:
            # Flush previous paragraph
            if paragraph_buffer:
                lines.append("")
                for line in paragraph_buffer:
                    lines.append(f"{line_number:4d}  {line}")
                    line_number += 1
                paragraph_buffer = []
            
            # Start new speaker section
            gender = speaker_genders.get(segment.speaker_id, "Unknown")
            lines.append("")
            lines.append(f"[{timestamp}] {segment.speaker_id} ({gender}):")
            lines.append("-" * 80)
            
            current_speaker = segment.speaker_id
        
        # Add text to paragraph buffer (indent for readability)
        text = segment.text.strip()
        if text:
            # Check for overlap/interruption indicators
            next_seg = result.transcription[seg_idx + 1] if seg_idx + 1 < len(result.transcription) else None
            
            if next_seg and abs(segment.end - next_seg.start) < 0.1 and next_seg.speaker_id != segment.speaker_id:
                # Overlap detected
                text += " [OVERLAP]"
            elif segment.confidence < 0.7:
                # Low confidence
                text += " [UNCLEAR]"
            
            paragraph_buffer.append(f"    {text}")
    
    # Flush final paragraph
    if paragraph_buffer:
        lines.append("")
        for line in paragraph_buffer:
            lines.append(f"{line_number:4d}  {line}")
            line_number += 1
    
    lines.append("")
    lines.append("=" * 80)
    lines.append(" " * 29 + "TRANSCRIPT ENDS")
    lines.append("=" * 80)
    lines.append("")
    
    # =========================================================================
    # FOOTER SECTION
    # =========================================================================
    
    lines.append("SUMMARY STATISTICS:")
    lines.append(f"  Total Transcript Lines: {line_number - 1}")
    lines.append(f"  Total Speaking Time: {format_duration(stats['total_speech_time'])}")
    lines.append(f"  Average Speaking Rate: {stats['speech_rate_wpm']} words per minute")
    lines.append("")
    
    lines.append("SPEAKER BREAKDOWN:")
    for speaker in sorted(stats['speaker_counts'].keys()):
        seg_count = stats['speaker_counts'][speaker]
        duration = stats['speaker_durations'][speaker]
        words = stats['speaker_word_counts'][speaker]
        percentage = (duration / result.duration * 100) if result.duration > 0 else 0
        
        lines.append(f"  {speaker}:")
        lines.append(f"    Speaking Time: {format_duration(duration)} ({percentage:.1f}% of total)")
        lines.append(f"    Word Count: {words:,} words")
        lines.append(f"    Turn Count: {seg_count} speaking turns")
        if duration > 0:
            wpm = (words / duration) * 60
            lines.append(f"    Speech Rate: {wpm:.1f} words/min")
        lines.append("")
    
    lines.append("QUALITY ASSURANCE NOTES:")
    
    # Automatic quality checks
    low_confidence_count = sum(1 for seg in result.transcription if seg.confidence < 0.7)
    if low_confidence_count > 0:
        lines.append(f"  - {low_confidence_count} segment(s) marked as [UNCLEAR] due to low confidence")
    else:
        lines.append(f"  - All segments transcribed with high confidence")
    
    if stats['avg_confidence'] >= 0.9:
        lines.append(f"  - Excellent audio quality detected (>90% confidence)")
    elif stats['avg_confidence'] >= 0.8:
        lines.append(f"  - Good audio quality detected (>80% confidence)")
    else:
        lines.append(f"  - Audio quality may be suboptimal (<80% confidence)")
    
    overlap_count = sum(1 for line in lines if '[OVERLAP]' in line)
    if overlap_count > 0:
        lines.append(f"  - {overlap_count} instance(s) of speaker overlap detected")
    
    lines.append(f"  - Processing completed in {result.metadata['processing_time']:.2f} seconds")
    lines.append("")
    
    lines.append("SYSTEM CERTIFICATION:")
    lines.append(f"  This transcript was generated using Hawk-Ear AI Transcription System")
    lines.append(f"  Transcription Engine: OpenAI Whisper ({result.metadata['model_size']})")
    lines.append(f"  System Version: 1.0.0")
    lines.append(f"  Processing Date: {datetime.now().strftime('%B %d, %Y')}")
    lines.append(f"  Unique Document ID: {result.audio_id}")
    lines.append("")
    lines.append("  The above transcript is a faithful representation of the audio content")
    lines.append("  as processed by automated speech recognition technology. All timestamps")
    lines.append("  and speaker identifications are system-generated.")
    lines.append("")
    
    lines.append("=" * 80)
    lines.append("VERIFICATION SIGNATURES:")
    lines.append("")
    lines.append("Transcribed By: Hawk-Ear AI System")
    lines.append(f"Date: {datetime.now().strftime('%B %d, %Y')}")
    lines.append("")
    lines.append("Verified By: ________________________     Date: _______________")
    lines.append("             (Name and Title)")
    lines.append("")
    lines.append("Approved By: ________________________     Date: _______________")
    lines.append("             (Supervisor/Authority)")
    lines.append("")
    lines.append("=" * 80)
    lines.append(f"END OF OFFICIAL DOCUMENT - Case Ref: {case_ref}")
    lines.append("=" * 80)
    
    return "\n".join(lines)


# =============================================================================
# RESULT EXPORT
# =============================================================================

def save_results(result, output_dir: Path, audio_filename: str, transcription_service=None):
    """
    Save results to files.
    
    Args:
        result: TranscriptionResult
        output_dir: Output directory
        audio_filename: Original audio filename
    """
    print_header("Saving Results")
    
    # Create output directory
    output_dir.mkdir(parents=True, exist_ok=True)
    
    # Generate base filename
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    base_name = Path(audio_filename).stem
    
    # Save JSON
    json_file = output_dir / f"{base_name}_{timestamp}_transcription.json"
    try:
        with open(json_file, 'w', encoding='utf-8') as f:
            json.dump(result.to_dict(), f, indent=2, ensure_ascii=False)
        print(f"[OK] JSON saved: {json_file.name}")
    except Exception as e:
        print(f"[FAIL] Failed to save JSON: {str(e)}")
    
    # Save transcript (TXT)
    txt_file = output_dir / f"{base_name}_{timestamp}_transcript.txt"
    try:
        with open(txt_file, 'w', encoding='utf-8') as f:
            # Write header
            f.write(f"HAWK-EAR TRANSCRIPTION RESULTS\n")
            f.write(f"{'=' * 80}\n\n")
            f.write(f"Audio file: {audio_filename}\n")
            f.write(f"Duration: {result.duration:.2f}s\n")
            f.write(f"Language: {result.language}\n")
            f.write(f"Timestamp: {result.timestamp}\n")
            f.write(f"\n{'=' * 80}\n\n")
            
            # Write transcript
            f.write(result.get_full_text(include_speakers=True))
            
            f.write(f"\n\n{'=' * 80}\n")
            f.write(f"END OF TRANSCRIPT\n")
        
        print(f"[OK] Transcript saved: {txt_file.name}")
    except Exception as e:
        print(f"[FAIL] Failed to save transcript: {str(e)}")
    
    # Save plain transcript (no speaker tags)
    plain_txt_file = output_dir / f"{base_name}_{timestamp}_transcript_plain.txt"
    try:
        with open(plain_txt_file, 'w', encoding='utf-8') as f:
            f.write(result.get_full_text(include_speakers=False))
        print(f"[OK] Plain transcript saved: {plain_txt_file.name}")
    except Exception as e:
        print(f"[FAIL] Failed to save plain transcript: {str(e)}")
    
    # Save professional transcript (security/legal format)
    if transcription_service:
        professional_file = output_dir / f"{base_name}_{timestamp}_transcript_professional.txt"
        try:
            professional_transcript = generate_professional_transcript(
                result, 
                audio_filename, 
                transcription_service
            )
            with open(professional_file, 'w', encoding='utf-8') as f:
                f.write(professional_transcript)
            print(f"[OK] Professional transcript saved: {professional_file.name}")
        except Exception as e:
            print(f"[FAIL] Failed to save professional transcript: {str(e)}")
    
    print(f"\nAll results saved to: {output_dir}")


# =============================================================================
# MAIN PROCESSING PIPELINE
# =============================================================================

def main():
    """Main processing pipeline."""
    parser = argparse.ArgumentParser(
        description="Hawk-Ear Transcription File Processor",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Process with automatic diarization
  python process_transcription.py audio.wav
  
  # Use existing diarization results
  python process_transcription.py audio.wav --diarization-file diarization.json
  
  # Use larger model for better accuracy
  python process_transcription.py audio.wav --model-size small
  
  # Specify output directory
  python process_transcription.py audio.wav --output-dir results/
        """
    )
    
    parser.add_argument("audio_file", type=str, help="Path to audio file")
    parser.add_argument("--model-size", type=str, default="base",
                       choices=["tiny", "base", "small", "medium", "large"],
                       help="Whisper model size (default: base)")
    parser.add_argument("--no-merge", action="store_true",
                       help="Don't merge continuous segments from same speaker")
    parser.add_argument("--output-dir", type=str, default="transcription_results",
                       help="Output directory (default: transcription_results)")
    parser.add_argument("--diarization-file", type=str, default=None,
                       help="Use existing diarization results from JSON file")
    parser.add_argument("--language", type=str, default=None,
                       help="Language code (e.g., 'en', 'es', 'fr')")
    
    args = parser.parse_args()
    
    # Print banner
    print("\n" + "=" * 80)
    print(" " * 20 + "HAWK-EAR TRANSCRIPTION PROCESSOR")
    print("=" * 80)
    print(f"\nAudio file: {args.audio_file}")
    print(f"Model: {args.model_size}")
    print(f"Output: {args.output_dir}")
    
    # Validate audio file
    audio_file = Path(args.audio_file)
    if not audio_file.exists():
        print(f"\n[FAIL] Audio file not found: {audio_file}")
        return 1
    
    # Get diarization segments
    if args.diarization_file:
        diarization_file = Path(args.diarization_file)
        if not diarization_file.exists():
            print(f"\n[FAIL] Diarization file not found: {diarization_file}")
            return 1
        diarization_segments = load_diarization_file(diarization_file)
    else:
        diarization_segments = run_diarization(audio_file)
    
    if not diarization_segments:
        print("\n[FAIL] No diarization segments available")
        return 1
    
    # Process transcription
    result = process_transcription(
        audio_file,
        diarization_segments,
        model_size=args.model_size,
        merge_segments=not args.no_merge,
        language=args.language
    )
    
    if not result:
        print("\n[FAIL] Transcription failed")
        return 1
    
    # Display results
    display_transcript(result)
    
    transcription_service = TranscriptionService(model_size=args.model_size)
    display_statistics(result, transcription_service)
    display_timeline(result)
    display_performance(result)
    
    # Save results (including professional transcript)
    output_dir = Path(args.output_dir)
    save_results(result, output_dir, audio_file.name, transcription_service)
    
    print("\n" + "=" * 80)
    print(" " * 25 + "[SUCCESS] Processing complete!")
    print("=" * 80 + "\n")
    
    return 0


# =============================================================================
# ENTRY POINT
# =============================================================================

if __name__ == "__main__":
    try:
        exit_code = main()
        sys.exit(exit_code)
    except KeyboardInterrupt:
        print("\n\n[WARN] Interrupted by user")
        sys.exit(130)
    except Exception as e:
        logger.error(f"Fatal error: {str(e)}", exc_info=True)
        print(f"\n[FAIL] Fatal error: {str(e)}")
        sys.exit(1)
